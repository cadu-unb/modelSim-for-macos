# Retorno · Bloco 04 · Fase 02

Status: implementada

## O que foi feito
- `src/shared/vhdl/scan.ts`: novas `scanPorts(src, entity)` (portas com o modo; modo omitido = `in`), `scanInstances(src)` (`{ label, entity }[]` para `<rótulo> : entity <lib>.<entidade>` e `<rótulo> : [component] <nome> generic|port map`) e `instanceEntity(sources, top, path)`, que desce do Top pelos rótulos do caminho da instância, procurando cada rótulo só nas arquiteturas da entidade pai. Tipos novos `PortMode`, `ScannedPort`, `ScannedInstance`. `scanUnits` não mudou.
- `src/renderer/src/features/waveform/ObjectsPanel.tsx`: reescrito. Colunas `Name`, `Value`, `Kind`; valor no cursor ativo (fim da simulação sem cursor) na base `defaultRadix` da largura; seleção por clique, Ctrl+clique e Shift+clique; botão `Add to Wave` (selecionados, ou todos sem seleção); duplo clique acrescenta um; linhas com `draggable`, levando as chaves dos sinais no tipo `application/x-vhdlsim-signals`; clique no cabeçalho de `Name` ou `Kind` ordena, segundo clique inverte.
- `src/renderer/src/features/waveform/useInstancePorts.ts` (**arquivo novo**, vizinho na pasta permitida): lê os arquivos do projeto com `api.readFile` a cada nova forma de onda e devolve o mapa `nome da porta → modo` da entidade da instância atual (vazio quando a entidade não é encontrada).
- `src/renderer/src/features/waveform/waveItems.ts` (**arquivo a mais**, vizinho; o item 5 do checklist o nomeia): `insertSignals(items, sigs, at?)` insere antes do item `at` sem duplicar; `signalValueText(sig, radix, t)` extraída de `rowValueText`, que passou a chamá-la (mesmo resultado).
- `src/renderer/src/features/waveform/Waveform.tsx`: prop nova `ports`; passa `ports` e `waveView` ao painel; a área `.wave-scroll` aceita o arrasto do painel e insere os sinais antes da linha sob o mouse (abaixo das linhas: no fim).
- `src/renderer/src/features/waveform/SignalList.tsx`: `onDragEnd` zera a origem do arrasto interno, para que um arrasto cancelado não seja confundido com o de sinais vindos do painel.
- `src/renderer/src/app/App.tsx`: chama `useInstancePorts` e passa `ports` ao `Waveform`.
- `src/renderer/src/app/styles.css`: painel Objects de 210 para 270 px, grade de três colunas (`.objects-head`, `.obj`), linha selecionada (`.obj.sel`).
- `tests/shared/vhdl.test.ts`: testes de `scanPorts`, `scanInstances` e `instanceEntity`.
- `tests/renderer/waveform.test.ts`: testes de `insertSignals` e `signalValueText`.
- `tests/ui/objects-panel.ui.mjs` (**roteiro novo**).

