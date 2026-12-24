# Retorno · Bloco 07 · Fase 02

Status: implementada

## O que foi feito
- `src/renderer/src/ui/layout.ts`: função nova `reorderPanel(layout, painel, região, posição)`. Põe o painel na região, na posição pedida entre os painéis **mostrados** dela (0 = primeiro; além do fim = último; negativo = primeiro), mantém a ordem dos demais e renumera `order` da região de 0 em diante. Painel escondido da região fica no lugar que tinha.
- `src/renderer/src/ui/DropZones.tsx` (novo): o gesto (`usePanelDrag`) e as três faixas de destino (`DropZones`). Eventos `pointerdown`/`pointermove`/`pointerup`/`pointercancel` comuns; limiar `DRAG_THRESHOLD = 6`; `Esc` cancela (fase de captura, não chega aos outros tratadores); soltar fora das faixas cancela. Ao soltar numa faixa, informa `(painel, região, posição)`: posição é calculada pela metade do painel da região que está sob o ponteiro (cima/baixo nas laterais, esquerda/direita embaixo) ou `null` quando não há painel sob o ponteiro.
- `src/renderer/src/ui/Panel.tsx`: props novas `onDragStart` (botão principal pressionado no cabeçalho, fora do botão `⋯`) e `onMaximize` (duplo clique no cabeçalho).
- `src/renderer/src/app/App.tsx`: liga o gesto ao arranjo (`position === null` → `movePanel`, senão `reorderPanel`); estado `maximized` (`PanelId | 'center' | null`, só em memória); duplo clique no cabeçalho do painel e na barra de abas do centro; `Esc` restaura (ignorado com diálogo aberto); ação de menu `maximize-panel`; toda mudança de arranjo desfaz o maximizado.
- `src/renderer/src/app/styles.css`: `.workspace` vira referência de posição; regras de `.maximized` (os demais ficam com `visibility: hidden`, não são desmontados, para manter estado) e das faixas `.drop-zones` / `.drop-zone` (`.on` = destacada); `user-select: none` no cabeçalho.
- `src/shared/contract.ts`: `MenuAction` ganha `'maximize-panel'`.
- `src/shared/menu.ts`: item `Maximize Active Panel` (`CmdOrCtrl+Shift+M`) no menu View, depois de `Reset Layout`.
- `tests/shared/menu.test.ts`: `'maximize-panel'` na lista de ações.
- `tests/renderer/layout.test.ts`: bloco `reorderPanel` (5 testes).
- `tests/ui/layout-drag.ui.mjs` e `tests/ui/layout-maximize.ui.mjs` (novos).
- Capturas: `_docs/_plan/Retorno/Bloco_07/Fase_02-areas-de-destino.png` (meio de um arrasto do Transcript, faixa da direita destacada) e `Fase_02-maximizado.png` (Transcript maximizado).

