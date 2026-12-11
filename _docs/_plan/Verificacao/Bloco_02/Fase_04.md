# Verificação · Bloco 02 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Comandos rodados dentro do Ubuntu (embrulho `wsl.exe` do perfil), `npm` do nvm, `ghdl` em `/usr/bin/ghdl`. Os smokes usaram uma cópia de `examples/counter` em `mktemp -d` (`/tmp/verif-b02f04-*`, removida ao final), como manda o perfil. Além do smoke da fase, o verificador rodou uma **sonda própria** pelo `VHDLSIM_SMOKE_JS`: depois do Run -All do smoke, ela troca `window.Worker` por um contador, observa o texto da barra de status, dispara `run 100 ns` pelo Transcript e, por fim, chama o worker empacotado diretamente com um VCD bom e com uma entrada inválida. As linhas `sonda` abaixo vêm dela.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` com saída 0, `npm test` passa, `npm run build` sem erro | OK | `typecheck exit=0`; `Test Files 19 passed (19)`, `Tests 103 passed (103)`, `test exit=0`, nenhum teste pulado (`↓`) na saída detalhada; `✓ built in 1.71s`, `build exit=0` |
| 2 | Critério 2: `grep -rn "parseVcd(" src/renderer` só em `vcd.worker.ts` e no caminho alternativo de `parseVcdAsync.ts` | OK | saída do grep, só duas linhas: `parseVcdAsync.ts:16` e `vcd.worker.ts:14` |
| 3 | Critério 3: teste em `tests/renderer/` chama `parseVcdAsync` com VCD pequeno, sem `Worker`, e confere o mesmo resultado de `parseVcd` | OK | `tests/renderer/parseVcdAsync.test.ts:22-24` (`typeof Worker` é `undefined`) e `:26-31` (`toEqual(parseVcd(SAMPLE))`); `✓ parseVcdAsync > runs without a Worker in this environment`, `✓ parseVcdAsync > gives the same result as parseVcd` |
| 4 | Critério 4: o smoke imprime `smoke js =>` com número maior que 0 | OK | smoke da fase (com `VHDLSIM_PROJECT` na cópia temporária) → `smoke js => 6`, `exit=0` |
| 5 | Pedido 1: `vcd.worker.ts` recebe o texto por mensagem, chama `parseVcd` e devolve `VcdData` ou a mensagem de erro | OK | `src/renderer/src/features/waveform/vcd.worker.ts:11-19`; sonda, worker empacotado chamado direto: VCD bom → `{"ok":true,"n":1,"end":10,"changes":3}`; entrada inválida → `{"ok":false,"error":"text.split is not a function"}` |
| 6 | Pedido 2: `parseVcdAsync(text): Promise<VcdData>` cria o worker pela importação `?worker`, como `editor/monaco/setup.ts` | OK | `parseVcdAsync.ts:6`, `:13`, `:20`; `editor/monaco/setup.ts:3` usa a mesma forma; no pacote: `out/renderer/assets/index-B3JpT0Ci.js:200857-200860` (`new Worker(new URL("vcd.worker-CENlHh0s.js", import.meta.url).href, …)`) e o arquivo `out/renderer/assets/vcd.worker-CENlHh0s.js` (3421 bytes) existe |
| 7 | Pedido 2: sem `Worker` no ambiente, chama `parseVcd` direto | OK | `parseVcdAsync.ts:15-17`; exercitado pelo teste do item 3 |
| 8 | Pedido 2: erro no worker rejeita a promessa com a mensagem original | OK | `parseVcdAsync.ts:24` (`reject(new Error(e.data.error))`) e `:27-30` (falha do próprio script); a resposta `ok: false` com a mensagem original foi vista no worker real (item 5). A rejeição em si foi conferida por leitura (ver "Não verificado") |
| 9 | Pedido 3: `loadVcd` usa `parseVcdAsync`; a importação de `parseVcd` saiu de `useSimulation.ts` | OK | `src/renderer/src/features/simulation/useSimulation.ts:9`, `:14`, `:132`; grep do item 2 |
| 10 | Funciona: no app empacotado a onda carrega pelo worker (e não pelo caminho alternativo) | OK | sonda: durante o `run 100 ns` foi criado exatamente um worker, `"workers":["vcd.worker-CENlHh0s.js"]`; onda presente antes e depois (`"before":6`, `"after":6`); Transcript: `run 3.065 us`, `Waveform written: …/counter_tb.vcd` |
| 11 | Pedido 3: enquanto lê e analisa, a barra de status mostra `Loading waveform…` (caminho do `run`) | OK | `useSimulation.ts:19`, `:197`, `:204-206`; `StatusBar.tsx:17`; `App.tsx:455`; sonda, textos vistos na barra durante o `run`: `["Ready","Running to 3.065 us…","Loading waveform…"]` |
| 12 | Relatório: `openVcd` liga e desliga o `busy` só quando nada mais estava em andamento | OK | `useSimulation.ts:153-162` (conferido por leitura; o diálogo nativo não é acionável pelo smoke, ver "Não verificado") |
| 13 | Pedido 4 (código): contador `loadSeq`; cada `loadVcd` confere depois da leitura e depois da análise e devolve `null` sem tocar no estado; `run` ignora o `null` | OK | `useSimulation.ts:52-53`, `:128`, `:130`, `:133` (os `setVcd`/`setVcdTitle`/`setWaves` ficam depois, `:141-144`), `:199` |
| 14 | Pedido 4 (funcionamento): com uma segunda carga iniciada antes de a primeira terminar, o resultado da primeira é descartado | NÃO VERIFICÁVEL | não há como sobrepor duas cargas daqui: `run` é barrado pelo `busy` (`useSimulation.ts:168`), `openVcd` depende do diálogo nativo e `window.api` vem congelado pela ponte do preload; o repositório não tem teste de componente para o hook. Declarado no relatório como não testado |
| 15 | Escopo: só `vcd.worker.ts`, `parseVcdAsync.ts`, `useSimulation.ts` e `tests/renderer/parseVcdAsync.test.ts`; `src/shared/waveform/vcd.ts`, `src/main/`, `index.html` e contrato de IPC intactos nesta fase | OK | `find -newer Retorno/Bloco_02/Fase_03.md` (fora `node_modules`, `out`, `.git`): só esses quatro arquivos, `Retorno/…/Fase_04.md` e `Verificacao/…/Fase_03.md`; `vcd.ts` e `index.html` com data 19:14 e fora do `git status`; `index.html:5` já traz `worker-src 'self' blob:`. As linhas de `perf` no `git diff` de `useSimulation.ts` são da Fase 01 (`Retorno/Bloco_02/Fase_01.md:13`) |
| 16 | Documentação de código do que foi tocado | OK | cabeçalhos `vcd.worker.ts:1-5` e `parseVcdAsync.ts:1-4`; JSDoc em `VcdWorkerReply` (`vcd.worker.ts:8`) e em `parseVcdAsync` (`parseVcdAsync.ts:9-12`); JSDoc de `LOADING_WAVEFORM` (`useSimulation.ts:18`), `loadSeq` (`:52`) e `loadVcd` (`:122-126`); comentários de porquê em `parseVcdAsync.ts:14`, `:19`, `:26` e `useSimulation.ts:131`, `:153`. Sem TODO, código comentado ou comentário de histórico |
| 17 | Relatório: estrutura `VcdWorkerReply` é união discriminada por `ok`, definida uma vez e importada por tipo em `parseVcdAsync.ts` | OK | `vcd.worker.ts:9`; `parseVcdAsync.ts:7` (`import type`), usada em `:21` |

