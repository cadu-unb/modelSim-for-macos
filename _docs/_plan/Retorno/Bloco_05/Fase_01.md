# Retorno · Bloco 05 · Fase 01

Status: implementada

## O que foi feito
- `src/shared/vsim/model.ts` (novo): tipos `VsimProject`, `VsimCircuit`, `VsimPort`, `VsimComponent`; conjunto declarado `VSIM_TYPES` (de onde sai `VsimType`) e `VSIM_MAX_WIDTH` (64).
- `src/shared/vsim/layout.ts` (novo): `componentPins` (nome, deslocamento e largura de cada pino por tipo), `layoutCircuit` (entradas em x = 0 e y = 4·i; componentes em colunas, caixa dos pinos + 3 de margem e 4 de folga; saídas em uma coluna à direita; coluna nova quando passa de 80 unidades de altura), `subcircuitWidth` (o `bw`) e `utf8Length`.
- `src/shared/vsim/write.ts` (novo): `encodeVsimText`, validação e `writeVsim`. Não grava linhas `w`; põe um `Tunnel` sobre cada pino ligado (`facing` 2 se o pino está na metade esquerda do componente, 0 caso contrário). Cada porta do circuito vira um `Input Pin`/`Output Pin` com `label` igual ao nome da porta, mais o seu `Tunnel`.
- `tests/shared/vsim.test.ts` (novo): 11 testes.

Decisões tomadas dentro do que a fase deixava em aberto:
- Nomes de pino: os da tabela da fase. `Subcircuit` usa como nome de pino o nome da porta do circuito instanciado.
- Ordem das chaves na linha `c`: a mesma do `serializer.cppm` do vibesim (`width inputs sel width2 mode value label sub bitmap`). `width` é escrito em todos os tipos menos `Subcircuit` (que não tem essa propriedade); `mode` e `label` só quando informados.
- Padrões quando a propriedade falta: `width` 1, `inputs` 2 (portas lógicas), `sel` 1 (`Multiplexer`), `value` 0 (`Constant`). `Splitter` exige `inputs` e `bitmap`; `Bit Extender` exige `width2`.
- Validações além das pedidas (todas lançam `Error`): `Input Pin`, `Output Pin` e `Tunnel` em `components` são recusados (o gravador os gera; um `Input Pin` extra quebraria a ordem dos pinos das instâncias); nomes de porta repetidos no mesmo circuito; `inputs` de porta lógica fora de 2 a 32; `sel` fora de 1 a 24; `bitmap` com tamanho diferente de `width` ou apontando para ponta inexistente; `D Flip-Flop` com `width` diferente de 1; `Constant` negativa; ponta de `Splitter` sem nenhum bit ligada a um fio.

## Documentação de código (se `etapas.documentar_codigo`)
- `src/shared/vsim/model.ts`, `layout.ts`, `write.ts`: cabeçalho de módulo e JSDoc em tudo que é exportado · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `VsimProject` (`src/shared/vsim/model.ts`) · Chaves: `main`, `circuits` · Origem única de: qual circuito é o principal (por nome, não por índice).
- Estrutura: `VsimCircuit` · Chaves: `name`, `inputs`, `outputs`, `components` · Origem única de: ordem das portas (é a ordem de declaração; as posições e a ordem dos pinos nas instâncias são derivadas, não gravadas).
- Estrutura: `VsimPort` · Chaves: `name`, `width` · o nome é também o nome do fio.
- Estrutura: `VsimComponent` · Chaves: `type`, `width`, `inputs`, `sel`, `width2`, `mode`, `value`, `bitmap`, `sub`, `label`, `pins` (as mesmas chaves do arquivo `.vsim`) · Valores controlados: `type` ∈ `VSIM_TYPES` (22 nomes, grafados como o vibesim grava) · Origem única de: ligações (`pins`: nome do pino → nome do fio; não há lista de fios nem posição no modelo).
- Derivados, nunca gravados no modelo: posições (`layoutCircuit`), largura de cada pino (`componentPins`), túneis.

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), Node do nvm.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | typecheck com saída 0 e `npm test` passa (inclui `architecture.test.ts`) | passou | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 33 passed (33)`, `Tests 282 passed (282)`, `test exit=0` |
| 2 | Codificação de textos | passou | `npx vitest run tests/shared/vsim.test.ts` → `11 tests` passando; teste `escapes spaces, %, = and non-ASCII bytes` (`Input Pin` → `Input%20Pin`, vazio → `%`, `a=b` → `a%3Db`, `ção` → `%C3%A7%C3%A3o`) |
| 3 | Meio somador | passou | mesmo comando; teste `writes a half adder with tunnels instead of wires`. Saída real: `vsim 1` / `main half%20adder` / `circuit half%20adder` / `c XOR 14 1 0 width=1 inputs=2` / `c AND 14 13 0 width=1 inputs=2` / túneis `a` em (10,12), `b` em (10,14), `c` em (14,13); nenhuma linha `w ` |
| 4 | `Multiplexer` `sel=2` e `Subcircuit` de `full adder` | passou | mesmo comando; testes `lays out the pins of a 4-input multiplexer` (entradas em −4,−2 / −4,−1 / −4,1 / −4,2; `sel` em −2,3) e `puts the outputs of a subcircuit at the width given by the circuit name` (saídas em x+7) |
| 5 | Erros (larguras 1 e 4 no mesmo fio, circuito inexistente, largura 65) | passou | mesmo comando; testes `rejects a wire joining pins of different widths, naming the wire`, `rejects unknown and recursive subcircuits`, `rejects widths over 64` |
| 6 | Determinismo e abertura no vibesim | passou | teste `is deterministic`; script fora do repo → `identical: true`; `~/github/vibesim/vibesim /tmp/vsimchk/half.vsim --screenshot /tmp/vsimchk/half.png` → saída 0, stderr vazio, stdout `wrote /tmp/vsimchk/half.png (1500x900)`, `Open failed` 0 ocorrências |

Fumaça extra: um projeto com `Subcircuit` (`top` instanciando `half adder`) também abriu no vibesim com stderr vazio (`/tmp/vsimchk/top.vsim`). O conteúdo das capturas não foi inspecionado: só a saída do comando.

Como o arquivo do item 6 foi gerado: não há executor de TypeScript no projeto, então `tsc --ignoreConfig --module commonjs --outDir /tmp/vsimchk/js src/shared/vsim/write.ts` e um script Node em `/tmp/vsimchk/gen.cjs`. Tudo em `/tmp/vsimchk`, fora do repositório; `git status` mostra só `src/shared/vsim/` e `tests/shared/vsim.test.ts` (e este Retorno).

## Pendências / dúvidas
- A fase diz que `VsimType` é a união dos nomes da tabela, que inclui `Input Pin`, `Output Pin` e `Tunnel`. Eles estão na união, mas `writeVsim` os recusa dentro de `components`. Se as fases seguintes precisarem pôr túneis ou pinos próprios, isso precisa ser decidido pelo planejador.
- Com `xvfb-run` o vibesim não abre (`SDL_CreateWindow failed: Couldn't find matching GLX visual`); o item 6 foi rodado na tela do WSLg (`DISPLAY=:0`), o que abre a janela do vibesim por um instante na tela do usuário.
- Os túneis de um pino de entrada/saída do circuito ficam com `facing` 0 pela regra da fase (pino único, não está na "metade esquerda"); no `Output Pin` o rótulo do túnel fica desenhado sobre o corpo do pino. É só aparência; o Arrange do vibesim não foi testado.
- Ficaram arquivos temporários em `/tmp/vsimchk` (dentro do Ubuntu), fora do repositório.