## Documentação de código (se `etapas.documentar_codigo`)
- `ui/DropZones.tsx` (cabeçalho, `DRAG_THRESHOLD`, `PanelDrag`, `PanelDropHandler`, `usePanelDrag`, `DropZones`, funções internas), `ui/layout.ts` (`reorderPanel`), `ui/Panel.tsx` (cabeçalho e props novas), `app/App.tsx` (tipo `Maximized`, estado e funções novas), `styles.css` (comentários das regras novas), cabeçalho dos dois roteiros · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `Layout` (`ui/layout.ts`) · Chaves: inalteradas (`panels.<id>.{region, visible, order}`, `sizes.<região>`) · Valores controlados: `REGIONS`, `PANELS` · Origem única de: lugar e ordem dos painéis. `reorderPanel` só reescreve `region` e `order`; formato gravado (`vhdlsim.layout.v1`) não mudou.
- Estrutura: estado `maximized` (`App.tsx`) · Valores controlados: `PanelId | 'center' | null` · Não é gravado (nem em `localStorage` nem na sessão).
- Estrutura: `PanelDrag` (`ui/DropZones.tsx`) · Chaves: `panel` (`PanelId`), `over` (`Region | null`) · estado de tela do arrasto em curso.
- `MenuAction`: valor novo `'maximize-panel'` (origem única: `src/shared/contract.ts`).
- Tamanho das faixas: só na folha de estilos (`--drop-band: max(22%, 160px)`, faixa de baixo com 30% da altura); o código mede as faixas desenhadas.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa | passou | `npm run typecheck` → saída 0, sem mensagens · `npm test` → `Test Files 31 passed (31)`, `Tests 254 passed (254)` |
| 2 | `layout.test.ts` cobre `reorderPanel` | passou | `npm test` → incluído nos 254; casos: posição 0/1/2 com os demais em ordem, vindo de outra região, além do fim e negativa, painel escondido, imutabilidade |
| 3 | Roteiro `layout-drag` | passou | `npm run test:ui` → `ok   layout-drag  {"start":{"project":"left",…},"shortZones":"","afterShort":{"project":"left",…},"dragZones":"left,right*,bottom","afterDrag":{"project":"right","objects":"right","transcript":"bottom"},"orderAfterDrag":"objects,project","leftGone":true,…}` (arrasto de 3 pontos: nenhuma faixa, nada muda; também cobre Esc, soltar fora e ordem pelas metades) |
| 4 | Roteiro `layout-maximize` | passou | `npm run test:ui` → `ok   layout-maximize  {… "before":{"width":902,…},"max":{"transcript":"0,74,1440,804","workspace":"0,74,1440,804","width":1440,"shown":".panel-transcript"},"windowWidth":1440,"restored":{"transcript":"264,668,902,210","shown":".panel-transcript,.panel-project,.panel-objects,.center"},…,"savedSame":true,"savedHasMax":false}` (também cobre duplo clique para restaurar, barra de abas do centro e `Ctrl+Shift+M`) |
| 5 | `npm run test:ui` passa com todos; captura das áreas de destino | passou | `npm run test:ui` → `ui-test: all 23 passed` (saída 0) · captura: `_docs/_plan/Retorno/Bloco_07/Fase_02-areas-de-destino.png` |

Fumaça: o build do `test:ui` (`electron-vite build`) terminou sem erro e o app subiu nos 23 roteiros. Na 1ª rodada o `layout-drag` falhou por erro do próprio roteiro (soltava sobre a metade de cima de Objects e esperava o painel depois dele); corrigido o ponto de soltura, passou na 2ª.

## Pendências / dúvidas
- Maximizado ocupa a área de trabalho (abaixo da barra de ferramentas, **acima da barra de status**); a barra de status continua visível. A fase diz "toda a janela abaixo da barra de ferramentas"; se a barra de status também deve sumir, é ajuste do planejador.
- `Esc` restaura o maximizado mesmo quando a tecla também serviu a outra coisa que não chama `preventDefault` (fechar a busca da onda, cancelar a edição de um cursor). Só diálogos modais (`PromptDialog`, Start Simulation, Export Image) são ignorados. Tratar caso a caso exigiria mexer em `features/`, fora do escopo.
- `Maximize Active Panel` escolhido com o mouse no menu da janela (fora do macOS): vale o elemento que tem o foco no momento do clique; sem foco em painel, maximiza o centro. No macOS o item vai pelo menu nativo (`src/main/app/menu.ts`, montado a partir de `MENU`, não alterado); não testado aqui (ambiente Linux).
- No painel Project o cabeçalho é todo ocupado pelas abas (Project/Library/sim): o arrasto e o duplo clique partem delas; o duplo clique também troca de aba (os dois cliques chegam ao botão).
- Soltar numa faixa cuja região já está cheia de painéis sempre cai sobre a metade de algum painel (`reorderPanel`); `movePanel` só é usado quando não há painel sob o ponteiro (região vazia ou parte da faixa fora da região).
- Os rótulos das faixas (Left/Right/Bottom) ficam pouco legíveis sobre texto do editor (ver captura); ajuste visual, se desejado.
- Manual de uso: gesto de arrastar, maximizar e o atalho novo mexem em `src/renderer/src` (coberto pela `documentador-manual`).
