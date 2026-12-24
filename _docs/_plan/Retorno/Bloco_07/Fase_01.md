# Retorno · Bloco 07 · Fase 01

Status: implementada

## O que foi feito

- `src/renderer/src/ui/layout.ts` (novo): modelo puro do arranjo. Regiões `left`, `right`, `bottom`; painéis `project`, `objects`, `transcript`; `movePanel`, `togglePanel`, `resizeRegion`, `resetLayout`, `panelsIn`, `parseLayout`, `loadLayout`, `saveLayout` (chave `vhdlsim.layout.v1`). Texto ausente ou inválido cai no padrão.
- `src/renderer/src/ui/Panel.tsx` (novo): cabeçalho padronizado (título + botão de menu com `Move to Left`, `Move to Right`, `Move to Bottom`, `Hide`; a região atual aparece marcada). O menu não toma o foco do teclado.
- `src/renderer/src/app/useLayout.ts` (novo): arranjo como estado do React, gravado a cada mudança; devolve o foco ao campo que o tinha quando o painel muda de lugar.
- `src/renderer/src/app/RegionView.tsx` (novo): desenha uma região com os painéis visíveis e a divisória arrastável entre vizinhos (empilhados nas laterais, lado a lado embaixo). Região vazia não é desenhada.
- `src/renderer/src/app/useSplitters.ts`: as divisórias entre região e centro passam a alterar `sizes` do arranjo (via `resizeRegion`), em vez de estado próprio.
- `src/renderer/src/app/App.tsx`: a casca é montada a partir do arranjo (`workspace` → região esquerda, `middle` com centro + região de baixo, região direita). Cada painel é desenhado por portal num elemento próprio, que a região hospeda: mover não remonta o painel (o Transcript mantém texto digitado e histórico). `ObjectsPanel` agora é desenhado aqui; o store `waveView` é criado aqui e compartilhado com a onda. Novas ações de menu e marca dos itens do View.
- `src/renderer/src/features/waveform/Waveform.tsx`: não desenha mais `ObjectsPanel`; recebe `waveView`, `objectsShown` e `onToggleObjects` (o botão `Objects` mostra/esconde o painel do app). Saíram as props `instance` e `ports`.
- `src/renderer/src/features/waveform/ObjectsPanel.tsx`: sem título próprio (o cabeçalho é do `Panel`); filtro e `Add to Wave` na mesma barra (`.objects-bar`); ocupa o painel inteiro em vez de 270 px fixos.
- `src/renderer/src/features/transcript/Transcript.tsx`: sem o título próprio (agora do `Panel`).
- `src/renderer/src/app/MenuBar.tsx`, `TitleBar.tsx`: prop `isChecked` / `isMenuItemChecked`; item marcado ganha a classe `checked` e `aria-checked`.
- `src/shared/contract.ts`: `MenuAction` ganha `toggle-project`, `toggle-objects`, `toggle-transcript`, `reset-layout`.
- `src/shared/menu.ts`: menu View ganha `Project`, `Objects`, `Transcript`, `Reset Layout` (antes dos itens de tela).
- `src/renderer/src/app/styles.css`: grade da janela em uma coluna; classes `workspace`, `middle`, `region`, `region-<nome>`, `panel-slot`, `panel-host`, `panel`, `panel-head`, `panel-body`, `panel-split`, `objects-bar`, `menu-item.checked`. Saíram `.left`, `.bottom` (regra de grade) e `.objects-title`.
- `tests/renderer/layout.test.ts` (novo), `tests/shared/menu.test.ts` (lista de ações).
- `tests/ui/layout-move.ui.mjs`, `tests/ui/layout-persist.ui.mjs` (novos).
- `tests/ui/compile-modes.ui.mjs`, `objects-panel.ui.mjs`, `side-tabs.ui.mjs`, `start-simulation.ui.mjs`: seletor `.left …` trocado por `.panel-project …` e `.objects-title button` por `.objects-bar button`.
- `src/main/app/smoke.ts`: **não alterado**. O painel do Transcript mantém a classe `bottom` em qualquer região, então `.bottom form input` continua valendo.

Decisões tomadas dentro do pedido:

- `resizeRegion` recebe um quarto argumento, `windowSize` (largura da janela para `left`/`right`, altura para `bottom`): o máximo de 70% precisa dele e o módulo é código puro.
- As abas `Project / Library / sim` ficam no lugar do título do painel `project` (o cabeçalho do painel não repete "Project").
- Painel oculto é desmontado (como o Objects já era ao ser escondido): filtro do Objects e histórico de comandos do Transcript se perdem ao **esconder**; ao **mover**, não.
- Sem simulação carregada, o painel Objects mostra "No simulation loaded — run first."
- `Add to Wave` e duplo clique no Objects passam a também mostrar a aba Wave (mesma ação do duplo clique na aba sim), já que o painel agora fica visível com um editor aberto.

