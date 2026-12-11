# Verificação · Bloco 01 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 21 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 3

Verificação com contexto isolado (2026-12-10), comandos rodados dentro do Ubuntu (WSL) pelo embrulho do perfil do projeto. Os smokes usaram cópias de `examples/counter` em `mktemp -d`. As medidas de estilo vêm de `getComputedStyle` dentro do smoke (sonda em `/tmp/verif13/probe.js`).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` sai com 0 e `npm test` passa | OK | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 15 passed (15)`, `Tests 85 passed (85)`, `test exit=0` |
| 2 | Critério 2: `grep -rn "Menlo\|apple-system" src/renderer` só acha `--font-mono` e `MONO_FONT` | OK | saída com 2 linhas: `src/renderer/src/ui/theme.ts:7` e `src/renderer/src/app/styles.css:16` |
| 3 | Critério 3: nenhum emoji em `src/renderer` | OK | `grep -rnP "[\x{1F300}-\x{1FAFF}]" src/renderer` → sem saída, `exit=1`; no smoke, `/[\u{1F300}-\u{1FAFF}]/u.test(document.body.innerText)` → `false` |
| 4 | Critério 4: `ui/icons.tsx` existe, `app/icons.tsx` não, sem `icons=`, `package*.json` sem mudança | OK | `ls src/renderer/src/ui/` → `icons.tsx` (3514 bytes), `theme.ts`; `ls src/renderer/src/app/icons.tsx` → `No such file or directory`; `grep -rn "icons=" src/renderer` → sem saída, `exit=1`; `git diff --stat package.json package-lock.json` → sem saída |
| 5 | Critério 5: smoke `document.querySelectorAll('.toolbar svg').length >= 8` | OK | `npm run build` → `✓ built in 1.67s`, `build exit=0`; smoke → `smoke js => true` (sonda: 10 SVGs na toolbar) |
| 6 | Critério 6: smoke, nenhum `title` da toolbar com `⌘` | OK | smoke → `smoke js => false` |
| 7 | Pedido 1: tokens em `:root` com os valores pedidos | OK | `src/renderer/src/app/styles.css:14-22` (`--font-ui`, `--font-mono`, `--radius: 6px`, `--sp-1/2/3: 4/8/12px`, `--control-h: 26px`, `--transition: 120ms`), iguais ao pedido |
| 8 | Pedido 1: todo o CSS usa `var(--font-ui)` / `var(--font-mono)` | OK | `grep "font-family" styles.css` → só `var(--font-ui)`, `var(--font-mono)` e `inherit` (`styles.css:23,34,46,96,146,157,158,164,177,194,198`); sonda: raiz e botões em `system-ui, "Segoe UI", Ubuntu, "Noto Sans", sans-serif`, `.now`, `.transcript-body` e `.wave-name` na lista mono |
| 9 | Pedido 2: `features/waveform/theme.ts` exporta `MONO_FONT`, usado em `draw.ts`; cores da onda intactas | OK | `features/waveform/theme.ts:5` (reexporta de `ui/theme.ts:7`); `draw.ts:8,90,115,251`; `git diff draw.ts` só toca o import e as três linhas de fonte; sonda: fonte dos canvas = `11px ui-monospace, …` e `12px ui-monospace, …`; captura com fundo preto e traço verde |
| 10 | Premissa: `MONO_FONT` mora em `ui/theme.ts`, mesma lista de `--font-mono`, e o Monaco usa a constante | OK | `ui/theme.ts:7` igual a `styles.css:16`; `EditorPane.tsx:5,67` (diff do arquivo: só import e `fontFamily`); sonda abrindo `counter.vhd`: `.monaco-editor .view-lines` com `ui-monospace, "JetBrains Mono", …, Menlo, monospace, "Droid Sans Mono", monospace` |
| 11 | Pedido 3: `ui/icons.tsx` com os 20 ícones, SVG inline de 16 px, `stroke="currentColor"`, sem preenchimento | OK | `ui/icons.tsx:13-24` e 20 exportações em `:32-94` (uma por ícone da lista do pedido); sonda: todos os `svg.icon` da página com `width=16`, `stroke=currentColor`, `fill=none` |
| 12 | Pedido 3: ícones no lugar de emojis/glifos em Toolbar, barra da onda, ProjectPanel, aba Wave e barra de título; rótulos mantidos | OK | `Toolbar.tsx:43-70`, `Waveform.tsx:181-192`, `ProjectPanel.tsx:45-46`, `App.tsx:405,418`, `TitleBar.tsx:41-49`; sonda: SVGs = 10 toolbar, 5 `.wave-toolbar`, 2 `.panel-title`, 1 `.wave-tab`, 3 `.win-btn`, 1 `.tab .close`; rótulos `Open Folder … Open VCD` iguais aos de `git show HEAD:…/Toolbar.tsx` |
| 13 | Pedido 3 / premissa: importação direta de `ui/icons`, sem propriedade `icons`; `features/` não importa `app/` | OK | `Waveform.tsx:9`, `ProjectPanel.tsx:3`, `App.tsx:25`, `Toolbar.tsx:6`, `TitleBar.tsx:9`; `✓ tests/architecture.test.ts (7 tests)` |
| 14 | Pedido 4: `title` da toolbar montado com `formatAccelerator(accel, platform)`, acelerador vindo de `MENU` | OK | `Toolbar.tsx:37-40`; `App.tsx` passa `platform={windowInfo?.platform ?? null}`; sonda no Linux: `Open project folder (Ctrl+O)`, `… (Ctrl+Alt+O)`, `New VHDL file (Ctrl+N)`, `Save (Ctrl+S)`, `Compile all (Ctrl+B)`, `Run (F9)`, `Run -All (Shift+F9)`, `Break (Ctrl+.)`, `Restart (Ctrl+R)`, `… (Ctrl+Shift+O)` |
| 15 | Pedido 5: botões, `select` e `input` com `--control-h`, `--radius` e transição de fundo e borda | OK | `styles.css:31-36,44-48`; sonda: botão, `select` e `input` da toolbar, `.bottom form input` e `.objects-filter` com `26px`, `6px`, `background-color, border-color 0.12s` (exceções no item 25) |
| 16 | Pedido 5: anel de foco só para teclado (`:focus-visible`) | OK | `styles.css:51`; a regra antiga `input:focus, select:focus { outline … }` (HEAD `styles.css:32`) saiu; sonda: regra `button:focus-visible, select:focus-visible, input:focus-visible` carregada. Só leitura e regra carregada (ver item 23) |
| 17 | Pedido 5: barras de rolagem estilizadas no tom do painel | OK | `styles.css:54-57` (thumb em `var(--border)`, trilho transparente); regras `::-webkit-scrollbar*` carregadas na sonda; barra do Transcript visível na captura |
| 18 | Pedido 5: cabeçalhos de painel com o mesmo espaçamento | OK | `styles.css:111-114` (regra única para `.panel-title` e `.objects-title`); sonda: os quatro cabeçalhos (Project, Instances, Objects, Transcript) com `padding 0px 8px`, altura `28px` |
| 19 | Pedido 5: barra de status menos saturada que `#1a4a8a`, contraste mantido | OK | `styles.css:13,106`; sonda: fundo `rgb(47, 59, 82)`, texto `rgb(230, 238, 252)`; saturação HSL 27% (antes 68%); contraste calculado ≈ 9,6:1 (antes ≈ 7,5:1) |
| 20 | Escopo: só arquivos de "Pode mexer"; `src/main/`, `src/shared/`, `src/preload/` e `package*.json` sem toque desta fase; classes do smoke mantidas | OK | arquivos com hora ≥ 20:58 (depois da verificação da Fase 02, 20:55): só `styles.css`, `App.tsx`, `Toolbar.tsx`, `TitleBar.tsx`, `EditorPane.tsx`, `ProjectPanel.tsx`, `Waveform.tsx`, `draw.ts`, `waveform/theme.ts`, `ui/*`; `src/main`, `src/shared`, `src/preload` com hora ≤ 20:48; sonda: `.bottom form input=1`, `.tl=11`, `.wave-name=6`, `.toolbar=1`, `.titlebar=1`, `.menubar=1` |
| 21 | Documentação de código (Conferência da `documentador-codigo`): públicos novos com docstring, sem lógica alterada | OK | `ui/icons.tsx:1-6,9` e JSDoc em cada exportação (`:31-93`); `ui/theme.ts:1-6`; `features/waveform/theme.ts:1-4`; `Toolbar.tsx:1,34,36`; `ProjectPanel.tsx:1`; diffs de `features/` só trocam fonte, glifo → ícone e import |
| 22 | macOS: dicas com `⌘`, recuo dos botões de janela, fontes | NÃO VERIFICÁVEL | sem Mac no ambiente; só leitura de `Toolbar.tsx:39` e `styles.css:93` |
| 23 | Anel de foco aparece com Tab e não aparece com clique; hover e transição a olho | NÃO VERIFICÁVEL | o smoke não tem teclado nem mouse reais; só a regra em `styles.css:51` (item 16) |
| 24 | Fonte realmente desenhada no Ubuntu | NÃO VERIFICÁVEL | as listas chegam certas (itens 8 a 10), mas `fc-match ui-monospace` e `fc-match system-ui` devolvem `Noto Sans`; qual fonte o Chromium escolhe para `ui-monospace` não foi medido. A captura mostra texto monoespaçado no Transcript e na onda |
| 25 | `button.mini` com altura fixa de `20px`, `.win-btn` com `height: auto`, e `.transcript-input input:focus-visible { outline: none }` | NÃO PEDIDO | `styles.css:41,82,159`; sonda: `button.mini` com `20px`. Exceções a "botões com `--control-h`" e ao anel de foco, não citadas no relatório. O campo do Transcript já não tinha anel antes (HEAD `styles.css:109`) |
| 26 | Token `--status-bg`, classe `.icon` e `:where(:not([type='checkbox'], [type='radio']))` na regra de `input` | NÃO PEDIDO | `styles.css:13,37,44`; `--status-bg` está no relatório, os outros dois não; sem efeito contrário ao pedido |
| 27 | Cabeçalho de módulo acrescentado em `ProjectPanel.tsx` | NÃO PEDIDO | `ProjectPanel.tsx:1`; declarado no relatório; é comentário, dentro do escopo |

