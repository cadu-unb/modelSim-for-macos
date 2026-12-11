# Verificação · Bloco 02 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 21 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

Comandos rodados dentro do Ubuntu (embrulho `wsl.exe` do perfil). Fumaça: `npm run build` (saída 0) e `VHDLSIM_PERF=1 … npx electron . --no-sandbox` sobre uma cópia de `examples/counter` em pasta temporária, com eventos disparados por `VHDLSIM_SMOKE_JS` escrito pelo verificador (duas rodadas, `electron exit=0` nas duas).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` com saída 0 e `npm test` passa, incluindo `tests/renderer/waveform.test.ts` | OK | `typecheck exit=0`; `Test Files 17 passed (17)`, `Tests 94 passed (94)`, `✓ tests/renderer/waveform.test.ts (9 tests)`, `test exit=0` (GHDL presente: integração rodou, não foi pulada) |
| 2 | Critério 2: `tests/renderer/waveView.test.ts` cobre notificação, assinante removido e cursor sem alterar `view` | OK | `tests/renderer/waveView.test.ts:9`, `:21`, `:34`; `✓ tests/renderer/waveView.test.ts (5 tests)` |
| 3 | Critério 3: sem `useState` para `view`, `cursors` e `scrollTop` em `Waveform.tsx` | OK | únicos `useState`: `Waveform.tsx:63` (`size`), `:66` (`selected`), `:67` (`menu`), `:68` (`showObjects`); o `git diff` mostra as três linhas removidas |
| 4 | Critério 4: `mousemove` do arrasto só atualiza o armazenamento | OK | `Waveform.tsx:189-193`: única escrita é `waveView.set({ cursors: … })` (l.192); l.191 só mexe no contador de medição (ref) |
| 5 | Critério 5: `drawWaves` sai de um `requestAnimationFrame` agendado no `subscribe`, sem agendar duas vezes no quadro | OK | `Waveform.tsx:159` (`waveView.subscribe(scheduleDraw)`), `:117-121` (guarda `frame.current`), `:141` (`drawWaves(scene)`); em execução: 10 `mousemove` síncronos → `rafRequestsIn10SyncMoves: 1` |
| 6 | Pedido 1: `waveView.ts` sem React, com `get`/`set(parcial)`/`subscribe`, guardando `{ view, cursors, scrollTop }` | OK | `waveView.ts:11-16`, `:28-48`; único import é o tipo `View` (l.6) |
| 7 | Pedido 1: funções puras de `timeAxis.ts` continuam em uso | OK | `Waveform.tsx:15`, `:83`, `:85`, `:172`, `:38`, `:251`; `timeAxis.ts` fora do `git status` |
| 8 | Pedido 2: mouse, roda, rolagem e teclado gravam no armazenamento | OK | `Waveform.tsx:183-184`, `:192`, `:211`/`:85`, `:215`, `:294`, `:243-252` |
| 9 | Pedido 3: leitura de C1, C2, Δ e frequência assina o armazenamento em componente pequeno | OK | `CursorReadout`, `Waveform.tsx:45-56` (`useSyncExternalStore`), usado em `:277` |
| 10 | Pedido 3: coluna "Value @C1" assina o armazenamento por conta própria | OK | `ValueColumn`, `SignalList.tsx:28-43` (assina `cursors[0]`, l.29), usado em `:93` |
| 11 | Pedido 3 / premissa: mover o cursor atualiza só esses trechos; `perf: drag` com 0 renders | OK | fumaça: `# perf: drag 30 moves · 0 renders · draw avg 0.3 ms · max 0.6 ms`; durante o arrasto `C1: 1.738 us … \|\| 1,0,1,10100111,0,0` (antes `C1: 511.207 ns … \|\| 0,0,1,00101100,0,0`); nós alterados no DOM de `.wave`: `cur c1`, `wave-value` (e o campo `objects-filter`, fora da lista de sinais) |
| 12 | Pedido 4: seleção, menu de contexto e lista de sinais seguem como estado normal | OK | `Waveform.tsx:66-67`, `:303-311`; fumaça: clique no nome seleciona a linha 3, seta baixo/cima → 4 → 3, `contextmenu` cria 11 nós e o clique fora remove (0) |
| 13 | Pedido 5: clique posiciona C1; Shift+clique e botão direito posicionam C2; arrasto move C1 com encaixe | OK | fumaça: `C1: 511.207 ns \| C2: —`; Shift+clique `C2: 1.534 us`; botão direito `C2: 1.022 us \| Δ: 511.207 ns \| (1.956 MHz)`; clique na linha do relógio encaixa em `510 ns` |
| 14 | Pedido 5: Ctrl+roda dá zoom no ponto do mouse; Shift+roda e roda horizontal deslocam | OK | fumaça (tempo sob o pixel): Ctrl+roda em x=100 mantém `448.563 ns` e x=300 passa de `1.346 us` para `940.916 ns`; Shift+roda leva x=100 a `694.739 ns`; roda horizontal a `940.916 ns` |
| 15 | Pedido 5: teclas `I`, `O`, `F`, setas, `Delete`, `Enter` | OK | fumaça: `F` x=100 → `448.563 ns`; `I` → `987.96 ns`; `O` → `448.563 ns`; seta direita/esquerda `510 → 515 → 510 ns`; `Enter` 6 → 14 linhas e de volta a 6; `Delete` 6 → 5 linhas |
| 16 | Pedido 5: ajuste automático ao mudar a duração; cursores além do novo fim removidos | OK | `Waveform.tsx:91-99`; fumaça: com zoom 4x, `restart` + `run 500 ns` → `C1: 2.965 us` vira `C1: —`, `C2: 89.713 ns` fica; x=100 vale `75.643 ns` e a borda direita `500 ns`; `run -all` em seguida mantém os dois cursores e x=100 volta a `448.563 ns` |
| 17 | Relatório: rolagem vertical repinta o canvas (lá marcada como não testada) | OK | fumaça com a lista encurtada por estilo (`168>60`): `scrollTop: 44` → `canvasChangedOnScroll: true`; de volta a 0 → imagem idêntica à inicial |
| 18 | Relatório: `ZoomCursorsButton` assina os cursores e habilita só com os dois afastados | OK | `Waveform.tsx:34-42`; fumaça: `btnDisabled=true` sem cursores e com C1 = C2 (`Δ: 0 ns`); com os dois afastados o clique muda a vista (x=0 passa a `403.707 ns`) |
| 19 | Relatório: `set` não notifica quando nada muda (inclui par de cursores igual) | OK | `waveView.ts:36-37`; teste `waveView.test.ts:44-55` passa |
| 20 | Escopo: `draw.ts`, `timeAxis.ts`, `waveItems.ts` intactos; nada de `src/shared/` nem `src/main/` nesta fase; `SignalList` só é chamado por `Waveform.tsx` | OK | `git status --short`: os três fora da lista; os arquivos modificados em `src/main/`, `src/shared/` e `useSimulation.ts` têm data anterior ao `Retorno/Bloco_02/Fase_01.md` (21:15-21:17 contra 21:22), são da Fase 01; desta fase (21:29-21:30) só `waveView.ts`, `waveView.test.ts`, `Waveform.tsx`, `SignalList.tsx`; `grep SignalList src` só acha `Waveform.tsx` |
| 21 | Documentação de código do que foi tocado | OK | cabeçalho `waveView.ts:1-5`, JSDoc `:8`, `:19-23`, `:27`; `Waveform.tsx:1-6`, `:33`, `:44`, comentários de porquê `:111-112`, `:116`, `:190`; `SignalList.tsx:14`, `:24-27`. Sem código comentado nem comentário de histórico |
| 22 | Contador `renders` de `perf: drag` (entregue na Fase 01) passou a ser zerado no primeiro `mousemove` | NÃO PEDIDO | `Waveform.tsx:190-191`. Declarado no relatório em "Pendências"; não muda o comportamento do app, só a medição. Na fumaça acima a linha já estava selecionada antes do arrasto, então o `0 renders` não depende desse ajuste |

Arquivos versionados depois da fumaça: `git status --short examples` vazio; nenhum processo do Electron ficou aberto; pastas temporárias removidas.

## Falhas e lacunas
- Nenhuma falha.
- Ressalva (item 22): a medição da Fase 01 foi alterada dentro de `Waveform.tsx` (zera `renders` no primeiro movimento em vez de no `mousedown`). Está no escopo de arquivos e foi declarada; falta só a decisão do planejador sobre manter.
- Observação sem marca: a interface exportada `WaveViewState` (`waveView.ts:11`) não tem JSDoc próprio (só o campo `scrollTop`); a regra de conferência cobra função, classe ou componente, então não conta como falha.

## Não verificado
- Arrasto feito com mouse físico: os eventos da fumaça são sintéticos (`dispatchEvent`), que passam pelos mesmos manipuladores do React e do `window`.
- `npm run dev` não foi usado; a conferência rodou o build de produção (`out/`).
