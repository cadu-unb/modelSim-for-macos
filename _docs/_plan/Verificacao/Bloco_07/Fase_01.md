# Verificação · Bloco 07 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 22 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 4

Verificado em 2026-12-24, no WSL (Node do nvm, GHDL 5.0.1, xvfb), em contexto isolado de quem implementou. Comandos rodados por mim: `npm run typecheck`, `npm test`, `npm run test:ui` (bateria inteira).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| C1 | `npm run typecheck` sai com 0 e `npm test` passa | OK | `npm run typecheck` → `TYPECHECK_EXIT=0`, sem mensagens · `npm test` → `Test Files 31 passed (31)`, `Tests 249 passed (249)`, saída 0 |
| C2 | `tests/renderer/layout.test.ts` cobre `movePanel`, `togglePanel`, `resizeRegion` (mín./máx.) e texto inválido | OK | `tests/renderer/layout.test.ts:33-47` (região muda, painel vai para o fim, inclusive na mesma região) · `:57-64` (alterna) · `:72-80` (10 → 140; 5000 em janela de 1000 → 700) · `:105-124` (11 textos inválidos → padrão, por `loadLayout` e `parseLayout`); arquivo incluído nos 31 que passaram |
| C3 | `Waveform.tsx` não desenha `ObjectsPanel`; `App.tsx` desenha os painéis a partir do arranjo | OK | `grep ObjectsPanel Waveform.tsx` → só `Waveform.tsx:19` (`import { SIGNALS_DRAG_TYPE }`), nenhum `<ObjectsPanel` · `App.tsx:759` (`<ObjectsPanel …>`), `App.tsx:772` (`panelsIn(layout, region)`), `App.tsx:882-883` (`PANELS.filter(visible).map(createPortal…)`) |
| C4 | Roteiro `layout-move`: mover `transcript` para a direita pelo menu do cabeçalho; `help` digitado depois aparece | OK | `npm run test:ui` → `ok layout-move {… "regionBefore":"bottom","regionAfter":"right","bottomGone":true,"order":["panel-objects","panel-transcript"],"menu":["Move to Left","Move to Right","Move to Bottom","Hide"],…,"helpShown":true,"helpLines":34,…}`; o roteiro usa `.panel-transcript .panel-menu-btn` e `Move to Right` (`tests/ui/layout-move.ui.mjs:62-66`) |
| C5 | Roteiro `layout-persist`: esconder `objects` pelo View; `localStorage` guarda oculto; `Reset Layout` traz de volta | OK | `npm run test:ui` → `ok layout-persist {"viewItems":["Project","Objects","Transcript","Reset Layout"],…"hidden":{"places":{…"objects":null…},"checked":["Project","Transcript"],"button":false,"rightRegion":false,"stored":{"region":"right","visible":false,"order":0}},"after":{…"objects":"right"…,"stored":{"region":"right","visible":true,"order":0}}}` |
| C6 | `npm run test:ui` passa com todos os roteiros; capturas de `layout-move` e do arranjo padrão no retorno | OK | `ui-test: 21 script(s)` … `ui-test: all 21 passed`, saída 0 · `_docs/_plan/Retorno/Bloco_07/Fase_01-layout-move.png` (Transcript à direita, abaixo do Objects) e `Fase_01-arranjo-padrao.png` (project à esquerda, objects à direita, transcript embaixo), abertas e conferidas; referenciadas em `Retorno/…/Fase_01.md` |
| P1 | Modelo em `ui/layout.ts`: regiões, painéis, tamanhos, funções, padrão, chave `vhdlsim.layout.v1`, inválido → padrão | OK | `src/renderer/src/ui/layout.ts:9,13,17-28` (tipos) · `:38-47` (padrão) · `:50,57,66,72` (funções) · `:31,33,35` (chave, 140, 0.7) · `:84-105` (`parseLayout`); sem import de React nem DOM |
| P2 | `ObjectsPanel` é painel do app, recebe dados da simulação e a ação de acrescentar; botão `Objects` da onda mostra/esconde | OK | `App.tsx:759` (`data`, `instance`, `ports`, `waveView`, `onAdd`) · `Waveform.tsx:510` (`onClick={onToggleObjects}`, classe `on` por `objectsShown`) · `App.tsx:858` · `layout-persist`: `"button":true → false → true` |
| P3a | Região sem painel visível não ocupa espaço | OK | `RegionView.tsx:64` (`return null`) e `App.tsx:773` · execução: `"bottomGone":true` (layout-move), `"rightRegion":false` (layout-persist) |
| P3b | Dois painéis na mesma região lateral: um acima do outro, com divisória arrastável | OK | `styles.css` `.region-left, .region-right { flex-direction: column }` · `layout-move`: `"splits":1`, `"slotsBefore":[400,400],"slotsAfter":[320,480]` (arrasto de 80 px) |
| P3c | Na região de baixo, painéis lado a lado | OK | `styles.css` `.region { display: flex }` (linha, sem `column` para `region-bottom`) e `.region-bottom > .panel-split { width: 4px }`; `RegionView.tsx:41,48-49` usa largura/`clientX`. Só leitura de código: nenhum roteiro põe dois painéis embaixo |
| P3d | Divisórias entre regiões continuam arrastáveis | OK | `useSplitters.ts` (via `resizeRegion`) · `layout-move`: `"leftBefore":260,"leftAfter":340,"leftSaved":340`. Só a esquerda foi arrastada em execução; direita (`App.tsx:878`) e de baixo conferidas por leitura (sinal `-1`) |
| P4 | `ui/Panel.tsx`: título + menu `Move to Left/Right/Bottom`, `Hide` | OK | `src/renderer/src/ui/Panel.tsx:10-14,62,70-78` · execução: `"menu":["Move to Left","Move to Right","Move to Bottom","Hide"]` |
| P5 | Menu View com `Project`, `Objects`, `Transcript` (com marca) e `Reset Layout`; valores em `MenuAction` | OK | `src/shared/menu.ts:74-77` · `src/shared/contract.ts:33-36` · `App.tsx:657,679-682` · `MenuBar.tsx` (classe `checked`, `aria-checked`) · execução: `"checked":["Project","Objects","Transcript"]` → `["Project","Transcript"]` |
| P6 | Foco do campo do Transcript, arquivo selecionado e onda não se perdem ao mover | OK | `layout-move`: `"focusBefore":true,"sameInput":true,"textKept":"hel","focusKept":true,"fileBefore":"counter_tb.vhd","fileAfter":"counter_tb.vhd"`, `wavesAfter` = `wavesBefore` (6 sinais) · mecanismo: portal em elemento próprio (`App.tsx:883-896`, `RegionView.tsx:23-34`) e `useLayout.ts:18-22` |
| R1 | `smoke.ts` não alterado; `.bottom form input` continua valendo | OK | `git diff --stat src/main` vazio · `src/main/app/smoke.ts:34` · `App.tsx:767` (`className: 'bottom'`) · o roteiro acha o campo por `.bottom form input` com o painel na direita (`layout-move.ui.mjs:14`) |
| R2 | Escopo respeitado (`Não mexer`: `src/main/ghdl/`, sessão, simulação) | OK | `git status --short`: só `src/renderer/src/{app,ui,features/transcript,features/waveform}`, `src/shared/{contract,menu}.ts`, `tests/`, `_docs/_plan/Retorno/Bloco_07/`; nada em `src/main/` |
| R3 | Regra de camadas: `features/` não importa de `app/`; comuns em `ui/` | OK | `grep "from '.*app/" src/renderer/src/features src/renderer/src/ui` → vazio · `tests/architecture.test.ts` dentro dos 31 arquivos que passaram |
| R4 | Roteiros antigos ajustados (`.left …` → `.panel-project …`, `.objects-title` → `.objects-bar`) e passando | OK | `git diff tests/ui` (4 arquivos, só seletores e um comentário) · `ok compile-modes`, `ok objects-panel`, `ok side-tabs`, `ok start-simulation` |
| R5 | `tests/shared/menu.test.ts` com as quatro ações novas | OK | `git diff tests/shared/menu.test.ts` (4 chaves novas em `ACTIONS`); passa em `npm test` |
| R6 | Documentação de código nos públicos novos | OK | cabeçalho de módulo + JSDoc: `layout.ts:1-6,37,49,56,62-65,71,80-83,107,112` · `Panel.tsx:1-5,29` · `useLayout.ts:1-4,8` · `RegionView.tsx:1-5,22,36` · `useSplitters.ts` (cabeçalho e JSDoc de `useSplitters`). Sem TODO/FIXME (`grep` vazio) |
| R7 | Nenhum processo deixado aberto pela bateria | OK | `ps … grep -i "xvfb\|electron"` depois da rodada → vazio |
| N1 | Menu nativo do macOS: itens novos chegam e funcionam (sem marca) | NÃO VERIFICÁVEL | ambiente é WSL/Linux com menu próprio; `src/main/app/menu.ts` não foi executado em macOS |
| N2 | Clique físico no botão de menu não tira o foco (`preventDefault` no `mousedown`, `Panel.tsx:57,63,69`) | NÃO VERIFICÁVEL | os roteiros chamam `.click()` pela página, sem `mousedown` real; o que foi provado é a devolução do foco depois do movimento |
| N3 | Persistência entre um fechar e um abrir de verdade do app | NÃO VERIFICÁVEL | conferidos só a gravação em `localStorage` (roteiros) e a leitura por `loadLayout` (`useLayout.ts:10`, teste unitário); nenhum roteiro reabre o app |
| X1 | `Add to Wave` e duplo clique no Objects passam a trocar para a aba Wave | NÃO PEDIDO | `App.tsx:222-224,759` (`onAdd={addInstanceSignals}`, que chama `editor.setActive(WAVE_TAB)`); antes era `items.addSignals` dentro da onda. Declarado no retorno |
| X2 | Texto "No simulation loaded — run first." no painel Objects sem simulação | NÃO PEDIDO | `App.tsx:761`. Declarado no retorno; consequência razoável de o painel existir sem onda |
| X3 | Reorganização visual além do pedido: filtro e `Add to Wave` na mesma barra; abas `Project/Library/sim` no lugar do título; recuo de 26 px em **todos** os itens de menu | NÃO PEDIDO | `ObjectsPanel.tsx` (`.objects-bar`) · `App.tsx` (`title` do painel `project`) · `styles.css` `.menu-item { padding: 4px 12px 4px 26px }`. Os dois primeiros declarados; o recuo dos menus não |
| X4 | Rodar `npm run test:ui` apaga o arranjo salvo do app de desenvolvimento | NÃO PEDIDO | `tests/ui/layout-move.ui.mjs:98` (`localStorage.removeItem`) e `Reset Layout` no início dos dois roteiros; mesmo `userData` do app de dev. Declarado nas pendências do retorno |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Lacuna de cobertura (não é critério): dois painéis na região de baixo (lado a lado) e o arrasto das divisórias da direita e de baixo não têm roteiro; conferidos só por leitura.
- Observação: painel oculto é desmontado (`App.tsx:882`), então esconder o Transcript perde o histórico de comandos e o texto digitado; e com o Transcript oculto no arranjo salvo, `.bottom form input` não existe e o smoke com `VHDLSIM_SMOKE_CMDS` quebraria (`smoke.ts:34-37`, sem checagem de nulo). O pedido só exige preservar estado ao **mover**.
- Observação: `parseLayout` aceita tamanho salvo acima de 70% da janela atual (`layout.ts:96-100` só valida o mínimo); o teto só é aplicado ao arrastar. Janela reaberta menor pode deixar a região maior que o limite.
- Observação: a interface `Layout` (`layout.ts:24`) não tem JSDoc próprio (os campos têm); não é função, classe nem componente, então não conta como falha pela regra da `documentador-codigo`.
- Observação: `docs/arquitetura.md` e o cabeçalho de `features/project/ProjectPanel.tsx` ("Left panel") ficaram desatualizados; o retorno declara.

## Não verificado

- Menu nativo do macOS (N1): sem macOS aqui.
- Foco com mouse físico (N2): os roteiros não geram `mousedown` real no botão do cabeçalho.
- Fechar e reabrir o app (N3): nenhum roteiro faz; só a gravação e a leitura foram provadas separadamente.
- `npm run dev` e `npm run build` isolados não foram rodados; o build do `electron-vite` rodou como parte do `npm run test:ui` e terminou sem erro.
