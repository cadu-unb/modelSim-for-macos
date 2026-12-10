# Verificação · Bloco 01 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 5 · NÃO PEDIDO 2

Verificação com contexto isolado (2026-12-10), comandos rodados dentro do Ubuntu (WSL) pelo embrulho do perfil do projeto.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` sai com 0 e `npm test` passa, com `tests/architecture.test.ts` | OK | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 14 passed (14)`, `Tests 75 passed (75)`, `✓ tests/architecture.test.ts (7 tests)`, `test exit=0` |
| 2 | Critério 2: `frame: false` fora do macOS sem `VHDLSIM_NATIVE_FRAME=1`; `hiddenInset` só no macOS | OK | `src/main/app/window.ts:12-15` (`nativeFrame`, `isMac`, `customFrame = !isMac && !nativeFrame`), `:36` (`isMac && !nativeFrame ? { titleBarStyle: 'hiddenInset' }`), `:37` (`customFrame ? { frame: false }`); efeito visto nos itens 4 e 5 |
| 3 | Critério 3: `windowInfo` e `appCommand` em `Api`, `METHODS` e `createHandlers`; `EVENTS.windowState` | OK | `src/shared/contract.ts:86-87` (Api), `:123-124` (METHODS), `:129` (EVENTS); `src/main/ipc/handlers.ts:99-100`; no smoke, `window.api.windowInfo()` → `{"platform":"linux","customFrame":true,"maximized":false}` |
| 4 | Critério 4: smoke no Linux imprime `3\|` + valor diferente de `84px` | OK | `npm run build` → `✓ built in 1.72s`, `build exit=0`; smoke com a expressão do checklist → `smoke js => 3\|12px` |
| 5 | Critério 5: com `VHDLSIM_NATIVE_FRAME=1` o resultado começa com `0\|` | OK | mesmo comando com a variável → `smoke js => 0\|12px`; captura sem os três botões |
| 6 | Critério 6: teste de `initialWindowSize` em `tests/main/` com os dois casos pedidos | OK | `tests/main/windowSize.test.ts:8-14` (1366×728 + 1920×1040 → largura ≤ 1229, altura ≤ 655), `:16-18` (2560×1400 → 1500×940); `✓ tests/main/windowSize.test.ts (5 tests)` |
| 7 | Pedido 2: tipos `WindowInfo` e `AppCommand` como especificados; `onWindowState` em `Api`; `InvokeMethod` exclui `onWindowState` | OK | `src/shared/contract.ts:32` (`AppCommand`), `:34-39` (`WindowInfo`), `:92` (`onWindowState`), `:95` (`Exclude<…, 'onLog' \| 'onMenu' \| 'onWindowState'>`) |
| 8 | Pedido 2: main emite `windowState` em `maximize` / `unmaximize`; preload expõe como `onLog` | OK | `src/main/app/window.ts:44-45`; `src/preload/index.ts:20`; no smoke, clicar no botão do meio: `after1=Restore 2560x1048`, `after2=Maximize 1500x940` |
| 9 | Pedido 3: `TitleBar.tsx` uma linha acima da barra de ferramentas; grade ganha uma linha | OK | `src/renderer/src/app/App.tsx:313` (`30px 44px 1fr 4px … 22px`), `:315`; smoke: `tb-top=0 toolbar-top=30 tb-h=30`, `inner=1500x940 lastBottom=940` (grade não estourou) |
| 10 | Pedido 3: texto `VHDL Sim` + nome da pasta do projeto | OK | `src/renderer/src/app/TitleBar.tsx:38,42-43`; smoke: texto da barra = `VHDL Sim/counter`; captura mostra "VHDL Sim counter" |
| 11 | Pedido 3: barra é região de arrasto, botões não | OK | `src/renderer/src/app/styles.css:41` (`drag`), `:45` (`no-drag`); smoke: `tb-region=drag btn-region=no-drag` |
| 12 | Pedido 3: três botões `win-btn` só com `customFrame`, chamando `api.appCommand`; botão do meio reflete `onWindowState` | OK | `TitleBar.tsx:35,45-56`; smoke: `titles=Minimize,Maximize,Close` e a ida e volta do item 8 |
| 13 | Pedido 4: classe `platform-<platform>` em `.app`; recuo de 84 px só em `.platform-darwin` | OK | `App.tsx:312`; `styles.css:51` (`padding: 0 12px`), `:56`; smoke: `app platform-linux`, `paddingLeft` = `12px` |
| 14 | Pedido 5: `initialWindowSize` pura em `windowSize.ts`, 90% da menor área, mínimo 900×600, usando `screen.getAllDisplays()` | OK | `src/main/app/windowSize.ts:25-33`; `src/main/app/window.ts:7-8,24-28`; janela abriu em `1500x940` num monitor de 2560 px |
| 15 | Escopo: nada tocado em `ghdl/`, `project/`, `features/`, `menu.ts`, `smoke.ts`, `package.json`, `package-lock.json` | OK | `git status --short` nesses caminhos → vazio; arquivos alterados batem com a lista do relatório |
| 16 | Manter `.bottom form input` e `sendMenu` / `api.onMenu` | OK | smoke: `input=true`; o smoke padrão usa `sendMenu('run-all')` e a simulação rodou (captura com ondas e `Now: 2.965 us`) |
| 17 | Documentação de código (Conferência da `documentador-codigo`): públicos novos com docstring | OK | `windowSize.ts:1-4,14-24`; `window.ts:52,58`; `TitleBar.tsx:1-4,29`; `contract.ts:31,36,91` |
| 18 | macOS: `hiddenInset` aplicado e recuo de 84 px em `.platform-darwin` funcionando | NÃO VERIFICÁVEL | sem Mac no ambiente; só leitura do código (`window.ts:36`, `styles.css:56`) |
| 19 | Arrastar a janela pela barra e duplo clique na barra alterna maximizar | NÃO VERIFICÁVEL | depende de mouse real sobre região de arrasto; só leitura (`TitleBar.tsx:41`). O sistema pode consumir o duplo clique antes da página |
| 20 | Botões minimizar e fechar funcionam | NÃO VERIFICÁVEL | não exercitados (fechar encerraria o smoke antes da captura); só leitura (`window.ts:59-64`, `TitleBar.tsx:47,53`) |
| 21 | Redimensionar pelas bordas da janela sem moldura no WSLg | NÃO VERIFICÁVEL | exige mouse real; a fase registra como premissa não testada |
| 22 | Limite de tamanho com o app rodando em tela pequena | NÃO VERIFICÁVEL | monitor daqui tem 2560 px; provado só pelo teste unitário (item 6) |
| 23 | Recuo de 84 px aplicado também à `.titlebar` no macOS | NÃO PEDIDO | `styles.css:56`; o pedido cita só a barra de ferramentas. Declarado no relatório, coerente com o objetivo, não testado em Mac |
| 24 | No macOS com `VHDLSIM_NATIVE_FRAME=1`, `hiddenInset` não é passado mas `platform-darwin` mantém o recuo de 84 px | NÃO PEDIDO | `window.ts:36` + `styles.css:56`; declarado no relatório; sobra um vão à esquerda nesse caso de borda |

