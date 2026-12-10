# Bloco 01 · Fase 02: Modelo único de menu e barra de menus própria

Status: pendente

## Pedido

Hoje o menu é o nativo do Electron, montado em `src/main/app/menu.ts`. No Linux sob WSLg ele é lento e destoa do app. Trocar, fora do macOS, por uma barra de menus desenhada dentro do app, na barra de título criada na Fase 01 (`src/renderer/src/app/TitleBar.tsx`).

Fazer:

1. **Modelo único** em `src/shared/menu.ts` (código puro, sem Electron nem React): `MENU: MenuSpec[]`, onde cada menu tem `label` e `items`, e cada item é um de:
   - `{ label, action: MenuAction, accelerator? }` (ação da interface, tipo `MenuAction` de `src/shared/contract.ts`);
   - `{ label, command: AppCommand, accelerator? }` (comando da janela, tipo `AppCommand`);
   - `{ separator: true }`.
2. **Conteúdo** (rótulos e atalhos atuais preservados):
   - **File**: New Project… `CmdOrCtrl+Shift+N` (`new-project`) · Open Project Folder… `CmdOrCtrl+O` (`open-folder`) · Add VHDL File to Project… `CmdOrCtrl+Alt+O` (`open-file`) · New VHDL File… `CmdOrCtrl+N` (`new-file`) · Save `CmdOrCtrl+S` (`save`) · separador · Open Waveform (VCD)… `CmdOrCtrl+Shift+O` (`open-vcd`) · separador · Close Window (`close`).
   - **Compile**: Compile All `CmdOrCtrl+B` (`compile`).
   - **Simulate**: Run (run length) `F9` (`run`) · Run -All `Shift+F9` (`run-all`) · Break `CmdOrCtrl+.` (`break`) · Restart `CmdOrCtrl+R` (`restart`).
   - **View**: Toggle Full Screen `F11` · Zoom In `CmdOrCtrl+=` · Zoom Out `CmdOrCtrl+-` · Actual Size `CmdOrCtrl+0` · separador · Toggle Developer Tools `CmdOrCtrl+Shift+I`.
   - **Help**: GHDL Documentation (abre `https://ghdl.github.io/ghdl/` no navegador).
3. **`AppCommand`** ganha: `'toggle-fullscreen' | 'zoom-in' | 'zoom-out' | 'zoom-reset' | 'toggle-devtools' | 'open-ghdl-docs'`, tratados no handler `appCommand` do main.
4. **Funções puras** em `src/shared/menu.ts`:
   - `formatAccelerator(accel, platform)`: `'CmdOrCtrl+Shift+N'` vira `'Ctrl+Shift+N'` em `linux`/`win32` e `'⇧⌘N'` em `darwin`;
   - `matchAccelerator(accel, ev, platform)`: diz se um evento de teclado (`{ key, ctrlKey, metaKey, shiftKey, altKey }`) corresponde ao atalho.
5. **Main** (`src/main/app/menu.ts`): no macOS, montar o menu nativo a partir de `MENU`, mantendo os papéis `appMenu`, `editMenu` e `windowMenu`. Nas outras plataformas, `Menu.setApplicationMenu(null)`.
6. **Renderer**: `src/renderer/src/app/MenuBar.tsx`, mostrado na barra de título quando `customFrame` é `true`:
   - um título por menu (classe `menu-title`); clique abre a lista (classe `menu-popup`, itens `menu-item`);
   - com um menu aberto, passar o mouse sobre outro título troca de menu;
   - `Esc` ou clique fora fecha; setas ↑/↓ percorrem os itens, ←/→ trocam de menu, `Enter` executa;
   - cada item mostra o atalho formatado por `formatAccelerator`;
   - itens desabilitados conforme o estado: Save sem aba alterada; Compile, Run e Run -All sem projeto ou com simulação em andamento; Break só com simulação em andamento; Restart e New VHDL File sem projeto.
7. **Atalhos fora do macOS**: um ouvinte de `keydown` em `window` percorre `MENU` com `matchAccelerator` e executa o item habilitado. Itens `action` chamam o mesmo mapa de handlers que `App.tsx` já usa para `api.onMenu`; itens `command` chamam `api.appCommand`.

## Premissas

- Fora do macOS o menu nativo é removido (`setApplicationMenu(null)`) e os atalhos passam a ser tratados no renderer: evita depender do comportamento do menu oculto no WSLg e deixa o casamento de atalhos testável.
- Copiar, colar, recortar e desfazer continuam funcionando sem menu Edit no Linux e no Windows (o Chromium e o editor Monaco tratam essas teclas); por isso Edit só existe no menu nativo do macOS.
- Todos os atalhos têm modificador ou são teclas de função, então o ouvinte global não interfere na digitação.
- O caminho `sendMenu` (main) → `api.onMenu` (renderer) continua existindo: o macOS e o smoke test usam.

## Depende de

- Bloco 01 · Fase 01 (barra de título, `windowInfo`, `appCommand`).

## Escopo

- Pode mexer: `src/shared/menu.ts` (novo), `src/shared/contract.ts`, `src/main/app/menu.ts`, `src/main/ipc/handlers.ts`, `src/renderer/src/app/` (`MenuBar.tsx` novo, `TitleBar.tsx`, `App.tsx`, `styles.css`), `tests/shared/menu.test.ts` (novo).
- Não mexer: `src/main/ghdl/`, `src/main/project/`, `src/renderer/src/features/`, `src/main/app/smoke.ts`, `package.json`, `package-lock.json`.

## Como conferir a interface (smoke)

```bash
npm run build
VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_WAIT=1500 \
VHDLSIM_SMOKE_JS='<expressão>' npx electron . --no-sandbox
```

Imprime `smoke js => <valor>` e fecha.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `tests/shared/menu.test.ts` existe e cobre: `formatAccelerator('CmdOrCtrl+Shift+N', 'linux') === 'Ctrl+Shift+N'`; o mesmo atalho em `'darwin'` resulta em `'⇧⌘N'`; `matchAccelerator` aceita Ctrl+B para `CmdOrCtrl+B` em `linux` e recusa quando falta o modificador; `F9` e `Shift+F9` não se confundem.
- [ ] 3. Um teste confirma que cada valor de `MenuAction` (de `src/shared/contract.ts`) aparece exatamente uma vez em `MENU`.
- [ ] 4. Em `src/main/app/menu.ts`, fora do macOS é chamado `Menu.setApplicationMenu(null)`.
- [ ] 5. No Linux, o smoke com `document.querySelectorAll('.menubar .menu-title').length` imprime `smoke js => 5`.
- [ ] 6. No Linux, o smoke com `(document.querySelector('.menubar .menu-title').click(), document.querySelectorAll('.menu-popup .menu-item').length > 0)` imprime `smoke js => true`.
