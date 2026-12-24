# Verificação · Bloco 03 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 38 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 3

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (testes de integração não foram pulados). `npm run typecheck`, `npm test` e `npm run test:ui` foram rodados nesta verificação; as capturas de `out/ui-shots/` foram regravadas por ela (22:06 a 22:07).

As ressalvas são leves: os seis critérios de aceite foram confirmados por execução. Ficaram sem prova por execução dois comportamentos que o exemplo e o roteiro não alcançam (cores de `X`/`Z`/`U` prevalecendo sobre a cor escolhida; submenu abrindo ao passar o mouse), conferidos só por leitura. Há um defeito pequeno de borda nos comandos (`constructor` aceito como base), descrito em "Falhas e lacunas".

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 24 passed (24)`, `Tests 169 passed (169)`, `test exit=0` |
| 2a | `radix.test.ts`: `formatValue('11111111', 'oct')` → `377` | OK | `tests/shared/radix.test.ts:18`; `✓ tests/shared/radix.test.ts (9 tests)` |
| 2b | `formatValue('0100100001101001', 'ascii')` → `Hi` | OK | `tests/shared/radix.test.ts:22` |
| 2c | byte `00000001` em `ascii` → `.` | OK | `tests/shared/radix.test.ts:23` |
| 3a | Sessão com `color` e `height` gravada e lida sem perda | OK | `tests/renderer/simulation.test.ts:51-60` (`parseSession(serializeSession(...))` igual; JSON gravado traz os dois campos); `✓ simulation.test.ts (8 tests)` |
| 3b | Sessão sem os campos é aceita | OK | `tests/renderer/simulation.test.ts:61-66` |
| 4 | `parseCommand('add wave -radix hex -color cyan /tb/*')` → `/tb/*`, `hex`, `cyan` | OK | `tests/renderer/commands.test.ts:35`; `✓ commands.test.ts (4 tests)` |
| 5 | `rowLayout` devolve 48 para sinal `tall` e desloca as seguintes em 24 px | OK | `tests/renderer/waveform.test.ts:189-205` (`{ top: 0, height: 48 }`, diferença `[24, 24]`); `✓ waveform.test.ts (28 tests)` |
| 6a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-style.ui.mjs` (não rastreado no git): comando `add wave -radix hex -color cyan`, submenus Radix / Color / Height, cor e altura em dois sinais selecionados, pixels do canvas e alturas da lista |
| 6b | `npm run test:ui` passa com todos os roteiros | OK | `ui-test: 11 script(s)` … `ok wave-style {...}` … `ui-test: all 11 passed`, `ui exit=0` |
| 6c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-style.png` regravada nesta execução (22:07:11, 107721 bytes); aberta: `clk` e `rst` altos e em magenta, alinhados com a lista; `count` em ciano com valor `267`; `en`, `tc`, `done` verdes e de altura normal |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 7 | `oct` e `ascii` em `formatValue`; byte fora de 32 a 126 vira `.`; largura não múltipla de 8 completada à esquerda | OK | `src/shared/waveform/radix.ts:3,27-36,50-53`; testes `radix.test.ts:24-27` (`01111111` → `.`, 7 bits → espaço, 9 bits → `.A`) |
| 8 | Valores com bits indefinidos seguem a regra de `hex` | OK | `radix.ts:44-45` (mesmo desvio para todas as bases, menos `bin`); testes `radix.test.ts:35-37` |
| 9 | `SignalItem` ganha `color` e `height` opcionais; ausentes valem verde e `normal` | OK | `waveItems.ts:14,23-26`; `theme.ts:23,32`; `waveItems.ts:265` |
| 10 | Paleta de oito cores com nome em `theme.ts` | OK | `theme.ts:8-17`; roteiro: `colorEntries` = Green, Yellow, Cyan, Magenta, Orange, Blue, Red, White |
| 11 | Cores de `X`, `Z`, `U` não mudam e prevalecem sobre a cor escolhida | NÃO VERIFICÁVEL | sem teste nem roteiro (o canvas não é testado por unidade e o roteiro não mede esses valores). Por leitura: `draw.ts:24-26` iguais ao `HEAD` (`#ff4040`, `#ffd24a`, `#ff7a3d`); `draw.ts:61-67,180-181,208,217` |
| 12 | `rowLayout` devolve 48 px para `tall`; `draw.ts` sem altura fixa | OK | `waveItems.ts:112,261-270`; `draw.ts:131-135,150-151`; roteiro: magenta só nas faixas de `clk` e `rst` já com 48 px (`clk: 23122`, `rst: 1198`, `en: 0`, `count: 0`) |
| 13 | `SignalList.tsx` usa as mesmas alturas | OK | `SignalList.tsx:69,73,110,123,148`; roteiro: `after` (48, 48, 24, 24, 24, 24, cada linha começa onde a de cima termina) e `valueHeights: [48,48,24,24,24,24]` |
| 14 | Conversão mouse → linha usa a tabela de posições | OK | `Waveform.tsx:117,247`; teste `waveform.test.ts:200-201` (`rowAt(after, 47)` → 0, `48` → 1) |
| 15 | Menu de contexto: `Radix` (seis bases), `Color` (paleta), `Height` (`Normal` / `Tall`) | OK | `WaveContextMenu.tsx:119-142`; roteiro: `radixEntries` (6), `colorEntries` (8), `heightEntries: ["Normal","Tall"]` |
| 16 | Com vários sinais selecionados, vale para todos | OK | `Waveform.tsx:540-542` (`styleItems` sobre `selectedItems`); roteiro: `menuTitle: "2 items selected"`, cor e altura mudam em `clk` e `rst`; teste `waveform.test.ts:206-216` |
| 17 | `radix` aceita `oct`, `octal`, `ascii` | OK | `commands.ts:36-38`; teste `commands.test.ts:26-28` |
| 18 | `add wave` aceita `-radix <base>` e `-color <nome>` antes dos padrões | OK | `commands.ts:63-79,124`; `App.tsx:306`; teste `commands.test.ts:35-37`; roteiro: valor de `count` passa de `10110111` a `B7`, marcados `Hexadecimal` e `Cyan` |
| 19 | `help.ts` atualizado | OK | `help.ts:11-12,16` |
| 20 | Tabela de comandos do `README.md` atualizada | OK | `README.md:109,113`; `git diff README.md` só toca a tabela |
| 21 | Escopo: `vcd.ts`, `src/main/` e contrato de IPC intocados | OK | `git status --short -- examples src/main src/shared src/preload` → só ` M src/shared/waveform/radix.ts` e `?? src/shared/waveform/search.ts` (este, da Fase 05) |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 22 | Arquivos citados existem e batem com o `git status` | OK | ` M`: `radix.ts`, `theme.ts`, `waveItems.ts`, `draw.ts`, `WaveContextMenu.tsx`, `Waveform.tsx`, `commands.ts`, `help.ts`, `App.tsx`, `styles.css`, `session.ts`, `README.md` e os quatro testes; `??`: `tests/ui/wave-style.ui.mjs` |
| 23 | `add wave -radix/-color <padrão>` muda também os sinais que já estavam na onda | NÃO PEDIDO | declarado; `waveItems.ts:321-328`; teste `waveform.test.ts:221-228`; o roteiro depende disso (`count` já estava na onda) |
| 24 | Verde e `normal` são gravados como campo ausente | OK | `waveItems.ts:356-364`; teste `waveform.test.ts:213-216` |
| 25 | Bits de um barramento expandido: mesma cor, altura sempre normal | OK | `waveItems.ts:244`; testes `waveform.test.ts:203-204,218-219` |
| 26 | Linha selecionada: só a cor padrão ganha o tom mais claro | NÃO PEDIDO | declarado; `draw.ts:156-157` |
| 27 | `-radix` e `-color` não se combinam com `-divider` nem `-group` | OK | `commands.ts:122-124` (os dois desvios vêm antes de `addWaveCommand`) |
| 28 | Entrada em uso aparece marcada nos submenus | NÃO PEDIDO | `WaveContextMenu.tsx:121,128,141`, `styles.css:247`; roteiro: `radixMarked: "Hexadecimal"`, `colorMarked: "Cyan"`, `clkColor: "Magenta"`, `clkHeight: "Tall"` |
| 29 | Submenu abre ao passar o mouse ou clicar | NÃO VERIFICÁVEL | o roteiro só clica (`wave-style.ui.mjs:50`), e o clique está provado; o `onMouseEnter` só por leitura (`WaveContextMenu.tsx:70`) |
| 30 | Números da bateria (24 arquivos, 169 testes, 9 de `radix`, 8 de `simulation`, 4 de `commands`, 28 de `waveform`, 11 roteiros) | OK | iguais aos obtidos nesta verificação |
| 31 | Saída do roteiro `wave-style` no relatório | OK | idêntica, campo a campo, à obtida nesta verificação |
| 32 | Descrição da captura | OK | igual à captura regravada (item 6c); o tamanho difere em 68 bytes (107653 no relatório, 107721 agora), o conteúdo é o descrito |
| 33 | Documentação de código do que é público e novo | OK | `radix.ts:5,26,38-41`; `theme.ts:1-4,7,19,22,25,28,31`; `waveItems.ts:13,23-26,29,108,111,260,316-320,355,366`; `draw.ts:60,154-155`; `WaveContextMenu.tsx:1-5,28,64,66,68`; `commands.ts:19,59-62`; `session.ts:1-5`; `wave-style.ui.mjs:1-7`; grep de `TODO\|FIXME\|XXX` em `src/` vazio |
| 34 | `setRadix` não é mais usado pela interface, continua exportado | OK | `grep -rn "setRadix\b" src` → só a definição (`waveItems.ts:373`); usado em `tests/renderer/waveform.test.ts:60,140` |
| 35 | Valor desconhecido de `color` / `height` na sessão é tolerado | OK | `theme.ts:32` (cai na cor padrão), `waveItems.ts:265` (cai em 24 px); `session.ts:32` não valida. Por leitura; sem teste |
| 36 | Estilos do submenu | OK | `styles.css:250-253` |
| 37 | `SESSION_VERSION` continua 3 | OK | `session.ts:14`; teste `simulation.test.ts:60` |

## Falhas e lacunas

- Nenhuma falha em critério de aceite.
- Defeito de borda nos comandos: `RADIX_NAMES` é um objeto comum, então a consulta `RADIX_NAMES[value]` também acha o que vem de `Object.prototype`. `radix constructor` e `add wave -radix constructor clk` não dão a mensagem de uso: devolvem o comando com uma função no lugar da base (`commands.ts:71-72` e `commands.ts:126-127`). O do `radix` já existia; esta fase levou a mesma consulta para o `add wave -radix`. A cor não tem o problema (`isWaveColor` usa `Object.hasOwn`, `theme.ts:29`). Conferido por leitura e por `node -e "typeof ({bin:'bin'})['constructor']"` → `function`; não rodado dentro do app.
- Lacuna de cobertura automática (não de comportamento): nenhum roteiro usa o comando `radix oct` / `radix ascii` (só teste de unidade do parser), nem confere as cores de `X` / `Z` / `U` em sinal colorido, nem reabre o projeto para ver cor e altura voltarem da sessão (só teste de unidade da gravação e leitura).
- Pendências declaradas pelo relatório e confirmadas: o submenu abre sempre à direita, sem ajuste na borda da janela (`styles.css:252`, `left: 100%`); `setRadix` sobra sem uso na interface; a leitura da sessão não valida `color` / `height` / `radix`; o manual de uso (`_docs/documentos`) não cita os submenus, as bases novas nem `add wave -radix -color` (grep vazio).
- `README.md`: o diff tem três linhas novas na tabela; duas são desta fase (`-radix -color` e `radix`), as de `-divider` e `-group` vêm de fases anteriores. O relatório diz isso.
- As mudanças das Fases 01 a 06 estão juntas no mesmo diff não commitado; a separação entre elas foi feita pelos relatórios de retorno, não pelo git.

## Não verificado

- Cores de `X`, `Z` e `U` prevalecendo sobre a cor escolhida (item 11): só por leitura; nenhum teste ou roteiro mede o canvas com esses valores em um sinal colorido.
- Abertura do submenu ao passar o mouse (item 29): só por leitura; o roteiro abre por clique.