## Falhas e lacunas

- Nenhuma FALHA.
- Observação (não é critério): `TitleBar.tsx:38` extrai o nome da pasta com `split('/')`; em Windows nativo (`platform: 'win32'`, caminhos com `\`) a barra mostraria o caminho inteiro. Sem efeito no WSL.
- Observação: `export interface Size` (`windowSize.ts:6`) e `export interface WindowInfo` (`contract.ts:34`) não têm JSDoc próprio no topo; a regra da Conferência cobra função, classe e componente, então não conta como falha.
- Afirmação do relatório não reproduzida: o erro `ENOENT … session-counter_tb.json` do handler `readFile` na primeira execução não apareceu em nenhuma das três execuções daqui (a sessão já existia).
- Mudanças no repositório fora da fase, feitas pelo usuário durante a verificação e não ligadas a ela: `_docs/print2/` (capturas de tela) e edição em `_docs/_plan/_duvidas/2026-12-10-versao-melhorada.md`.

## Incidente durante a verificação

- Na terceira execução do smoke, a janela do app recebeu duas teclas digitadas pelo usuário em outra janela (`id`) no editor de `examples/counter/counter.vhd`, e o `run-all` automático do smoke gravou o arquivo (`idlibrary ieee;`, visível na captura e no Transcript com erro de compilação). O arquivo foi restaurado com `git checkout -- examples/counter/counter.vhd` (diferença era só essa linha) e `npm test` voltou a `14 passed / 75 passed`.
- Causa: comportamento já existente do smoke (janela ganha foco e o `run-all` salva as abas alteradas); não é desta fase. Vale evitar digitar enquanto o smoke roda.

## Não verificado

- Itens 18 a 22: sem Mac e sem mouse real sobre a janela (arrasto, duplo clique, bordas, minimizar, fechar, tela pequena).