## Documentação de código (se `etapas.documentar_codigo`)

- Documentados: `ui/layout.ts`, `ui/Panel.tsx`, `app/useLayout.ts`, `app/RegionView.tsx`, `app/useSplitters.ts` (cabeçalho de módulo e JSDoc em tudo que é exportado); em `App.tsx`, `Waveform.tsx`, `ObjectsPanel.tsx`, `MenuBar.tsx`, `TitleBar.tsx` e `menu.ts`, o cabeçalho e os comentários do que mudou; os dois roteiros novos têm cabeçalho. · exceções: nenhuma.
- Fora do escopo e por isso não atualizados: o cabeçalho de `features/project/ProjectPanel.tsx` ainda diz "Left panel" (arquivo não precisou ser alterado) e `docs/arquitetura.md` não cita o arranjo.

## Estruturas de dados (se criou ou alterou alguma)

- Estrutura: `Layout` (`src/renderer/src/ui/layout.ts`), gravada como JSON em `localStorage['vhdlsim.layout.v1']`
  - Chaves: `panels.<painel>.region`, `panels.<painel>.visible` (boolean), `panels.<painel>.order` (número; só a ordem relativa dentro da região importa, menor primeiro), `sizes.<região>` (px CSS: largura de `left`/`right`, altura de `bottom`).
  - Valores controlados: painéis `PANELS = project | objects | transcript`; regiões `REGIONS = left | right | bottom`; tamanho mínimo `MIN_REGION_SIZE = 140`, máximo `MAX_REGION_FRACTION = 0.7` da janela.
  - Origem única de: onde cada painel está, se aparece e o tamanho de cada região. `App.tsx` deriva tudo daí (`panelsIn`); o botão `Objects` da onda e a marca do menu View leem `panels.<painel>.visible`.
  - Exemplo (padrão): `{"panels":{"project":{"region":"left","visible":true,"order":0},"objects":{"region":"right","visible":true,"order":0},"transcript":{"region":"bottom","visible":true,"order":0}},"sizes":{"left":260,"right":270,"bottom":210}}`
- `MenuAction` (`src/shared/contract.ts`): quatro valores novos (acima). A relação painel → ação fica só em `PANEL_ACTION` (`App.tsx`).
- Não gravado (estado de tela): a proporção entre dois painéis da mesma região (`weights` em `RegionView`); volta a meio a meio ao reabrir o app.

## Bateria de testes (um item por linha do checklist)

Rodado no WSL (Node 26 do nvm, GHDL 5.0.1, tela virtual xvfb).

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa | passou | `npm run typecheck` → saída 0, sem mensagens · `npm test` → `Test Files 31 passed (31)`, `Tests 249 passed (249)` |
| 2 | `tests/renderer/layout.test.ts` cobre movePanel, togglePanel, resizeRegion e texto inválido | passou | incluído no `npm test` acima. Casos: `movePanel` "changes the region and puts the panel after the ones already there" e "keeps putting the moved panel last"; `togglePanel` "hides a shown panel and shows it again"; `resizeRegion` "respects the minimum" (10 → 140) e "respects the maximum of 70% of the window" (5000 em janela de 1000 → 700); "gives the default arrangement for invalid text" (11 textos: não-JSON, vazio, `null`, número, `{}`, sem `sizes`, região desconhecida, `visible` não booleano, painel faltando, tamanho não numérico, tamanho abaixo do mínimo) |
| 3 | `Waveform.tsx` não desenha `ObjectsPanel`; `App.tsx` desenha os painéis a partir do arranjo | passou | `grep -n "ObjectsPanel" Waveform.tsx` → só `import { SIGNALS_DRAG_TYPE } from './ObjectsPanel'` (tipo do arrasto), nenhum `<ObjectsPanel`. `App.tsx`: `<ObjectsPanel …>` na linha 759, dentro de `panelViews`; regiões vêm de `panelsIn(layout, region)` e os painéis de `PANELS.filter(visible).map(createPortal …)` |
| 4 | Roteiro `layout-move` | passou | `node scripts/ui-test.mjs layout-move` → `ok layout-move {"leftBefore":260,"leftAfter":340,"leftSaved":340,"slotsBefore":[400,400],"slotsAfter":[320,480],"regionBefore":"bottom","regionAfter":"right","bottomGone":true,"order":["panel-objects","panel-transcript"],"splits":1,"menu":["Move to Left","Move to Right","Move to Bottom","Hide"],"focusBefore":true,"sameInput":true,"textKept":"hel","focusKept":true,"fileBefore":"counter_tb.vhd","fileAfter":"counter_tb.vhd","saved":true,"helpShown":true,"helpLines":34,"wavesBefore":[6 sinais],"wavesAfter":[os mesmos 6]}` |
| 5 | Roteiro `layout-persist` | passou | `npm run test:ui` → `ok layout-persist {"viewItems":["Project","Objects","Transcript","Reset Layout"],"before":{"places":{"project":"left","objects":"right","transcript":"bottom"},"checked":["Project","Objects","Transcript"],"button":true},"hidden":{"places":{…,"objects":null,…},"checked":["Project","Transcript"],"button":false,"rightRegion":false,"stored":{"region":"right","visible":false,"order":0}},"after":{"places":{…,"objects":"right",…},"checked":["Project","Objects","Transcript"],"button":true,"stored":{"region":"right","visible":true,"order":0}}}` |
| 6 | `npm run test:ui` passa com todos os roteiros; capturas no retorno | passou | `npm run test:ui` → `ui-test: all 21 passed` (os 19 anteriores + 2 novos). Depois dessa rodada só mudaram `layout-move.ui.mjs` (acrescentei o arrasto das divisórias) e um comentário de `side-tabs.ui.mjs`; os dois foram rodados de novo: `node scripts/ui-test.mjs layout-move side-tabs` → `ui-test: all 2 passed`. Capturas abaixo |

