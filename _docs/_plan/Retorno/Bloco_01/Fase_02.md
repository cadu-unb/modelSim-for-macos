# Retorno · Bloco 01 · Fase 02

Status: implementada

## O que foi feito

- `src/shared/menu.ts` (novo): tipos `MenuEntry`, `MenuItemSpec`, `MenuSpec`, `KeyStroke`; constante `MENU` com os cinco menus (File, Compile, Simulate, View, Help) e os rótulos e atalhos do pedido; funções puras `formatAccelerator` e `matchAccelerator`.
- `src/shared/contract.ts`: `AppCommand` ganhou `'toggle-fullscreen' | 'zoom-in' | 'zoom-out' | 'zoom-reset' | 'toggle-devtools' | 'open-ghdl-docs'`. Comentários de `MenuAction` e `AppCommand` atualizados.
- `src/main/app/menu.ts`: reescrito. `buildMenu()` chama `Menu.setApplicationMenu(null)` fora do macOS; no macOS monta o menu nativo a partir de `MENU`, mantendo `appMenu`, `editMenu` (depois de File) e `windowMenu` (antes de Help). Nova função `runAppCommand(cmd)`, que trata os seis comandos novos e repassa `minimize`, `toggle-maximize` e `close` para `appCommand` de `window.ts`.
- `src/main/ipc/handlers.ts`: o handler `appCommand` passa a chamar `runAppCommand`.
- `src/renderer/src/app/MenuBar.tsx` (novo): barra de menus (`.menubar`, `.menu-title`, `.menu-popup`, `.menu-item`). Clique abre e fecha; passar o mouse sobre outro título troca de menu; `Esc`, clique fora ou perda de foco da janela fecham; ↑/↓ percorrem os itens habilitados, ←/→ trocam de menu, `Enter` executa; cada item mostra o atalho por `formatAccelerator`.
- `src/renderer/src/app/TitleBar.tsx`: mostra `MenuBar` quando `customFrame` é `true`; duas props novas (`isMenuItemDisabled`, `onMenuItem`).
- `src/renderer/src/app/App.tsx`: calcula os itens desabilitados (mesmas condições da barra de ferramentas, agora em três constantes compartilhadas: `hasProject`, `busy`, `canSave`); `runMenuItem` executa um item (`action` pelo mapa `handlers` já usado por `api.onMenu`, `command` por `api.appCommand`); ouvinte de `keydown` em `window`, fora do macOS, percorre `MENU` com `matchAccelerator`.
- `src/renderer/src/app/styles.css`: estilos da barra de menus.
- `tests/shared/menu.test.ts` (novo): 10 testes.

Decisões de implementação que o pedido não fixava:

- Os seis comandos novos ficam em `runAppCommand`, dentro de `src/main/app/menu.ts`, e não no corpo do handler: o menu nativo do macOS também precisa executá-los, e `window.ts` (onde está `appCommand`) está fora de "Pode mexer". O handler `appCommand` só chama essa função.
- O ouvinte de atalhos fica em `App.tsx`, não em `MenuBar.tsx`: com `VHDLSIM_NATIVE_FRAME=1` no Linux a barra de menus não aparece, mas o menu nativo também não existe, então os atalhos precisam continuar funcionando.
- O ouvinte usa a fase de captura e chama `preventDefault` e `stopPropagation` quando casa um atalho (mesmo com o item desabilitado): reproduz o menu nativo, em que o atalho não chega à página (o Monaco tem atalho próprio para `Ctrl+Shift+O`, por exemplo).
- O clique no título usa `flushSync`: sem isso o React 19 só desenha a lista num microtask, e a expressão do item 6 do checklist (clique e consulta na mesma expressão) veria a lista vazia.
- A lista aberta usa `position: fixed`, porque `.titlebar` tem `overflow: hidden`.
- No macOS, o item `close` usa o papel nativo `close` (mantém o rótulo do sistema e o ⌘W, como era antes).

## Documentação de código (se `etapas.documentar_codigo`)

- Documentados: `src/shared/menu.ts` (cabeçalho, tipos, `formatAccelerator`, `matchAccelerator`), `src/main/app/menu.ts` (cabeçalho, `runAppCommand`, `buildMenu`), `src/renderer/src/app/MenuBar.tsx` (cabeçalho, props, componente), `src/renderer/src/app/TitleBar.tsx` (cabeçalho, props novas, docstring do componente), `src/renderer/src/app/App.tsx` (comentários de porquê no ouvinte de atalhos e em `runMenuItem`), `src/shared/contract.ts` (comentários de `MenuAction` e `AppCommand`).
- Exceções: `nativeItem` e `parseAccelerator` não têm docstring por serem funções internas (não exportadas); têm comentário de porquê onde cabe.

## Estruturas de dados (se criou ou alterou alguma)

