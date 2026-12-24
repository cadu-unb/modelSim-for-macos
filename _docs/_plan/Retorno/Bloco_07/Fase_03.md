# Retorno · Bloco 07 · Fase 03

Status: implementada

## O que foi feito

- `src/renderer/src/app/styles.css`: as cores saíram das regras e viraram variáveis. Três blocos no topo: tokens sem cor (`:root`), tema escuro (`:root, :root[data-theme='dark']`, com os valores de antes) e tema claro (`:root[data-theme='light']`, mesmas variáveis). Incluídas também as cores escritas como `rgba(...)` e `white`. `body` ganhou `background: var(--bg)` (antes só `:root` tinha fundo, e a cor calculada do corpo era transparente).
- `src/renderer/src/ui/theme.ts`: tipos `ThemeName` (`dark | light`) e `ThemeChoice` (+ `system`), `THEME_CHOICES`, `DEFAULT_THEME_CHOICE`, `THEME_STORAGE_KEY` (`vhdlsim.theme`), `isThemeChoice`, `resolveTheme`, `loadThemeChoice`, `saveThemeChoice`; `WavePalette` e `WAVE_PALETTES` (paleta do canvas por tema, com as cores de sinal de cada tema e a cor da faixa de seleção, que estava fixa em `draw.ts`).
- `src/renderer/src/ui/useTheme.ts` (novo): guarda a escolha, escreve `data-theme` em `<html>`, grava em `localStorage`, segue `prefers-color-scheme` quando a escolha é `system`, e dá os hooks `useTheme` e `useThemeChoice`.
- `src/renderer/src/main.tsx`: chama `initTheme` antes de montar o React e informa a cor de fundo ao main.
- `src/renderer/src/features/waveform/draw.ts`: `COLORS` e `WavePalette` saíram daqui; `WaveScene.palette` passou a ser obrigatória.
- `src/renderer/src/features/waveform/Waveform.tsx`: passa a paleta do tema em uso para `drawWaves`; a troca de tema repinta a onda.
- `src/renderer/src/features/waveform/theme.ts`: fica só com os nomes das cores de sinal e a consulta `waveColor`; as cores vêm de `ui/theme.ts` (`WAVE_COLORS` deixou de existir).
- `src/renderer/src/features/waveform/WaveContextMenu.tsx`: as amostras do submenu Color usam as cores do tema em uso.
- `src/renderer/src/features/waveform/exportImage.ts`: os fundos `dark` e `light` da exportação usam `WAVE_PALETTES` (a paleta clara que existia aqui foi movida para `ui/theme.ts`).
- `src/renderer/src/features/editor/monaco/vhdlLanguage.ts`: tema `vhdlsim-light` (mesmas categorias de token do escuro) e `EDITOR_THEMES`. `EditorPane.tsx` escolhe o tema do editor pelo tema do app.
- `src/shared/contract.ts`: `MenuAction` ganhou `theme-dark`, `theme-light`, `theme-system`; `Api` ganhou `setThemeBackground(color)`.
- `src/shared/menu.ts`: itens `Theme: Dark`, `Theme: Light`, `Theme: System` no menu View.
- `src/renderer/src/app/App.tsx`: executa os três itens e o comando `theme`; marca o item do tema escolhido.
- `src/renderer/src/app/ExportImageDialog.tsx`: rótulo `Dark (as on screen)` virou `Dark (black background)`, porque a tela agora pode estar clara.
- `src/main/app/settings.ts`: `themeBackground` em `settings.json`, com `setThemeBackground` (só aceita `#rrggbb`) e `themeBackground()`.
- `src/main/app/window.ts`: `backgroundColor` vem de `themeBackground()`.
- `src/main/ipc/handlers.ts`: handler `setThemeBackground` (grava e aplica na janela aberta).
- `src/renderer/src/features/transcript/commands.ts` e `help.ts`: comando `theme dark | light | system`.
- `README.md`: linha do comando `theme` na tabela de comandos.
- Testes: `tests/renderer/theme.test.ts` (novo), `tests/renderer/commands.test.ts`, `tests/shared/menu.test.ts`, `tests/ui/theme-switch.ui.mjs` e `tests/ui/theme-light.ui.mjs` (novos). `tests/ui/layout-persist.ui.mjs` foi ajustado: ele lia todos os itens marcados do menu View e passou a ignorar os de tema.

## Documentação de código

- Documentados: `ui/theme.ts`, `ui/useTheme.ts`, `main.tsx`, `features/waveform/theme.ts`, e o que foi acrescentado em `draw.ts`, `exportImage.ts`, `Waveform.tsx`, `WaveContextMenu.tsx`, `vhdlLanguage.ts`, `contract.ts`, `menu.ts`, `settings.ts`, `window.ts`, `handlers.ts`, `commands.ts`, `App.tsx`, `styles.css` e os dois roteiros novos.
- Exceções: `vhdlLanguage.ts` e `EditorPane.tsx` continuam sem cabeçalho de módulo (já não tinham; só o trecho novo foi documentado).

## Estruturas de dados

