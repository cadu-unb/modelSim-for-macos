# Verificação · Bloco 01 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 20 · FALHA 0 · NÃO VERIFICÁVEL 5 · NÃO PEDIDO 4

Verificação com contexto isolado (2026-12-10), comandos rodados dentro do Ubuntu (WSL) pelo embrulho do perfil do projeto. Os eventos de teclado e mouse dos smokes são sintéticos (`dispatchEvent` / `click()`).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` sai com 0 e `npm test` passa | OK | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 15 passed (15)`, `Tests 85 passed (85)`, `test exit=0` |
| 2 | Critério 2: `tests/shared/menu.test.ts` existe e cobre os quatro casos pedidos | OK | `tests/shared/menu.test.ts:31` (linux → `Ctrl+Shift+N`), `:39` (darwin → `⇧⌘N`), `:47` (Ctrl+B aceito), `:52` (sem modificador recusado), `:64-67` (F9 × Shift+F9); `✓ tests/shared/menu.test.ts (10 tests)` |
| 3 | Critério 3: teste confirma cada `MenuAction` exatamente uma vez em `MENU` | OK | `tests/shared/menu.test.ts:15-27` (`Record<MenuAction, true>` com os 11 valores de `contract.ts:15-26`), `:80-83` (compara listas ordenadas, então repetição ou falta falha); passou |
| 4 | Critério 4: fora do macOS, `Menu.setApplicationMenu(null)` | OK | `src/main/app/menu.ts:47-49`; chamado em `src/main/index.ts:14` |
| 5 | Critério 5: smoke `document.querySelectorAll('.menubar .menu-title').length` | OK | `npm run build` → `✓ built in 1.64s`, `build exit=0`; smoke → `smoke js => 5` |
| 6 | Critério 6: smoke com clique no primeiro título e `.menu-popup .menu-item` > 0 | OK | smoke → `smoke js => true` |
| 7 | Pedido 1: modelo único em `src/shared/menu.ts`, puro, com as três formas de item | OK | `src/shared/menu.ts:6` (só importa tipos de `./contract`), `:11-15`, `:17-20`, `:31`; `✓ tests/architecture.test.ts (7 tests)` |
| 8 | Pedido 2: conteúdo dos cinco menus (rótulos, ordem, atalhos, separadores) | OK | `src/shared/menu.ts:31-74` confere item a item com o pedido; smoke abrindo cada menu listou File (…`Save \| Ctrl+S [off]`, `---`, `Open Waveform (VCD)… \| Ctrl+Shift+O`, `---`, `Close Window`), Compile, Simulate, View e Help iguais ao pedido; rótulos e atalhos de File/Compile/Simulate iguais aos de `git show HEAD:src/main/app/menu.ts` |
| 9 | Pedido 3: `AppCommand` com os seis valores novos, tratados no handler `appCommand` do main | OK | `src/shared/contract.ts:32-41`; `src/main/ipc/handlers.ts:101-103` → `runAppCommand` (`src/main/app/menu.ts:16-35`); smoke: clique em Zoom In → largura da página `1500 → 1369`, Ctrl+0 → `1500` |
| 10 | Pedido 4: `formatAccelerator` e `matchAccelerator` puras, como especificado | OK | `src/shared/menu.ts:95-99`, `:105-115`; testes do item 2 |
| 11 | Pedido 5: no macOS o menu nativo vem de `MENU`, com `appMenu`, `editMenu` e `windowMenu` | OK | `src/main/app/menu.ts:51-59` (leitura; execução no item 21) |
| 12 | Pedido 6: `MenuBar.tsx` só com `customFrame`; classes `menu-title`, `menu-popup`, `menu-item` | OK | `src/renderer/src/app/TitleBar.tsx:48`; `MenuBar.tsx:94,105,114`; smoke com `VHDLSIM_NATIVE_FRAME=1` → `titles: 0`, `customFrame: false`; captura com File aberto mostra a lista sob o título e os atalhos à direita |
| 13 | Pedido 6: clique abre e fecha; passar o mouse sobre outro título troca de menu (só com um aberto) | OK | `MenuBar.tsx:97-98`; smoke: abrir e clicar de novo → fechado; File aberto + entrada do mouse em Compile → menu aberto = índice 1; com tudo fechado → continua fechado |
| 14 | Pedido 6: `Esc` e clique fora fecham; ↑/↓ percorrem, ←/→ trocam, `Enter` executa | OK | `MenuBar.tsx:57-71`; smoke em Simulate: ↓ `Run (run length)`, ↓ `Run -All`, ↓ `Restart` (pula Break desabilitado), ↑ `Run -All`; → abre View (3); ← ← abre Compile (1); `Esc` fecha; `mousedown` em `.center` fecha; Compile + ↓ + `Enter` → Transcript `# Compile finished: 2 file(s), Errors: 0, Warnings: 0` |
| 15 | Pedido 6: cada item mostra o atalho por `formatAccelerator` | OK | `MenuBar.tsx:119`; smoke: `New Project… \| Ctrl+Shift+N`, `Run -All \| Shift+F9`, `Zoom In \| Ctrl+=` |
| 16 | Pedido 6: itens desabilitados conforme o estado | OK | `src/renderer/src/app/App.tsx:293-306` (as sete condições batem com o pedido); smoke com projeto aberto e sem simulação: só `Save` e `Break` com `[off]`; clique em Break desabilitado não executa nem fecha o menu. Estados "sem projeto", "simulação em andamento" e "aba alterada" só por leitura |
| 17 | Pedido 7: ouvinte de `keydown` em `window` percorre `MENU` com `matchAccelerator`; `action` usa o mapa de `api.onMenu`, `command` usa `api.appCommand` | OK | `App.tsx:324-349`; smoke: Ctrl+B → `vcom counter.vhd … # Compile finished: 2 file(s), Errors: 0, Warnings: 0`; Shift+F9 → `vsim work.counter_tb`, `run -all`; Ctrl+0 → zoom volta a 1500; `b` sem modificador → nada no Transcript; Ctrl+. (Break desabilitado) → nada executado |
| 18 | Premissa: caminho `sendMenu` → `api.onMenu` continua existindo | OK | `src/main/app/window.ts:72-74`, `App.tsx:322`; o smoke padrão usa `sendMenu('run-all')` e a simulação rodou (captura com ondas e `Now: 2.965 us`) |
| 19 | Escopo: nada tocado em `ghdl/`, `project/`, `features/`, `smoke.ts`, `package.json`, `package-lock.json` | OK | `git status --short` não lista nenhum desses caminhos; os arquivos fora da lista "Pode mexer" (`window.ts`, `windowSize.ts`, `preload/index.ts`, `tests/main/windowSize.test.ts`) são da Fase 01, ainda sem commit, e `window.ts:59-64` está como na verificação da Fase 01 |
| 20 | Documentação de código (Conferência da `documentador-codigo`): públicos novos com docstring | OK | `src/shared/menu.ts:1-5,91-94,101-104`; `src/main/app/menu.ts:1-5,15,45`; `MenuBar.tsx:1-5,19`; `TitleBar.tsx:1-4,34`; `contract.ts:14,31` |
| 21 | macOS: menu nativo montado a partir de `MENU` funciona (ordem, papéis, `close` com ⌘W, Help) | NÃO VERIFICÁVEL | sem Mac no ambiente; só leitura de `src/main/app/menu.ts:37-59` e o typecheck |
| 22 | `toggle-fullscreen`, `toggle-devtools` e `open-ghdl-docs` funcionam | NÃO VERIFICÁVEL | não exercitados (abrem tela cheia, DevTools e o navegador do usuário); só leitura de `src/main/app/menu.ts:20-21,28-31`. O relatório também declara como não testado |
| 23 | Mouse de verdade: passar o mouse, clique fora, clique na área de arrasto da barra de título com menu aberto | NÃO VERIFICÁVEL | só eventos sintéticos. Risco: `mousedown` em região `-webkit-app-region: drag` pode não chegar à página, e aí o menu não fecharia ao clicar na parte vazia da barra de título (`MenuBar.tsx:69-73`) |
| 24 | Windows (`win32`) | NÃO VERIFICÁVEL | sem ambiente; só o teste de `formatAccelerator` em `win32` (`tests/shared/menu.test.ts:32`) |
| 25 | Remoção efetiva do menu nativo no Linux (`Menu.getApplicationMenu() === null`) e copiar/colar/desfazer sem menu Edit | NÃO VERIFICÁVEL | o smoke só avalia código no renderer; a chamada existe (item 4) e a captura não mostra menu nativo, mas a janela já é sem moldura. Teclas de edição dependem de teclado real |
| 26 | `runAppCommand` em `src/main/app/menu.ts`, e não no corpo do handler | NÃO PEDIDO | `src/main/app/menu.ts:16`, `handlers.ts:101-103`; declarado no relatório; o handler continua sendo o ponto de entrada, coerente com o pedido |
| 27 | O ouvinte de atalhos chama `preventDefault` e `stopPropagation` mesmo com o item desabilitado | NÃO PEDIDO | `App.tsx:341-344`; smoke: Ctrl+. com Break desabilitado → `defaultPrevented: true`. Declarado no relatório. Efeito: Ctrl+S, Ctrl+N, Ctrl+R etc. nunca chegam ao editor nem à página |
| 28 | Menu fecha quando a janela perde o foco (`blur`); `flushSync` no clique do título | NÃO PEDIDO | `MenuBar.tsx:74,97`; declarados no relatório; sem efeito contrário ao pedido |
| 29 | Três testes além dos pedidos (cinco menus em ordem, atalho único por item, teclas de pontuação, Cmd no darwin) | NÃO PEDIDO | `tests/shared/menu.test.ts:58-61,70-74,85-92`; dentro do arquivo previsto no escopo |