## Falhas e lacunas

- Nenhuma FALHA.
- Observação: `examples/counter/.vhdlsim/work-08/` (ignorado pelo git) tem arquivos gravados às 21:02:50, hora da segunda passagem da implementação. Os testes copiam o exemplo para pasta temporária (`tests/main/ghdl.test.ts:30`, `force.test.ts:56`), então alguma execução do app abriu `examples/counter` direto, o que o perfil proíbe e o relatório diz não ter feito. Não dá para saber quem rodou. `git status --short examples` está vazio: nenhum arquivo versionado mudou.
- Observação: `.wave-head` (cabeçalho das colunas Signal / Value da onda) e `.project-cols` continuam com espaçamento próprio (`styles.css:170-171,118`). São cabeçalhos de coluna, não de painel; não contado como falha.
- Observação: enquanto `api.windowInfo()` não responde, `platform` é `null` e as dicas saem sem atalho (`Toolbar.tsx:39`). Dura só o primeiro instante.
- Pendências do relatório confirmadas: `docs/arquitetura.md` não cita `src/renderer/src/ui/` (`grep "ui/" docs/arquitetura.md` sem saída) e `tests/architecture.test.ts` não tem regra para `ui/`.
- O `git diff` mistura as Fases 01, 02 e 03 (nenhuma tem commit); a separação foi feita pela hora dos arquivos e pelo conteúdo.

## Não verificado

- Itens 22 a 24: sem Mac, sem teclado e mouse reais sobre a janela, e sem medir a fonte efetivamente usada pelo Chromium.
- Glifos que ficaram (`✓ ✗ ! ?`, `▸`, `+`/`−`, `•`, `✓` do menu de contexto): conferidos só contra a premissa da fase, que os permite (`ProjectPanel.tsx:22,75`, `ObjectsPanel.tsx:33`, `SignalList.tsx:58`, `App.tsx:410`, `styles.css:205`).

## Execução

- Quatro execuções do smoke (critérios 5 e 6, e a sonda duas vezes); todas fecharam sozinhas com saída 0. Nenhum processo do Electron ficou rodando; `git status --short examples` vazio ao final.
- Capturas e a sonda ficaram em `/tmp/verif13/` dentro do Ubuntu (fora do repositório).