Depois dos smokes: `git status --short` idêntico ao de antes (20 entradas, `diff` vazio), `git status --short examples` vazio, nenhum processo do Electron ou `.sim` aberto, pasta temporária removida. O `npm run build` reescreveu `out/` (ignorado pelo git).

## Falhas e lacunas
- Nenhuma falha.
- Ressalva (item 14): o descarte da carga antiga só foi conferido por leitura e não tem teste que o proteja de regressão. A lógica lida está correta: contador que só cresce, conferido depois de cada `await`, antes de qualquer `set…`.
- Observação sem marca: `reset`, `resetRun` e `restart` (`useSimulation.ts:66-80`, `:209-214`) não avançam `loadSeq`. Uma carga em andamento quando o projeto ou o top muda, ou no `restart`, ainda pinta a onda antiga depois da limpeza. O pedido só fala de "segunda carga", então não é falha; antes desta fase a janela travava durante a análise e essa sobreposição era menos provável.
- Observação sem marca: com `openVcd` em estado ocioso, o `busy` passa a bloquear `compile` e `run` enquanto o VCD carrega (`useSimulation.ts:95`, `:168`; botões em `App.tsx:300-302`). Consequência direta do item 3 do Pedido.
- Observação sem marca (declarada no relatório): a carga descartada não cancela o worker já iniciado; e a cópia do resultado de volta para a thread da interface continua nela.

## Não verificado
- Descarte da primeira carga em execução (item 14): motivo na tabela.
- Rejeição de `parseVcdAsync` com worker real: o vitest roda sem `Worker` e a sonda fala com o worker direto, não pela função (ela fica dentro do pacote, sem acesso pela página). Conferido por leitura (`parseVcdAsync.ts:21-30`); a metade do worker foi exercitada (item 5).
- `Loading waveform…` no caminho do `openVcd` (File → Open VCD): depende do diálogo nativo; só leitura (`useSimulation.ts:153-162`). No caminho do `run` o texto foi visto (item 11).
- Janela sem travar com VCD grande (até 200 MB): não medido; o exemplo gera um VCD de poucos KB. O que foi provado é que a análise roda em um worker (item 10).
