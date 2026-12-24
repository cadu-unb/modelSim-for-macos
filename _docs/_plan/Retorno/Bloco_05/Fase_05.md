# Retorno · Bloco 05 · Fase 05

Status: implementada

## O que foi feito
- `src/main/ghdl/synth.ts` (novo): `synthesize(projectDir, top, std, log)`. Sem GHDL registra `GHDL_MISSING_HINT`; sem pasta de trabalho registra `** Error: work library is empty — compile the project first.`; roda `ghdl synth <stdArgs> --out=raw-vhdl <top>` com `execFile` (limite de 60 s, `toolEnv`, saída de até 64 MiB); sucesso devolve a saída padrão em `vhdl`; falha envia cada linha não vazia da saída de erro ao log como `err` (ou uma linha `** Error: synthesis failed: ...` quando a saída de erro vem vazia, caso do limite de tempo) e devolve `ok: false`.
- `src/shared/contract.ts`: tipo `SynthesizeResult`, método `synthesize(dir, top, std)` em `Api` e entrada em `METHODS`.
- `src/main/ipc/handlers.ts`: handler `synthesize`, que repassa a `synthesize` de `synth.ts` com `sendLog`.
- `src/shared/vsim/synthesized.ts` (novo): `translateSynthesized(vhdl, top)` chama `translateVhdl` com o texto como único arquivo (`path` `<synthesized>`, constante `SYNTHESIZED_PATH`) e troca `path` e `line` de cada problema pelos do comentário `-- <arquivo>:<linha>:<coluna>` que antecede o comando onde o problema está (o comando vai até o seu `;`, ou até `end process;`). Sem comentário, o problema fica com `<synthesized>` e a linha do texto.
- `src/shared/vsim/expr.ts`: expressão qualificada (`unsigned'("0001")`, `signed'(...)`, e também `std_logic_vector'(...)`) lida como a conversão de mesmo nome, isto é, os mesmos bits.
- `src/shared/vsim/parse.ts`: `subtype nome is <tipo suportado>;` na arquitetura passa a ser aceito e o nome vale como o tipo nas declarações de sinal seguintes; outro `subtype` (por exemplo de inteiro) continua virando problema com a mensagem de antes.
- Valor inicial só com zeros (`:= "00000000"`, `:= '0'`): já era aceito e ignorado pelo código da Fase 03; nada mudou, só ganhou teste.
- `tests/shared/vsim-translate.test.ts`: bloco `translateSynthesized` com 5 testes. `tests/main/ghdl.test.ts`: bloco `synthesis (GHDL integration)` com 3 testes.

