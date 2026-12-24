# Verificação · Bloco 04 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 20 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil, em 2026-12-24. As mudanças da Fase 01 ainda estão no mesmo working tree (sem commit); os itens abaixo tratam só do que é da Fase 02.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` saída 0 e `npm test` passa | OK | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 27 passed (27)`, `Tests 205 passed (205)`, `test exit=0` |
| 2 | Critério 2: `vhdl.test.ts` cobre `scanPorts` com a cláusula do pedido (`clk`, `rst` = `in`; `q` = `out`; `d` = `in`) | OK | `tests/shared/vhdl.test.ts:53-77` (cláusula idêntica na linha 56; esperado nas linhas 61-66); `tests/shared/vhdl.test.ts (11 tests)` ✓ |
| 3 | Critério 3: o mesmo arquivo cobre `scanInstances` (`dut : entity work.counter port map`, `u1 : counter port map`) | OK | `tests/shared/vhdl.test.ts:84-85,91-97` (mais `component … generic map`, comentário e `process` ignorados) ✓ |
| 4 | Critério 4: `ObjectsPanel.tsx` desenha `Name`, `Value`, `Kind`; itens com `draggable` | OK | `ObjectsPanel.tsx:96-100` (cabeçalho), `:109` (`draggable`); roteiro: `"head":["Name","Value","Kind"],"draggable":true` |
| 5 | Critério 5: teste em `tests/renderer/` de inserção em posição dada sem duplicar (função de `waveItems.ts`) | OK | `tests/renderer/waveform.test.ts:45-59` (posição 0 e 1, fim, repetidos, dentro de grupo, lista inalterada quando nada é novo); `waveItems.ts:375-386`; `waveform.test.ts (31 tests)` ✓ |
| 6 | Critério 6: roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura no retorno | OK | `tests/ui/objects-panel.ui.mjs` (novo, `git status` `??`); `npm run test:ui` → `ui-test: all 16 passed`, `ui exit=0`; `out/ui-shots/objects-panel.png` regerado (107614 bytes, 10:04) e aberto: colunas Name/Value/Kind, `dut` com `In`/`Out`/`Signal`, `tc` e `cnt` selecionados, botão `Add to Wave`; o retorno referencia a captura |
| 7 | Pedido 1: `Value` no cursor ativo (fim da simulação sem cursor), com `formatValue` na base `defaultRadix`; atualiza com o cursor | OK | `ObjectsPanel.tsx:57,104`; `waveItems.ts:319-323`; roteiro: `atEnd "00100010"`, `atCursor "01001111"` = `inWave "01001111"`, `atCursor2 "10100101"` depois de mover o cursor |
| 8 | Pedido 1: `Kind` = `In`/`Out`/`InOut`/`Signal`; entidade não encontrada → tudo `Signal` | OK | `ObjectsPanel.tsx:15-24`; `useInstancePorts.ts:38-40`; roteiro: `dut` → `clk:In,rst:In,en:In,count:Out,tc:Out,cnt:Signal` |
| 9 | Pedido 1: `scanPorts(src, entidade)` em `scan.ts` devolve `{ name, mode }[]`, modo omitido = `in` | OK | `src/shared/vhdl/scan.ts:76-94` |
| 10 | Pedido 2: `scanInstances(src)` devolve `{ label, entity }[]`; topo = Top selecionado; instâncias internas pelo rótulo no código do pai | OK | `scan.ts:100-103,119-131`; `App.tsx:78` (`project.top`); `tests/shared/vhdl.test.ts:98-110` (`instanceEntity`: topo, um nível, dois níveis, rótulo ausente → `null`) ✓ |
| 11 | Pedido 3: seleção por clique, Ctrl+clique e Shift+clique | OK | `ObjectsPanel.tsx:71-85,111-116`; roteiro: `"toggled":2`, `"ranged":4` |
| 12 | Pedido 3: `Add all` vira `Add to Wave` (selecionados, ou todos sem seleção); duplo clique acrescenta um | OK | `ObjectsPanel.tsx:91-93,117`; roteiro: `afterButton` acrescenta só `/counter_tb/dut/en`, `afterDouble` só `/counter_tb/dut/clk`; grep de `Add all` em `src/` sem resultado. Ressalva: o caso "todos, sem seleção" só foi lido no código (`:91`), o roteiro não o exercita |
| 13 | Pedido 4: arrastar um ou vários e soltar na lista da onda acrescenta na posição solta | OK | `ObjectsPanel.tsx:118-122`; `Waveform.tsx:463-474,519-525`; roteiro: `tc` e `cnt` soltos na 2ª linha → `clk, dut/tc, dut/cnt, rst, …`; repetir o arrasto não muda a lista (`wavesAgain` = `wavesDropped`) |
| 14 | Pedido 4: arrasto nativo (mouse físico / sistema) | NÃO VERIFICÁVEL | o roteiro dispara `DragEvent` sintéticos na página (`objects-panel.ui.mjs:80-89`); não há como fazer o arrasto real do sistema na tela virtual. O próprio retorno declara isso |
| 15 | Pedido 5: clique em `Name` ou `Kind` ordena; segundo clique inverte | OK | `ObjectsPanel.tsx:60-69,97,99`; roteiro: `byName` crescente, `byNameDesc` invertido, `byKind` `In,In,In,Out,Out,Signal`. Ressalva: a inversão foi exercitada só em `Name` |
| 16 | Retorno: `useInstancePorts.ts` (novo) lê os arquivos com `api.readFile` a cada nova forma de onda | OK | `useInstancePorts.ts:24-34`; usa `services/api` (regra de camadas: `tests/architecture.test.ts (8 tests)` ✓) |
| 17 | Retorno: `signalValueText` extraída de `rowValueText`, mesmo resultado | OK | diff de `waveItems.ts` (linhas 310-323); `tests/renderer/waveform.test.ts:60-64` ✓; roteiros `wave-style`, `wave-search`, `wave-cursors` (coluna de valor da onda) seguem passando |
| 18 | Retorno: `SignalList.tsx` zera a origem do arrasto interno em `onDragEnd` | OK | diff de `SignalList.tsx` (linhas 90-91); roteiros `wave-group` e `wave-multiselect` (arrasto interno) seguem passando |
| 19 | Retorno: `styles.css` com painel de 270 px, grade de três colunas, linha selecionada | OK | `styles.css:245,251-259` |
| 20 | Escopo: só arquivos permitidos; `src/main/`, contrato de IPC, `vcd.ts` e sessão intactos | OK | `git status --short`: da Fase 02 são `scan.ts`, `ObjectsPanel.tsx`, `Waveform.tsx`, `SignalList.tsx`, `waveItems.ts`, `useInstancePorts.ts`, `App.tsx`, `styles.css`, os dois arquivos de teste e o roteiro; os dois arquivos a mais (`waveItems.ts`, `useInstancePorts.ts`) são vizinhos e estão listados no retorno; nada em `src/main/`, `src/shared/contract.ts`, `src/shared/waveform/vcd.ts`. `examples/` sem alteração depois do `test:ui` |
| 21 | Documentação de código (cabeçalho de módulo, JSDoc nos públicos novos, sem TODO nem código comentado) | OK | `scan.ts:1-4,46,49-60,72-75,96-99,112-118`; `ObjectsPanel.tsx:1-5,14,20,26,42-47`; `useInstancePorts.ts:1-4,13-18`; `waveItems.ts:315-318,370-374`; `Waveform.tsx:62-65,463`; `objects-panel.ui.mjs:1-8`; grep de `TODO`/`FIXME` sem resultado |
| 22 | `Kind` em projetos fora do exemplo (instância por `component`, mais de um nível, `InOut`, entidade ausente) na interface | NÃO VERIFICÁVEL | só há cobertura por teste unitário (`vhdl.test.ts:67-71,98-110`); `examples/counter` tem um nível só, instanciação direta e nenhuma porta `inout`, então a interface nunca desenhou esses casos em execução |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Observação (não é falha): para o nível de topo, o hook usa o Top **selecionado agora** no projeto (`App.tsx:78`), não o Top que foi simulado. Trocar o Top na barra sem simular de novo, ou abrir um `.vcd` avulso, pode mostrar `Kind` de outra entidade. O retorno anota o caso do `.vcd` avulso; o da troca de Top não.
- Observação já anotada no retorno: sinal que já está na onda não é movido nem duplicado ao ser arrastado de novo; `generate`/`block` e `configuration` caem em `Signal`; `Kind` não se atualiza ao salvar um arquivo sem simular de novo; a largura do barramento saiu da linha e foi para a dica.
- Lacunas de roteiro (itens 12 e 15): `Add to Wave` sem seleção e a inversão da ordenação por `Kind` não são exercitados na interface.
- Pendência para o fim do bloco: `src/renderer/src` está em `usuario.cobre`; colunas novas, `Add to Wave` e arrasto pedem a `documentador-manual`.

## Não verificado

- Arrasto nativo com o mouse (item 14): a tela virtual só permite eventos sintéticos.
- `Kind` em hierarquias mais fundas, instâncias por `component` e portas `inout` na interface (item 22): o projeto de exemplo não tem esses casos.