- Estrutura: `MENU: MenuSpec[]` em `src/shared/menu.ts`
  - Chaves do menu: `label` (string), `items` (lista de `MenuItemSpec`).
  - Chaves do item, três formas exclusivas: `{ label, action, accelerator? }` · `{ label, command, accelerator? }` · `{ separator: true }`.
  - Valores controlados: `action` é `MenuAction` e `command` é `AppCommand` (ambos declarados em `src/shared/contract.ts`); `accelerator` usa a sintaxe do Electron com os modificadores `CmdOrCtrl`, `Shift` e `Alt`.
  - Origem única de: rótulos, ordem e atalhos dos menus. O menu nativo do macOS, a barra de menus do app e o ouvinte de atalhos leem daqui.
  - Não guardado em `MENU`: estado habilitado/desabilitado (derivado do estado do app em `App.tsx`) e o texto do atalho por plataforma (derivado por `formatAccelerator`).
- Estrutura alterada: tipo `AppCommand` em `src/shared/contract.ts`, com seis valores novos (lista acima).

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 15 passed (15)`, `Tests 85 passed (85)`, `test exit=0` |
| 2 | `tests/shared/menu.test.ts` cobre os casos de `formatAccelerator` e `matchAccelerator` | passou | `npm test` → `✓ tests/shared/menu.test.ts (10 tests)`; casos pedidos em "writes modifiers by name on linux and win32", "writes modifiers as symbols on darwin", "accepts Ctrl+B…", "refuses when the modifier is missing…", "does not confuse F9 with Shift+F9" |
| 3 | Teste confirma que cada `MenuAction` aparece exatamente uma vez em `MENU` | passou | `npm test` → teste "lists every MenuAction exactly once" (a lista de referência é um `Record<MenuAction, true>`, então o typecheck acusa valor faltando ou sobrando) |
| 4 | Fora do macOS, `Menu.setApplicationMenu(null)` em `src/main/app/menu.ts` | passou | `grep -n setApplicationMenu src/main/app/menu.ts` → `48:    Menu.setApplicationMenu(null)` (dentro de `if (process.platform !== 'darwin')`) |
| 5 | Smoke: `document.querySelectorAll('.menubar .menu-title').length` | passou | `npm run build` (`build exit=0`) + smoke → `smoke js => 5` |
| 6 | Smoke: clique no primeiro título e `.menu-popup .menu-item` > 0 | passou | smoke → `smoke js => true` |

Fumaça extra (mesmo comando de smoke, outra expressão):

- Abrir Simulate, ↓, ←, `Esc` → `{"items":["Run (run length)F9","Run -AllShift+F9","BreakCtrl+. [off]","RestartCtrl+R"],"act":"Run (run length)F9","left":"Compile","closed":true}`: atalhos formatados, Break desabilitado sem simulação, navegação por teclado e fechamento funcionam.
- `keydown` Ctrl+B em `window` → o Transcript termina com `# Compile finished: 2 file(s), Errors: 0, Warnings: 0`: o ouvinte de atalhos executa a ação.
- Ctrl+=, Ctrl+- (duas vezes), Ctrl+0 → `{"start":1500,"zoomIn":1369,"zoomOut":1643,"reset":1500}` (largura da página em px): os comandos de zoom chegam ao main.
- Captura de tela com o menu File aberto conferida a olho: lista abaixo do título, atalhos à direita, Save acinzentado.

Não testado:

- Menu nativo do macOS (o ramo `darwin` de `buildMenu`): não há macOS neste ambiente. Só o typecheck cobre.
- `toggle-fullscreen`, `toggle-devtools` e `open-ghdl-docs`: não exercitados (abrem tela cheia, DevTools e o navegador). `close`, `minimize` e `toggle-maximize` não mudaram.
- Mouse de verdade (passar o mouse para trocar de menu, clique fora): os testes usaram `click()` e eventos de teclado sintéticos.
- Windows: não testado.

## Pendências / dúvidas

- **macOS, menu View:** antes era o papel nativo `viewMenu`; agora vem de `MENU`. Mudam os atalhos de tela cheia (`F11` no lugar de ⌃⌘F) e de DevTools (⇧⌘I no lugar de ⌥⌘I), e somem os itens Reload e Force Reload. O pedido lista o View assim, mas a frase "atalhos atuais preservados" não vale para esses dois no macOS. Para o planejador decidir.
- **Dicas da barra de ferramentas** (`Toolbar.tsx`) continuam mostrando atalhos com símbolos do macOS (⌘O, ⇧F9) em todas as plataformas. Poderiam usar `formatAccelerator`; ficou fora do pedido.
- **Manual de uso:** a fase muda o que o usuário vê (barra de menus própria e atalhos fora do macOS) em caminhos de `projeto.documentacao.usuario.cobre`; fica para a `documentador-manual`.
- **`src/main/app/window.ts`** (fora do escopo): `appCommand` termina em `else win.close()`, então qualquer valor novo de `AppCommand` que chegasse lá fecharia a janela. Hoje não chega, porque `runAppCommand` filtra antes; vale estreitar o tipo do parâmetro numa fase futura.
- O zoom usa passo de 0,5 nível (igual aos papéis de zoom do Electron) e não tem limite mínimo nem máximo.