## Documentação de código (se `etapas.documentar_codigo`)
- `src/main/ghdl/synth.ts`, `src/shared/vsim/synthesized.ts` (cabeçalho de módulo e JSDoc em tudo que é exportado), `src/shared/contract.ts` (`SynthesizeResult` e método `synthesize`), `src/shared/vsim/parse.ts` (`parseType`, `parseArchitecture`, função interna `plainSubtype`), `src/shared/vsim/expr.ts` (cabeçalho e variante `convert`) · exceções: o handler `synthesize` em `handlers.ts` não tem comentário, como os demais handlers de uma linha do arquivo.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `SynthesizeResult` em `src/shared/contract.ts` · Chaves: `ok` (boolean), `vhdl` (string, presente quando `ok`) · Valores controlados: nenhum · Origem única de: o formato da resposta de `synthesize`, usado por `synth.ts` e pelo contrato.
- Estrutura: `Problem` (já existente, em `parse.ts`) · Chaves: inalteradas (`path`, `line`, `message`) · Valores controlados: `path` passa a poder valer `SYNTHESIZED_PATH` (`'<synthesized>'`, declarado em `synthesized.ts`) · Origem única de: nada novo.

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), com o GHDL 5.0.1 instalado.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa com o GHDL | passou | `npm run typecheck` → `typecheck exit 0`; `npm test` → `Test Files 35 passed (35)`, `Tests 325 passed (325)`, `test exit 0` |
| 2 | Contador sintetizado sem problemas, com `Register`, `Adder`, `Comparator` e `Multiplexer`; `writeVsim` não lança | passou | `npx vitest run tests/shared/vsim-translate.test.ts -t translateSynthesized --reporter=verbose` → `✓ translates the synthesized counter into a register, an adder, a comparator and multiplexers` |
| 3 | Trecho com `with n13 select` sem problemas e `Multiplexer` com `sel=3` | passou | mesmo comando → `✓ turns "with ... select" over three bits into one Multiplexer with sel=3` |
| 4 | Comando não suportado depois de `-- alu.vhd:42:7` gera problema com `path` terminando em `alu.vhd` e `line` 42 | passou | mesmo comando → `✓ locates a problem by the comment before its statement, or in the synthesized text without one` (confere também um processo de várias linhas e um comando sem comentário, que fica em `<synthesized>` linha 26) |
| 5 | Integração: depois de compilar `examples/counter`, `synthesize(dir, 'counter', '08', log)` dá `ok: true` com `entity counter`; `nope` dá `ok: false` | passou | `npx vitest run tests/main/ghdl.test.ts -t synthesis --reporter=verbose` → `✓ refuses a project that was not compiled`, `✓ returns the synthesized VHDL of a compiled entity`, `✓ fails for an entity that does not exist and sends the GHDL message to the log` |
| 6 | `synthesize` em `Api`, `METHODS` e `createHandlers` | passou | `grep -n synthesize src/shared/contract.ts src/main/ipc/handlers.ts` → `contract.ts:167` (Api), `contract.ts:217` (METHODS), `handlers.ts:126` (createHandlers) |

Fumaça extra, fora do checklist:
- O teste de integração do item 5 também passa a saída real do GHDL para `translateSynthesized` e confere que não há problemas e que `main` é `counter`.
- Um projeto de ensaio com `case` de quatro ramos, `generate`, registrador com reset assíncrono e comparação com sinal foi sintetizado pelo GHDL e passado por `translateSynthesized` (arquivo temporário, já apagado). Resultado: um único problema, `signal "n39" has an initial value other than zero`, em `<synthesized>` linha 38, porque o sinal do ensaio começava em `"0101"`. Todo o resto foi lido.
- Os outros testes de `translateSynthesized`: `✓ reads a qualified expression as its literal`, `✓ accepts a vector subtype and a signal that starts at zero`.

## Pendências / dúvidas
- A expressão qualificada e o `subtype` de vetor foram acrescentados no analisador comum, então o modo fiel (`translateVhdl`) também passa a aceitá-los. São traduções exatas (nenhum bit muda), mas a fase só pedia isso para o modo sintetizado.
- Valor inicial diferente de zero num registrador: o GHDL escreve o valor na declaração do sinal (`signal n39 : ... := "0101";`), que não tem comentário de local. O problema sai com `path` `<synthesized>` e a linha do texto sintetizado, sem apontar para o código do usuário. A mensagem diz o nome do sinal gerado (`n39`), não o do usuário.
- As mensagens herdadas do modo fiel terminam em "or export in synthesized mode" (processo fora do modelo, `if` fora do lugar). No modo sintetizado essa sugestão não faz sentido. Os textos ficam em `parse.ts`; trocar depende de a Fase 06 dizer como a interface apresenta os problemas.
- `'('` logo depois de um nome de tipo (`std_logic'('1')`) é lido pelo analisador léxico como o caractere `(`; a expressão qualificada de um bit só não é reconhecida. Não apareceu na saída do GHDL nos ensaios.
- `examples/counter/.vhdlsim/` existe na pasta de trabalho local (ignorada pelo git) e é copiada junto pelos testes de integração que copiam o exemplo; por isso o teste "projeto não compilado" usa uma pasta vazia própria.
- O renderer ainda não chama `synthesize` (`src/renderer/` está fora do escopo; é a Fase 06). O manual de uso não foi tocado.
