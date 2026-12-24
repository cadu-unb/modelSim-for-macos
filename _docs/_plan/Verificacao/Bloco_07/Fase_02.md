# Verificação · Bloco 07 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 21 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 2

Verificado em 2026-12-24, no WSL (Node do nvm, GHDL 5.0.1, xvfb), em contexto isolado de quem implementou. Comandos rodados por mim: `npm run typecheck`, `npm test`, `npx vitest run tests/renderer/layout.test.ts --reporter=verbose`, `npm run test:ui` (bateria inteira).

Aviso de método: as Fases 01 e 02 estão juntas na árvore de trabalho, sem commit entre elas. O que é da Fase 02 foi separado pela data de modificação dos arquivos (posteriores ao veredito da Fase 01, 11:18) e pelo conteúdo.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| C1 | `npm run typecheck` sai com 0 e `npm test` passa | OK | `npm run typecheck` → `TYPECHECK_EXIT=0` · `npm test` → `Test Files 31 passed (31)`, `Tests 254 passed (254)`, `TEST_EXIT=0` |
| C2 | `tests/renderer/layout.test.ts` cobre `reorderPanel`: posição pedida, demais em ordem | OK | `tests/renderer/layout.test.ts:57-90` · `:62-65` (posições 0, 1, 2 com os outros dois na ordem que tinham) · rodada detalhada: 5 testes `reorderPanel > …` com `✓` (posição pedida; vindo de outra região; além do fim e negativa; painel escondido; imutabilidade) |
| C3 | Roteiro `layout-drag`: `project` até a faixa da direita vai para a região direita; arrasto de 3 pontos não move nada | OK | `npm run test:ui` → `ok layout-drag {"start":{"project":"left",…},"shortZones":"","afterShort":{"project":"left","objects":"right","transcript":"bottom"},"dragZones":"left,right*,bottom","afterDrag":{"project":"right","objects":"right","transcript":"bottom"},"orderAfterDrag":"objects,project","leftGone":true,"saved":true,…}` · roteiro em `tests/ui/layout-drag.ui.mjs:58-75` |
| C4 | Roteiro `layout-maximize`: duplo clique no cabeçalho do Transcript ocupa a largura da janela e esconde os outros; `Esc` restaura | OK | `npm run test:ui` → `ok layout-maximize {…"before":{"transcript":"264,668,902,210",…"width":902,"shown":".panel-transcript,.panel-project,.panel-objects,.center"},"max":{"transcript":"0,74,1440,804","workspace":"0,74,1440,804","width":1440,"shown":".panel-transcript"},"windowWidth":1440,"restored":{"maximized":"","transcript":"264,668,902,210",…"shown":".panel-transcript,.panel-project,.panel-objects,.center"}…}` · `tests/ui/layout-maximize.ui.mjs:46-54,99-106` |
| C5 | `npm run test:ui` passa com todos os roteiros; retorno traz a captura das áreas de destino durante um arrasto | OK | `ui-test: 23 script(s)` … `ui-test: all 23 passed`, `UI_EXIT=0` · `_docs/_plan/Retorno/Bloco_07/Fase_02-areas-de-destino.png` aberta e conferida: três faixas tracejadas (LEFT, RIGHT, BOTTOM) sobre a janela, a da direita mais clara; referenciada em `Retorno/…/Fase_02.md` |
| P1a | Arrastar o cabeçalho mostra três faixas, destacadas sob o ponteiro | OK | `src/renderer/src/ui/DropZones.tsx:72-81,121-131` · `styles.css:125-133` (`.drop-zone.on`) · execução: `"noZonesBefore":""` → `"dragZones":"left,right*,bottom"`, `"escZonesBefore":"left*,right,bottom"` |
| P1b | Soltar sobre uma faixa move o painel (`movePanel`) | OK | `DropZones.tsx:94-100` · `App.tsx:127-129` (`position === null` → `movePanel`, senão `reorderPanel`) · execução: `afterDrag.project = "right"`, `"zonesAfterDrop":""` |
| P1c | Soltar fora das faixas ou `Esc` cancela | OK | `DropZones.tsx:97` (sem região, nada) e `:101-109` (Esc na fase de captura) · execução: `"escZonesAfter":""`, `afterEsc` e `afterOutside` iguais ao estado anterior, `"orderAfterOutside":"objects,project"` |
| P1d | Arrasto de menos de 6 pontos não inicia o gesto | OK | `DropZones.tsx:12` (`DRAG_THRESHOLD = 6`) e `:74` (`Math.hypot(…) < DRAG_THRESHOLD`) · execução: `"shortZones":""`, `afterShort` = `start` |
| P2a | Ordem dentro da região: metade de cima (ou esquerda, embaixo) = antes; outra metade = depois | OK | `DropZones.tsx:45-54` (`region === 'bottom' ? x < meio : y < meio`) · execução, só na região direita: `"orderUpper":"project,objects"`, `"orderLower":"objects,project"` |
| P2b | `reorderPanel(layout, painel, região, posição)` no modelo | OK | `src/renderer/src/ui/layout.ts:56-73`; puro, sem DOM; renumera `order` de 0 em diante |
| P3a | Duplo clique no cabeçalho de um painel maximiza; outro duplo clique restaura | OK | `Panel.tsx:70` · `App.tsx:136,933` · `styles.css:121-122` · execução: `toggled` igual a `before` depois de dois duplos cliques |
| P3b | Duplo clique na barra de abas do centro maximiza o centro | OK | `App.tsx:857-858` · execução: `"center":{"maximized":"center maximized",…"shown":".center","box":"0,74,1440,804"}` (igual à área de trabalho) |
| P3c | Maximizado não é gravado | OK | `App.tsx:117` (`useState`, fora de `useLayout`) · execução: o roteiro só passa com `savedSame === true` e `savedHasMax === false` (`layout-maximize.ui.mjs:91,115-116`). Reabertura real do app: ver N3 |
| P4 | View → `Maximize Active Panel`, `CmdOrCtrl+Shift+M`, age no painel com foco ou no centro | OK | `src/shared/menu.ts:78-79` · `src/shared/contract.ts:37` · `App.tsx:138-143,722` · execução: `viewItems` contém `"Maximize Active PanelCtrl+Shift+M"`; com foco no campo do Transcript o atalho maximiza o Transcript e o foco fica (`layout-maximize.ui.mjs:71-78,110-113`); sem foco em painel maximiza o centro (`:80-83,114`) |
| R1 | Gesto com eventos de ponteiro comuns, não a API de arrastar e soltar | OK | `DropZones.tsx:110-114` (`pointermove`, `pointerup`, `pointercancel`, `keydown`) · `Panel.tsx:69` (`onPointerDown`); nenhum `draggable`/`onDragStart` nativo nos arquivos novos |
| R2 | Toda mudança de arranjo desfaz o maximizado | OK | `App.tsx:119-125` (`changeLayout` zera `maximized`), usado em `:126,128,697,721,930` |
| R3 | `Esc` ignorado com diálogo aberto | OK | `App.tsx:144-153,160` (`dialogOpen.current = !!prompt \|\| exportingImage \|\| startingSim`). Só leitura: nenhum roteiro aperta `Esc` com diálogo aberto e painel maximizado |
| R4 | `tests/shared/menu.test.ts` com `'maximize-panel'` | OK | `git diff tests/shared/menu.test.ts` (`+ 'maximize-panel': true`); passa em `npm test` |
| R5 | Escopo respeitado (`Não mexer`: `src/main/`, `features/`, sessão) | OK | `git status --short src/main docs` vazio · arquivos modificados depois do veredito da Fase 01: só `ui/DropZones.tsx`, `ui/layout.ts`, `ui/Panel.tsx`, `app/App.tsx`, `app/styles.css`, `shared/contract.ts`, `shared/menu.ts`, `tests/shared/menu.test.ts`, `tests/renderer/layout.test.ts`, `tests/ui/layout-drag.ui.mjs`, `tests/ui/layout-maximize.ui.mjs` e `Retorno/` (os de `features/` em `git status` têm data anterior: são da Fase 01) |
| R6 | Documentação de código nos públicos novos | OK | `DropZones.tsx:1-6` (cabeçalho), `:11,14,20-24,56-61,120` (`DRAG_THRESHOLD`, `PanelDrag`, `PanelDropHandler`, `usePanelDrag`, `DropZones`) e `:31,40-44` (internas) · `layout.ts:56-60` · `Panel.tsx:1-6,27-30` · `App.tsx:85,116,118,137` · cabeçalhos dos roteiros (`layout-drag.ui.mjs:1-9`, `layout-maximize.ui.mjs:1-9`) · `grep TODO\|FIXME\|XXX` em `ui/`, `app/` e nos dois roteiros → vazio |
| N1 | Item novo no menu nativo do macOS e atalho `Cmd+Shift+M` | NÃO VERIFICÁVEL | ambiente é WSL/Linux; `src/main/app/menu.ts` não foi executado em macOS. O retorno declara |
| N2 | Gesto e duplo clique com mouse físico | NÃO VERIFICÁVEL | os roteiros disparam `PointerEvent` e `dblclick` sintéticos pela página (`layout-drag.ui.mjs:22-23`, `layout-maximize.ui.mjs:21`); o `pointerdown` real no cabeçalho (perda de foco do campo, seleção de texto, `click` engolido de `DropZones.tsx:89-92`) não foi exercitado |
| N3 | Reabrir o app volta ao arranjo normal | NÃO VERIFICÁVEL | nenhum roteiro fecha e reabre o app; provado só que nada do maximizado vai para o `localStorage` (P3c) |
| X1 | Extras do roteiro `layout-drag`: `Esc`, soltar fora, ordem pelas metades | NÃO PEDIDO | `tests/ui/layout-drag.ui.mjs:77-102`; cobertura a mais, declarada no retorno, sem risco |
| X2 | Roteiros apagam o arranjo salvo do app de desenvolvimento | NÃO PEDIDO | `tests/ui/layout-drag.ui.mjs:105` (`localStorage.removeItem`) e `Reset Layout` no início dos dois roteiros; mesmo comportamento já apontado na Fase 01 (X4), não repetido no retorno desta fase |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Divergência declarada no retorno: maximizado ocupa a área de trabalho e deixa a barra de status visível (`Fase_02-maximizado.png`; `workspace` = `0,74,1440,804` numa janela de 900 de altura). O pedido diz "toda a janela abaixo da barra de ferramentas". Decisão do planejador.
- Lacuna de cobertura: a ordem pelas metades na região de baixo (esquerda/direita, `DropZones.tsx:50`) só foi conferida por leitura; o roteiro só testa a região direita.
- Observação: a ordem só é calculada quando o ponteiro está, ao mesmo tempo, dentro da faixa e sobre o painel (`DropZones.tsx:95-99`). As faixas têm tamanho fixo (`--drop-band: max(22%, 160px)`, 30% da altura embaixo); numa região redimensionada para mais largo que a faixa, soltar sobre a parte do painel que fica fora da faixa cancela em vez de reordenar.
- Observação: `Esc` restaura o maximizado também quando serviu para fechar a busca da onda, cancelar a edição de um cursor ou fechar um menu da barra (`App.tsx:149` só olha `defaultPrevented` e diálogos). Declarado no retorno, exceto o caso do menu.
- Observação: no painel Project o cabeçalho é ocupado pelas abas; o duplo clique para maximizar também troca de aba. Declarado no retorno.
- Observação: a captura das áreas de destino mostra os rótulos das faixas pouco legíveis sobre o texto do editor ("LEFT" quase some). Declarado no retorno.
- Observação: o manual de uso ainda não cobre o gesto, o maximizar e o atalho (etapa `documentador-manual`, fim do bloco).

## Não verificado

- Menu nativo do macOS (N1): sem macOS aqui.
- Mouse físico (N2): os roteiros usam eventos sintéticos, como a premissa da fase previa.
- Fechar e reabrir o app (N3): nenhum roteiro faz.
- `Esc` com diálogo aberto e painel maximizado (R3): conferido só por leitura.
- `npm run dev` e `npm run build` isolados não foram rodados; o build do `electron-vite` rodou dentro do `npm run test:ui` e terminou sem erro. Nenhum processo `xvfb`/`electron` ficou aberto depois da bateria (`ps` vazio).