Item 6 do pedido (foco, seleção de arquivo e onda ao mover): coberto pelo `layout-move` (`sameInput`, `textKept`, `focusKept`, `fileAfter`, `wavesAfter`).

Fumaça: o build (`electron-vite build`, parte do `npm run test:ui`) terminou sem erro; nenhum processo de Electron ou Xvfb ficou aberto (`pgrep` vazio).

Capturas (cópias de `out/ui-shots/`, que é ignorado pelo git):

- Transcript movido para a direita (`layout-move`): ![layout-move](Fase_01-layout-move.png)
- Arranjo padrão, depois de `Reset Layout` (`layout-persist`): ![arranjo padrão](Fase_01-arranjo-padrao.png)

Não testado:

- **macOS / menu nativo:** não há como rodar aqui. Os itens novos do View chegam ao menu nativo (ele é montado de `MENU`) e o clique funciona pelo mesmo caminho das outras ações, mas isso não foi executado.
- **Foco com mouse de verdade:** os roteiros disparam eventos pela página, sem mouse físico. O que foi provado é que o campo recupera o foco depois de o painel mudar de região; que o clique real no botão de menu não tira o foco depende do `preventDefault` no `mousedown` do `Panel`, não exercitado por um clique físico.
- **Persistência entre duas aberturas do app:** conferido o que fica em `localStorage` e a leitura por `loadLayout` (teste unitário), não um fechar-e-abrir de verdade.

## Pendências / dúvidas

- **Menu nativo do macOS sem a marca de "visível".** `src/main/app/menu.ts` está fora do "Pode mexer" e o processo principal não conhece o arranjo (fica no `localStorage` do renderer). No macOS os itens `Project`, `Objects`, `Transcript` funcionam, mas sem a marca. Resolver pede um canal para o renderer avisar o estado ao main.
- **`npm run test:ui` usa o mesmo `userData` do app de desenvolvimento** (`scripts/ui-test.mjs`, fora do escopo). Consequências: um arranjo salvo pelo usuário no app de dev afetaria os roteiros antigos (os dois novos começam com `Reset Layout`), e `layout-move` apaga a chave `vhdlsim.layout.v1` ao terminar, para os roteiros seguintes começarem no padrão. Ou seja, rodar a bateria reinicia o arranjo salvo do app de dev. Isolar o `userData` por rodada resolveria (vale também para as larguras de coluna da onda, que já ficam em `localStorage`).
- **Proporção entre painéis da mesma região não é gravada** (o modelo pedido só tem os três tamanhos de região). Se for desejado, é um campo novo no `Layout`.
- **Manual do usuário:** a fase muda o que o usuário vê (`src/renderer/src`, menu View): painéis móveis, menu do cabeçalho, itens novos do View, Objects fora da janela de ondas. Fica para a `documentador-manual`.
- **Arquivos novos em `_docs/_plan/Retorno/Bloco_07/`:** além deste relatório, as duas capturas `.png`, porque o item 6 pede as capturas no retorno e `out/ui-shots/` não é versionado.
- `docs/arquitetura.md` e o cabeçalho de `ProjectPanel.tsx` ("Left panel") não refletem o arranjo novo; não alterados por estarem fora do necessário/escopo.