## Falhas e lacunas

- Nenhuma FALHA.
- Observação (pedido × estado anterior): antes, o item `{ role: 'close' }` e o papel `viewMenu` davam no Linux os atalhos Ctrl+W (fechar), Ctrl+Shift+R / recarregar e Ctrl+Shift+I nativos. O pedido lista `Close Window` sem atalho, então Ctrl+W deixou de fechar a janela fora do macOS. Segue o pedido, mas contradiz a frase "atalhos atuais preservados"; para o planejador decidir (junto com a pendência de View no macOS já apontada no relatório).
- Observação: o ouvinte de atalhos não olha `ev.repeat` (`App.tsx:337-345`); segurar F9 ou Ctrl+B dispara a ação repetidas vezes. Run e Compile ficam desabilitados com simulação em andamento, o que limita o efeito; os comandos de zoom repetem.
- Observação: `MenuItemSpec`, `MenuSpec` e a constante `MENU` (`src/shared/menu.ts:15,17,31`) são exportados sem JSDoc próprio; a Conferência cobra função, classe e componente, então não conta como falha.
- Observação: a afirmação "mesmas condições da barra de ferramentas" não foi conferida contra `Toolbar.tsx`; as condições foram conferidas contra o pedido (item 16).
- Mudança no repositório fora da fase: `_docs/_plan/_duvidas/2026-12-10-versao-melhorada.md` aparece modificado; não é citado no relatório e não está ligado ao código desta fase.
- O `git diff` mistura Fase 01 e Fase 02 (nenhuma das duas tem commit); a separação entre elas foi feita pelo conteúdo, não pelo git.

## Não verificado

- Itens 21 a 25: sem Mac, sem Windows, sem mouse e teclado reais sobre a janela, e sem acesso ao processo main pelo smoke.
- Estados de habilitação "sem projeto", "simulação em andamento" (Break habilitado; Compile/Run desabilitados) e "aba alterada" (Save habilitado): conferidos só por leitura de `App.tsx:293-306`.

## Execução

- Oito execuções do smoke (critérios 5 e 6 duas vezes cada, duas sondagens de comportamento, uma com `VHDLSIM_NATIVE_FRAME=1`, uma captura com File aberto); todas fecharam sozinhas com saída 0. `git status --short examples/` vazio ao final; nenhum processo do Electron ficou rodando.
- Capturas e scripts ficaram em `/tmp/verif12.*` dentro do Ubuntu (fora do repositório).