## Documentação de código (se `etapas.documentar_codigo`)
- `scan.ts`, `ObjectsPanel.tsx`, `useInstancePorts.ts`, `waveItems.ts` (funções novas), `Waveform.tsx` (prop e `onDropSignals`), `SignalList.tsx` (comentário do porquê do `onDragEnd`), `objects-panel.ui.mjs` (cabeçalho) · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `ScannedPort` (`scan.ts`) · Chaves: `name` (minúsculas), `mode` · Valores controlados: `PortMode = 'in' | 'out' | 'inout' | 'buffer' | 'linkage'` · Origem única de: direção das portas (o código VHDL; nada é gravado).
- Estrutura: `ScannedInstance` (`scan.ts`) · Chaves: `label`, `entity` (ambas em minúsculas) · Origem única de: ligação rótulo da instância → entidade.
- Estrutura: `ObjectKind` (`ObjectsPanel.tsx`) · Valores controlados: `'In' | 'Out' | 'InOut' | 'Signal'`, derivados de `PortMode` pela tabela `KIND_OF_MODE` (`buffer` → `Out`, `linkage` → `InOut`); não é gravado.
- Mapa `ports: ReadonlyMap<string, PortMode>` (nome da porta em minúsculas → modo): derivado em `useInstancePorts`, estado de tela, não entra na sessão salva.
- Dado de arrasto `application/x-vhdlsim-signals`: vetor JSON com as chaves dos sinais (`/tb/dut/clk`), o mesmo `key` de `SignalItem`.
- Seleção e ordenação do painel: estado de tela (conjunto de chaves; `{ column: 'name' | 'kind', desc }`), não salvos.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 27 passed (27) · Tests 205 passed (205)`, `test exit=0` |
| 2 | `vhdl.test.ts` cobre `scanPorts` (clk, rst `in`; q `out`; d `in`) | passou | `npm test` → `✓ tests/shared/vhdl.test.ts (11 tests)`; caso em `describe('scanPorts')`, com exatamente a cláusula do checklist dentro de `entity Counter is ... end` |
| 3 | O mesmo arquivo cobre `scanInstances` (`dut : entity work.counter port map`, `u1 : counter port map`) | passou | mesmo comando; caso em `describe('scanInstances')` (inclui `component` com `generic map`, comentário e `process` ignorados) |
| 4 | `ObjectsPanel.tsx` desenha `Name`, `Value`, `Kind`; itens com `draggable` | passou | `npm run test:ui -- objects-panel` → `"head":["Name","Value","Kind"],"draggable":true` |
| 5 | Teste em `tests/renderer/` de inserção em posição dada sem duplicar | passou | `npm test` → `tests/renderer/waveform.test.ts`, caso `inserts signals at a given position without duplicating the ones already listed` |
| 6 | Roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura no retorno | passou | `npm run test:ui` → `ui-test: all 16 passed` (inclui `ok objects-panel` e `ok side-tabs`); captura: `out/ui-shots/objects-panel.png` (108039 bytes, 2026-12-24 10:01) |

Saída resumida do roteiro `objects-panel` (aplicação real, cópia temporária de `examples/counter`):
- instância de topo `counter_tb`: `clk:Signal, rst:Signal, en:Signal, count:Signal, tc:Signal, done:Signal`;
- instância `dut` (entidade `counter`): `clk:In, rst:In, en:In, count:Out, tc:Out, cnt:Signal`;
- valor de `count`: `00100010` sem cursor (fim), `01001111` no cursor (igual à coluna de valor da onda), `10100101` depois de mover o cursor;
- ordenação por nome crescente e decrescente e por `Kind`; Ctrl+clique = 2 selecionados, Shift+clique = 4;
- arrastar `tc` e `cnt` para a segunda linha da onda: `clk, dut/tc, dut/cnt, rst, en, count, tc, done`; repetir o arrasto não muda a lista;
- `Add to Wave` com `en` selecionado acrescenta só `dut/en`; duplo clique em `clk` acrescenta `dut/clk`.

Captura: ![objects-panel](../../../../out/ui-shots/objects-panel.png) (`out/` é ignorado pelo git; gerada por `npm run test:ui`).

Fumaça: o build (`electron-vite build`) e a aplicação sobem dentro do `test:ui`; nenhum processo ficou aberto (cada roteiro encerra o Electron).

## Pendências / dúvidas
- O arrasto no roteiro é feito com eventos `DragEvent` disparados na página (padrão dos roteiros existentes), não com o mouse físico; o arrasto nativo do sistema não foi testado.
- Sinal já presente na onda não é movido nem duplicado ao ser arrastado de novo (o checklist pede "sem duplicar"); o ModelSim acrescentaria uma segunda cópia.
- Escopos que não são instâncias com rótulo no código do pai (por exemplo `generate` ou `block`) e tudo abaixo deles aparecem como `Signal`, conforme "sem correspondência". Configurações (`configuration`) que troquem a entidade de um componente não são consideradas: o componente é tomado como a entidade de mesmo nome.
- Em arquivo `.vcd` aberto avulso, a entidade de topo usada é o Top selecionado no projeto; se não corresponder ao VCD, tudo aparece como `Signal` ou com as portas do Top do projeto.
- Os fontes são relidos a cada nova forma de onda; editar e salvar um arquivo sem simular de novo não atualiza a coluna `Kind`.
- A largura do barramento saiu da linha do painel (foi para a dica da linha) para dar lugar às colunas; o painel ficou 60 px mais largo.
- O manual de uso (`_docs/`) cita `Add all`? Não conferido: a mudança de `Add all` para `Add to Wave`, as colunas e o arrasto pedem atualização pela `documentador-manual`.
- Fase 01 deste bloco consta como "APROVADO COM RESSALVAS" na verificação; segui considerando a dependência resolvida.
