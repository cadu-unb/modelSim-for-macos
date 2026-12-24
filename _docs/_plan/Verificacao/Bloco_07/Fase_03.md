# Verificação · Bloco 07 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 4

Verificação isolada (2026-12-24), comandos rodados dentro do Ubuntu (WSL) pelo embrulho do perfil.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` sai com 0 e `npm test` passa | OK | `npm run typecheck` → `exit=0`; `npm test` → `Test Files 32 passed (32)`, `Tests 271 passed (271)`, `exit=0` |
| 2 | Critério 2: teste de contraste ≥ 4,5 (`--text`/`--bg`, `--text`/`--panel`, traço/fundo da onda) nos dois temas | OK | `tests/renderer/theme.test.ts:17-34` (função pura `contrast`), `:57-61` (CSS, lido de `styles.css`), `:81-85` (onda); `theme.test.ts (16 tests)` passou |
| 3 | Critério 3: o grep de cores em `styles.css` só acha linhas dentro dos dois blocos de tema | OK | grep → 132 linhas, primeira 25, última 175; blocos em `styles.css:23-100` (escuro) e `:102-176` (claro). Sem `rgba(` fora dos blocos (conferido com `awk 'NR>176'`) e `theme.test.ts:74-77` cobra isso |
| 4 | Critério 4: roteiro `theme-switch` (`theme light` muda `data-theme` e o fundo do corpo fica claro; `theme dark` volta; `localStorage` guarda) | OK | `tests/ui/theme-switch.ui.mjs:63-97`; rodado: `ok theme-switch {"start":{"theme":"dark","body":"rgb(30, 31, 34)","stored":"dark",…},"light":{"theme":"light","body":"rgb(247, 248, 250)","stored":"light","waveWhite":0.905…},…}` |
| 5 | Critério 5: teste de `parseCommand` para `theme dark/light/system` e valor inválido; `help.ts` e `README.md` citam o comando | OK | `tests/renderer/commands.test.ts:119-127` (passou, 12 testes); `help.ts:35`; `README.md:126` |
| 6 | Critério 6: `npm run test:ui` passa com todos os roteiros; duas capturas da mesma tela com onda, uma por tema | OK | `npm run test:ui` → `ui-test: all 25 passed`, `exit=0`; `Retorno/Bloco_07/Fase_03-tema-escuro.png` e `Fase_03-tema-claro.png` abertas: mesma tela, 6 sinais com onda, fundo preto/traço verde e fundo branco/traço verde escuro |
| 7 | Pedido 1: tema atual vira `dark` sem mudar valores; `light` com as mesmas variáveis; aplicado por `data-theme` em `<html>` | OK | `git show HEAD:…/styles.css` × `styles.css:25-37` (mesmos `--bg`, `--panel`, `--panel2`, `--border`, `--text`, `--dim`, `--accent`, `--ok`, `--err`, `--warn`); `useTheme.ts:28`; teste "the two themes define the same variables" passou |
| 8 | Pedido 2: paleta da onda por tema em `ui/theme.ts`; `drawWaves` recebe a paleta; troca de tema repinta sem recarregar | OK | `ui/theme.ts:112-155`; `draw.ts:40,69`; `Waveform.tsx:149,252,269`; roteiro: `waveWhite` 0 → 0,905 → 0 com `signals` igual a 6 nas três leituras |
| 9 | Pedido 2: `X`, `Z`, `U` continuam vermelho, amarelo e laranja em cada fundo | OK | `ui/theme.ts:121-123` e `:142-144`; contraste ≥ 3 cobrado em `theme.test.ts:87-90` (nota: no claro o `Z` é `#a06a00`, um ocre) |
| 10 | Pedido 3: tema claro do Monaco com as mesmas categorias; trocar o tema do app troca o do editor | OK | `vhdlLanguage.ts:74-110` (11 regras em cada tema, mesmos tokens); `EditorPane.tsx:19,65`; roteiro `theme-light` passou (`"editor":[false,…`) |
| 11 | Pedido 4: `MenuAction` com `theme-dark`, `theme-light`, `theme-system`; marca na opção ativa | OK | `contract.ts:38-40`; `menu.ts:82-84`; `App.tsx:88,705,732-734`; roteiro `theme-light`: `"checked":["Theme: Dark"]` → `["Theme: System"]` → `["Theme: Light"]` |
| 12 | Pedido 4: escolha em `localStorage` (`vhdlsim.theme`), padrão `dark`, `system` segue `prefers-color-scheme` | OK | `ui/theme.ts:22,25,31,34-41`; `useTheme.ts:14,43`; `theme.test.ts` "defaults to dark…" e "resolves system…" passaram |
| 13 | Pedido 5: tema aplicado antes de montar o React | OK | `main.tsx:12` (`initTheme`) antes de `:14` (`createRoot`) |
| 14 | Pedido 5: `setThemeBackground(color)` no contrato, guardado em `settings.json`, usado em `backgroundColor` | OK | `contract.ts:165,208`; `handlers.ts:132-135`; `settings.ts:46-58` (só `#rrggbb`); `window.ts:36` |
| 15 | Pedido 6: comando `theme dark \| light \| system` em `commands.ts`, executado pelo app | OK | `commands.ts:53,198,259-261`; `App.tsx:634-635` |
| 16 | `README.md`: só a tabela de comandos foi mexida | OK | `git diff --stat README.md` → `1 insertion(+)`, a linha do comando `theme` |
| 17 | "Não mexer" respeitado (`src/main/ghdl/`, `src/main/app/menu.ts`, `src/preload/`) | OK | `git status --short src/main/ghdl src/main/app/menu.ts src/preload` → vazio |
| 18 | Documentação de código do que foi tocado | OK | cabeçalho de módulo e JSDoc em `ui/theme.ts:1-50`, `ui/useTheme.ts:1-65`, `main.tsx:1`, `settings.ts:45,54`, `contract.ts:162-164`, `vhdlLanguage.ts:4`; exceção declarada (`vhdlLanguage.ts`/`EditorPane.tsx` sem cabeçalho de módulo) confere |
| 19 | Sem stub, TODO ou código morto nos módulos novos | OK | `grep -n "TODO\|FIXME"` em `ui/theme.ts`, `ui/useTheme.ts`, `main.tsx` → nada; `WAVE_COLORS`/`COLORS` antigos não aparecem mais nos imports lidos |
| 20 | Pedido 5: ausência de clarão ao abrir | NÃO VERIFICÁVEL | a primeira pintura da janela não é observável pelos roteiros; só o encadeamento do item 14 foi conferido em código |
| 21 | Relatório: `settings.json` com `{"themeBackground":"#1e1f22"}` depois da bateria | NÃO VERIFICÁVEL | o arquivo do `userData` não foi localizado nesta verificação; a gravação foi conferida só em código (`settings.ts:50`) |
| 22 | Menu nativo do macOS com os itens de tema | NÃO VERIFICÁVEL | não há macOS neste ambiente |
| 23 | Pedido 4 pede "View → Theme" com `Dark`, `Light`, `System`; entregue como três itens soltos no View (`Theme: Dark` etc.), sem submenu | NÃO PEDIDO | `menu.ts:82-84`; desvio de forma declarado em "Pendências" do relatório |
| 24 | `body` ganhou `background: var(--bg)` | NÃO PEDIDO | declarado no relatório; necessário para o critério 4 (cor calculada do corpo) |
| 25 | `ExportImageDialog.tsx`: rótulo `Dark (as on screen)` → `Dark (black background)`; `WaveContextMenu.tsx` e `exportImage.ts` passam a usar `WAVE_PALETTES` | NÃO PEDIDO | declarado; `exportImage.ts:9`; `wave-export` passou com `"choices":["Dark (black background)",…]`. A exportação está prevista nas Premissas; os dois arquivos de `features/waveform/` não estão na lista entre parênteses do Escopo |
| 26 | `tests/ui/layout-persist.ui.mjs` (roteiro de fase anterior) ajustado para ignorar os itens de tema | NÃO PEDIDO | declarado; `ok layout-persist {"viewItems":["Project","Objects","Transcript","Reset Layout"],…}` |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Ressalva de forma (item 23): o pedido descreve um submenu **View → Theme**; a entrega são três itens no próprio View. O implementador justifica (sem submenus em `MENU`; `MenuBar.tsx` e `src/main/app/menu.ts` fora do escopo). Cabe ao usuário aceitar ou abrir fase nova.
- Menu nativo do macOS não mostra marca na opção ativa (declarado no relatório; `src/main/app/menu.ts` fora do escopo). O pedido fala em "marca na opção ativa" sem distinguir os dois menus.
- Os roteiros `theme-switch` e `theme-light` gravam a escolha `dark` no `userData` real da máquina (declarado); quem usa o tema claro volta ao escuro depois de `npm run test:ui`.
- A árvore de trabalho mistura as Fases 01 a 03 do bloco sem commit; a atribuição de cada mudança à Fase 03 foi feita por conteúdo, não por `git diff` isolado.
- `DARK_LIST`/`LIGHT_LIST` de `exportImage.ts` repetem as variáveis `--wave-*` (duplicação que já existia, declarada).

## Não verificado

- Ausência de clarão na abertura da janela: não há como observar a primeira pintura.
- Conteúdo de `userData/settings.json` depois da bateria: arquivo não localizado.
- Menu nativo do macOS: sem macOS aqui.
- Contraste das cores de token do tema claro do Monaco: não há teste; só a equivalência de categorias foi conferida.