- Estrutura: escolha de tema · Onde: `localStorage`, chave `vhdlsim.theme` · Valores controlados: `dark`, `light`, `system` (`THEME_CHOICES` em `ui/theme.ts`); ausente ou inválido = `dark` · Origem única de: qual tema o usuário escolheu. O tema aplicado (`data-theme` = `dark | light`) é derivado dela e não é gravado.
- Estrutura: `userData/settings.json` · Chave nova: `themeBackground` (texto `#rrggbb`) · Origem única de: a cor com que a próxima janela abre. É cópia do `--bg` do tema aplicado, lida do CSS pelo renderer; o main não conhece os temas.
- Estrutura: `WAVE_PALETTES` (`ui/theme.ts`) · Chaves: `dark`, `light`, cada uma um `WavePalette` (`bg`, `grid`, `wave`, `waveSel`, `selection`, `divider`, `group`, `x`, `z`, `u`, `text`, `ruler`, `rulerText`, `tick`, `beyond`, `cursorActive`, `cursor`, `cursorText`, `signals`) · `signals`: `green`, `yellow`, `cyan`, `magenta`, `orange`, `blue`, `red`, `white`, os mesmos nomes nos dois temas · Origem única de: cores do canvas da onda, na tela e na imagem exportada.
- Estrutura: variáveis CSS de tema (`styles.css`) · Origem única de: cores de tudo que é desenhado com CSS. Os dois blocos definem o mesmo conjunto de variáveis (há teste).
- Duplicação que já existia e continua: as cores da lista de nomes e valores na imagem exportada (`DARK_LIST` e `LIGHT_LIST` em `exportImage.ts`) repetem as variáveis `--wave-*`. O tema claro do CSS usa os mesmos valores de `LIGHT_LIST`.
- `MenuAction`: valores novos `theme-dark`, `theme-light`, `theme-system`.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa | passou | `npm run typecheck` → `exit=0` · `npm test` → `Test Files 32 passed (32)`, `Tests 271 passed (271)`, `exit=0` |
| 2 | Teste de contraste ≥ 4,5 para `--text`/`--bg`, `--text`/`--panel` e traço/fundo da onda, nos dois temas | passou | `npm test` → `tests/renderer/theme.test.ts` passa. A função `contrast` está no próprio teste; as variáveis são lidas de `styles.css` e a paleta de `WAVE_PALETTES` |
| 3 | `grep -nE "#[0-9a-fA-F]{3,8}" styles.css` só encontra cores nos dois blocos de tema | passou | o grep dá 132 linhas, da 25 à 175; os blocos vão das linhas 23 a 100 (escuro) e 102 a 176 (claro) |
| 4 | Roteiro `theme-switch` | passou | `npm run test:ui` → `ok theme-switch {"start":{"theme":"dark","body":"rgb(30, 31, 34)",…},"light":{"theme":"light","body":"rgb(247, 248, 250)","stored":"light","waveWhite":0.90,…},"dark":{"theme":"dark","body":"rgb(30, 31, 34)","stored":"dark","waveWhite":0,…}}` |
| 5 | Teste de `parseCommand` para os três valores e um inválido; `help.ts` e `README.md` citam o comando | passou | `npm test` → `tests/renderer/commands.test.ts` passa (`theme pink` → `Usage: theme <dark|light|system>`) · `grep -n theme help.ts README.md` → `help.ts:35` e `README.md:126` |
| 6 | `npm run test:ui` passa com todos os roteiros; duas capturas da mesma tela com onda, uma por tema | passou | `npm run test:ui` → `ui-test: all 25 passed`, `exit=0`. Capturas abaixo |

Capturas (mesma tela, depois do Run -All):

- Tema escuro: ![tema escuro](Fase_03-tema-escuro.png)
- Tema claro: ![tema claro](Fase_03-tema-claro.png)

Fumaça além do checklist:

- Menu View: `theme-light` confere os três itens, a marca que acompanha a escolha, `system` seguindo `prefers-color-scheme`, e o editor trocando de tema nos dois sentidos com um arquivo aberto (`"editor":[false,true,false]`, sendo `true` = tema escuro do Monaco).
- `settings.json` depois da bateria: `{"themeBackground":"#1e1f22"}`. O renderer informou a cor e o main gravou.

Não testado:

- A ausência de clarão ao abrir (item 5 do pedido) não tem teste automático: não há como observar a primeira pintura da janela pelos roteiros. Conferido só que a cor chega a `settings.json` e que `window.ts` a usa em `backgroundColor`.
- Menu nativo do macOS: não há macOS neste ambiente.

Primeira rodada completa de `npm run test:ui`: `layout-persist` falhou (1 de 25), porque contava `Theme: Dark` entre os itens marcados do View. Corrigido no roteiro; a segunda rodada passou inteira.

## Pendências / dúvidas

- **Forma do menu.** O pedido diz "View → Theme com Dark, Light e System". Ficou como três itens no próprio View (`Theme: Dark`, `Theme: Light`, `Theme: System`), sem submenu: `MENU` não tem submenus, e criá-los exigiria mexer em `MenuBar.tsx` e em `src/main/app/menu.ts`, que o escopo não cita. Se o submenu for obrigatório, é fase nova.
- **Menu nativo do macOS sem marca.** O menu nativo não desenha marca em nenhum item (os de painel também não). Os itens de tema funcionam lá, mas sem indicar o ativo. `src/main/app/menu.ts` está fora do escopo.
- **Os roteiros de interface usam o `userData` real.** `theme-light` e `theme-switch` terminam com a escolha `dark` gravada. Quem usa o app em tema claro nesta máquina volta para o escuro depois de `npm run test:ui`. O mesmo já acontece com a disposição dos painéis.
- **Manual do usuário.** A fase muda o que o usuário vê (menu View, comando `theme`). `_docs/` não foi tocado: é da `documentador-manual`.
- **Fundo do editor escuro.** `#1b1c1f` no Monaco, diferente de `--bg` (`#1e1f22`). Já era assim; mantido para não mudar a aparência.
