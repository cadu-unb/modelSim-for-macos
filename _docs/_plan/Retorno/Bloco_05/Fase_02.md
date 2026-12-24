# Retorno · Bloco 05 · Fase 02

Status: implementada

## O que foi feito
- `src/shared/vsim/expr.ts` (novo): tokens de VHDL com a linha de cada um (`tokenize`, que reaproveita `stripComments` de `src/shared/vhdl/scan.ts`), cursor de leitura (`Cursor`), analisador de expressões (`parseExpression`), de inteiros constantes com genéricos (`parseInteger`) e a exceção `Unsupported` (linha + mensagem).
- `src/shared/vsim/parse.ts` (novo): índice das unidades dos arquivos (`indexUnits`), cabeçalho da entidade (`parseEntity`: genéricos inteiros com padrão, portas `in`/`out`) e arquitetura (`parseArchitecture`: sinais, atribuição simples, condicional, selecionada e instanciação). O que está fora do subconjunto vira `Problem` e a análise continua, para listar tudo de uma vez.
- `src/shared/vsim/translate.ts` (novo): `translateVhdl(sources, top)`, que monta um `VsimCircuit` por entidade alcançada a partir do topo, conforme a tabela de mapeamento da fase, e detecta realimentação combinacional.
- `tests/shared/vsim-translate.test.ts` (novo): 13 testes.

Decisões tomadas dentro do pedido (para o verificador conferir):
- **Só entra o que o topo usa.** Entidades que o topo não instancia (um testbench com `process`, por exemplo) não geram problema.
- **Alvo parcial.** `c(0) <= ...` e saída de instância ligada a bit ou fatia (`s => s(0)`) são aceitos: cada parte ganha um fio gerado e um `Splitter` junta as partes no sinal. O pedido só cita `y <= expressão`; sem isso um somador em cascata com vetor de carry não passaria. Bits com dois acionadores viram problema.
- **Realimentação é analisada bit a bit**, para um carry em cascata (`c(1)` depende de `c(0)`) não ser confundido com realimentação.
- **Comparação `/=` de vários bits**: `XNOR`, `AND` e um `NOT` no fim. Comparação entre dois sinais de vários bits também é aceita (o pedido só cita 1 bit).
- **Faixas com genérico** aceitam `+`, `-`, `*` e parênteses (`n - 1 downto 0`), além de número e genérico puro.
- **`with ... select`** aceita seletor de até 8 bits (o multiplexador teria 2^N entradas); acima disso vira problema.
- **Porta lógica com mais de 32 operandos** (limite do `writeVsim`) vira árvore de portas.
- **Problemas saem ordenados** por arquivo (ordem de `sources`) e linha. Topo inexistente devolve um problema com `path: ''` e `line: 0`.
- Nomes (entidade, sinal, rótulo) saem em minúsculas, como no resto do projeto.
- Declarações `constant`, `alias`, `attribute` e tipos também são recusadas (não estão no subconjunto aceito). `assert` concorrente é ignorado.

## Documentação de código (se `etapas.documentar_codigo`)
- `expr.ts`, `parse.ts`, `translate.ts`: cabeçalho de módulo e JSDoc em tudo que é exportado. Exceções: funções internas de nome evidente (`primary`, `unary`, `concatenation`, `relation`, `nameList`, `parseTarget`, `parseAssign`, `parseSelect`, `parseInstance`) sem docstring; interfaces só com campos óbvios (`PortDecl`, `SignalDecl`) sem comentário por campo.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `Problem` (`parse.ts`, reexportada por `translate.ts`) · Chaves: `path`, `line` (a partir de 1), `message` (inglês) · Origem única de: trechos recusados.
- Estrutura: `Expr` (`expr.ts`) · Chave discriminante `kind` · Valores controlados: `name`, `slice`, `literal`, `others`, `not`, `gate`, `concat`, `compare`; `op` de `gate` em `GateOp` (`and`, `or`, `xor`, `nand`, `nor`, `xnor`).
- Estrutura: `Statement` (`parse.ts`) · `kind`: `assign`, `select`, `instance` · `Target` (`name`, `hi?`, `lo?`, `line`), `Association<T>` (`formal?`, `actual`, `line`).
- Estrutura: `EntityDecl` (`name`, `path`, `line`, `generics`, `ports`), `PortDecl` (`mode`: `in` | `out`), `SignalDecl`, `UnitRef`, `UnitIndex` (`entities`, `architectures`, `configured`).
- Nada foi alterado em `model.ts`, `layout.ts` ou `write.ts`; a saída usa `VsimProject` como está.

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), Node do nvm.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 34 passed (34)`, `Tests 295 passed (295)`, `test exit=0` |
| 2 | Meio somador: 2 entradas, 2 saídas, um `XOR` e um `AND`, sem problemas, `writeVsim` não lança | passou | `npx vitest run tests/shared/vsim-translate.test.ts` → `✓ turns a half adder into one XOR and one AND` |
| 3 | Somador completo com dois meio somadores: dois circuitos; topo com dois `Subcircuit` (`sub` = `half_adder`) e um `OR` | passou | mesmo comando → `✓ keeps the hierarchy: a full adder made of two half adders` |
| 4 | `with sel select` de 2 bits: `Multiplexer` com `sel=2`, entradas 2 e 3 no fio de `c` | passou | mesmo comando → `✓ turns with/select into one Multiplexer, ...` |
| 5 | `y <= a(7 downto 4) & b(3 downto 0);`: `Splitter` com `bitmap` correto e `y` com 8 bits | passou | mesmo comando → `✓ turns slices and concatenation into Splitters with explicit bitmaps` |
| 6 | `process` + porta `inout`: `project: null` e dois problemas com caminho e linha | passou | mesmo comando → `✓ refuses a process and an inout port, with file and line` (linhas 8 e 14, depois de um comentário de bloco de duas linhas) |

Fumaça: o arquivo de teste inteiro passa (`Tests 13 passed (13)`); todo projeto traduzido sem problemas nos testes passa por `writeVsim` sem erro. Nenhum processo ficou aberto.

## Pendências / dúvidas
- **Não testado no vibesim de verdade.** Os testes conferem o modelo e que `writeVsim` aceita; se o desenho simula certo no vibesim não foi conferido aqui. Dois pontos dependem do comportamento dele: (a) o `Splitter` é usado nos dois sentidos (separar e juntar) e mais de um `Splitter` pode estar no mesmo fio; (b) `a xor b xor c` vira um `XOR` de 3 entradas, como o pedido manda, o que só equivale ao VHDL se o `XOR` do vibesim for de paridade ímpar.
- Sinal lido e nunca acionado não gera problema (fica um fio solto no desenho). O pedido não cita o caso.
- `stripComments` apaga as quebras de linha de um comentário de bloco; `tokenize` contorna isso antes de chamá-la para a linha dos problemas sair certa. Não mexi em `src/shared/vhdl/`.
- Declaração `component` é ignorada e resolvida pela entidade de mesmo nome; configuração (`for ... use`) não é interpretada.
- Expressões iguais repetidas geram componentes repetidos (sem reaproveitamento); cada fatia lida gera um `Splitter` próprio.
- Manual de uso: nada a atualizar nesta fase (não há tela nem comando novo).
