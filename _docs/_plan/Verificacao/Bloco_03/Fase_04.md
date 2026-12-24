# Verificação · Bloco 03 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 33 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 4

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (testes de integração não foram pulados). `npm run typecheck`, `npm test` e `npm run test:ui` foram rodados nesta verificação; as capturas de `out/ui-shots/` foram regravadas por ela (21:47).

As ressalvas são leves: os seis critérios de aceite foram confirmados. O que ficou sem prova por execução são dois comportamentos do item 7 do pedido (recarga da sessão pelo app e cursor além do fim), que o próprio relatório declara como não testados.

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 23 passed (23)`, `Tests 147 passed (147)`, `test exit=0` |
| 2a | `tests/renderer/cursors.test.ts` existe e cobre `addCursor` com nomes `Cursor 1`, `Cursor 2` | OK | `tests/renderer/cursors.test.ts:8-14`; `✓ cursors.test.ts (6 tests)` |
| 2b | Cobre `moveCursor` sem alterar cursor travado | OK | `tests/renderer/cursors.test.ts:30-38` (`moveCursor(locked, 'c1', 25)` devolve a mesma lista) |
| 2c | Cobre `deltas` entre vizinhos em ordem de tempo, qualquer ordem de criação | OK | `tests/renderer/cursors.test.ts:40-49` (criados em 50, 10, 35 → `c2→c3: 25`, `c3→c1: 15`) |
| 3a | Teste: sessão com dois cursores (um travado) gravada e lida sem perda | OK | `tests/renderer/simulation.test.ts:74-85` (`parseSession(serializeSession(s))` igual a `s`); `✓ simulation.test.ts (7 tests)` |
| 3b | Teste: sessão sem o campo `cursors` é aceita | OK | `tests/renderer/simulation.test.ts:87` (`waves` e `forces` lidos, `cursors: null`) |
| 4 | `Waveform.tsx` sem o par fixo `[number \| null, number \| null]` | OK | `grep -c "number \| null, number \| null"` → `0` em todos os arquivos de `features/waveform/`; estado em `waveView.ts:13-15` (`cursors: Cursor[]`, `activeCursor`) |
| 5 | `draw.ts` recebe a lista de cursores e o `id` do ativo | OK | `draw.ts:48,50` (`cursors: Cursor[]`, `activeCursor: string \| null`); passados em `Waveform.tsx:192-193` |
| 6a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-cursors.ui.mjs` (clique, Shift+clique, `+`, ordem de tempo, trava, clique na linha, arrasto, renomear, `→`, remover) |
| 6b | `npm run test:ui` passa com todos os roteiros | OK | `ok wave-cursors {...}`, `ok cursor-drag {"before":"—","middle":"Cursor 1: 1.268 us","after":"Cursor 1: 2.536 us"}`, `ui-test: all 9 passed`, `ui exit=0` |
| 6c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-cursors.png` regravada nesta execução; aberta: `Start: 635 ns` (etiqueta amarela, linha cheia), `Cursor 3: 1.587 us` (etiqueta ciano, linha tracejada), cabeçalho `Value @Start`, barra `Start: 635 ns`, painel com `Δ 952.297 ns (1.05 MHz)` |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 7 | Modelo `{ id, name, t, locked }` e `id` do ativo; funções puras `addCursor`, `removeCursor`, `renameCursor`, `moveCursor`, `toggleLock`, `deltas` | OK | `cursors.ts:7-15,30,36,49,54,59,69`; `waveView.ts:15` |
| 8 | Clique no canvas ou na régua move o ativo (com encaixe) ou cria o primeiro | OK | `Waveform.tsx:241,259-266`, `canvas` e `ruler` com `onMouseDown={onCanvasDown}` (`417,421`); roteiro `empty.rows: 0` → `first: Cursor 1 ativo`; `cursor-drag` |
| 9 | Shift+clique move o segundo cursor, criando-o se não existir | OK | `Waveform.tsx:247-252`; roteiro `second`: `Cursor 2` criado, `Cursor 1` continua ativo |
| 10 | Clique sobre a linha de um cursor torna-o ativo e permite arrastar | OK | `Waveform.tsx:255-258,268-276`; roteiro `picked` (`Value @Cursor 1`, `sameTime: true`) e `dragged` (o tempo muda depois do arrasto) |
| 11 | ←/→ levam o cursor ativo à borda anterior ou seguinte do sinal ativo | OK | `Waveform.tsx:335-338` (`edgeFrom`); roteiro: `→` muda o tempo de `Start` (só `→` foi executado; `←` é o mesmo ramo com sinal `-1`) |
| 12 | Painel abaixo da área de ondas: nome (duplo clique renomeia), tempo, cadeado, remover | OK | `CursorPanel.tsx:76-116`, montado depois de `.wave-body` em `Waveform.tsx:431-439`; roteiro: trava (`lockedKept: true`), renomear (`Start`), remover (`end` com 2 linhas) |
| 13 | Botão `+` cria um cursor no centro da janela visível | OK | `CursorPanel.tsx:43-46`, `Waveform.tsx:435-438`; roteiro `third`: `Cursor 3` em 1.587 us, entre os outros dois |
| 14 | Entre vizinhos no tempo, a diferença e a frequência equivalente | OK | `CursorPanel.tsx:70-75`; roteiro `delta: "Δ 950.845 ns (1.052 MHz)"` |
| 15 | Barra: tempo do cursor ativo no lugar de `C1 / C2 / Δ` | OK | `Waveform.tsx:66-69,364`; roteiro `readout: "Cursor 1: 950.845 ns"`, vazio `—` |
| 16 | Botão de zoom entre cursores usa o ativo e o vizinho mais próximo | OK | `Waveform.tsx:52-63` (`nearestCursor`); teste `cursors.test.ts:51-55`. Conferido por leitura e pelo teste da função; o clique no botão não está em roteiro |
| 17 | Coluna de valores mostra o valor no cursor ativo; cabeçalho com o nome dele | OK | `SignalList.tsx:64,70`; `Waveform.tsx:72-80`; roteiro `thirdHeader: "Value @Cursor 3"`, `endHeader: "Value @Start"` |
| 18 | `draw.ts` pinta todos: ativo em amarelo, outros em ciano, travados tracejados, etiqueta com nome e tempo | OK | `draw.ts:28-29,33,256-282`; captura do item 6c |
| 19 | Campo `cursors` na sessão; arquivo sem o campo continua válido | OK | `session.ts:16-21,44-52,61`; `useSession.ts:31,36-43,66`; `App.tsx:483-484`; testes do item 3 |
| 20 | Cursores gravados e relidos pelo app (fechar e reabrir o projeto) | NÃO VERIFICÁVEL | os roteiros rodam em cópia temporária apagada no fim e não reabrem o projeto. Por leitura o caminho fecha: `Waveform.tsx:131-143` → `useSession.ts:36-43` → `serializeSession`, e a carga em `useSession.ts:66` → `Waveform.tsx:141-143` |
| 21 | Cursores além do fim de uma simulação nova são mantidos, mas desenhados só se couberem | NÃO VERIFICÁVEL | sem teste nem roteiro (exigiria duas simulações de durações diferentes). Por leitura: o trecho que apagava saiu (`Waveform.tsx:145-153`; antes `HEAD:Waveform.tsx:96-97`), e `draw.ts:258` não pinta `c.t > endTime` |
| 22 | Escopo: nada em `src/shared/`, `src/main/` nem nos comandos do Transcript | OK | `git status --short examples src/shared src/main` vazio; `git diff src/renderer/src/features/transcript \| grep -ci cursor` → `0` (as mudanças ali são da Fase 03) |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 23 | Arquivos citados existem e batem com o `git status` | OK | `cursors.ts`, `CursorPanel.tsx`, `cursors.test.ts`, `wave-cursors.ui.mjs` em `??`; os demais em ` M` |
| 24 | Toda função de `cursors.ts` devolve a mesma lista quando nada muda | OK | `cursors.ts:37,41-46`; `cursors.test.ts:25,27,33,36` |
| 25 | `waveView.ts`: `activeCursorOf`; comparação de "nada mudou" só por identidade | OK | `waveView.ts:38,52-54`; `waveView.test.ts` (5 testes passam) |
| 26 | `useSession`: `saveCursors` guarda em ref, sem estado do React; cursores zerados ao trocar de projeto ou top | OK | `useSession.ts:15-19,36-43,50-52` |
| 27 | `parseSession`: `null` sem o campo; versão continua 3 | OK | `session.ts:14,45`; `simulation.test.ts:84,87` |
| 28 | Cores `c1`/`c2` renomeadas; `.wave-toolbar .cur.active` no lugar de `.c1`/`.c2`; estilos do painel | OK | `draw.ts:28-29`; `styles.css:166,172,215-226`; `grep "\.c1\b\|\.c2\b" src tests` vazio |
| 29 | `cursor-drag.ui.mjs` adaptado à leitura nova | OK | `git diff tests/ui/cursor-drag.ui.mjs` (seletor `.cur.active`, espera `Cursor 1: `); roteiro passa |
| 30 | Números da bateria (23 arquivos, 147 testes, 9 roteiros) | OK | iguais aos obtidos nesta verificação |
| 31 | Texto da captura no relatório (`Start` 635 ns, `Cursor 3` travado 1.587 us, `Δ 952.297 ns (1.05 MHz)`) | OK | igual à captura regravada |
| 32 | Documentação de código do que é público e novo | OK | cabeçalho e JSDoc em `cursors.ts:1-5,17,29,35,48,53,58,63,68,74,83`, `CursorPanel.tsx:1-5,20,29`, `waveView.ts:1-6,29,51`, `Waveform.tsx:42-45,48,51,65,71`, `draw.ts:32,49`, `session.ts:19,43`, `useSession.ts:15-17,35`; `grep TODO\|FIXME src/renderer/src` vazio |
| 33 | `id` ativo não é gravado; ao carregar, o primeiro da lista vira o ativo | OK | `session.ts:16-21`; `Waveform.tsx:142` |
| 34 | Auxiliares `byTime`, `nearestCursor`, `cursorNear` | NÃO PEDIDO | declarado; `cursors.ts:64,75,84`; teste `cursors.test.ts:51-58`. Usadas pelo painel, pelo zoom e pelo clique na linha |
| 35 | Clique na linha do painel torna o cursor ativo; remover o ativo passa o papel ao vizinho mais próximo | NÃO PEDIDO | declarado; `CursorPanel.tsx:47-51,76`; roteiro `end`: `Start` ativo depois de remover |
| 36 | `parseSession` descarta entradas malformadas e de `id` repetido | NÃO PEDIDO | declarado; `session.ts:38-52`; teste `simulation.test.ts:89-90` |
| 37 | Botão direito no canvas faz o mesmo que Shift+clique | NÃO PEDIDO | declarado ("como já era"); `Waveform.tsx:247`; já existia em `HEAD:Waveform.tsx:183` |
| 38 | Gravação da sessão não re-renderiza o App durante o arrasto | NÃO VERIFICÁVEL | não medido aqui (exigiria `VHDLSIM_PERF=1` e leitura do Transcript). Por leitura: `saveCursors` só toca uma ref (`useSession.ts:36-43`) |

## Falhas e lacunas

- Nenhuma falha.
- Lacuna de cobertura automática (não de comportamento): nenhum roteiro clica o botão `Cursors` da barra (zoom entre o ativo e o vizinho) nem aperta `←`; os dois foram conferidos por leitura.
- `README.md:83` ainda descreve "clique posiciona o cursor C1, Shift+clique o C2, e o Δ entre eles aparece no topo", que não vale mais. O `README.md` está fora do escopo da fase e o relatório avisa que não conferiu; fica para a `documentador-manual` no fim do bloco.
- Observações, sem marca (o pedido não cobre):
  - Shift+clique com dois ou mais cursores move sempre o segundo da lista em ordem de criação (`Waveform.tsx:252`), mesmo quando ele é o ativo; nesse caso o gesto move o próprio cursor ativo em vez de medir contra ele. O relatório declara a regra, não esse efeito;
  - Shift+clique e botão direito não arrastam: o cursor vai ao ponto do clique e fica (`Waveform.tsx:246-252,268`), como já era antes;
  - a frequência do painel sai sempre em MHz (`CursorPanel.tsx:30-32`), qualquer que seja a distância;
  - o painel só aparece com uma onda carregada (`Waveform.tsx:368-440`); cursores vindos da sessão ficam guardados até lá;
  - pendências já declaradas pelo relatório e confirmadas no código: tempo do cursor em unidades do VCD e não em femtossegundos (`cursors.ts:11-12`, contra a convenção de dados do perfil), `id` de cursor removido pode ser reutilizado (`cursors.ts:31`), etiquetas na régua se sobrepõem com cursores próximos (`draw.ts:269-277`).
- As mudanças das Fases 01 a 04 estão juntas no mesmo diff não commitado; a separação entre elas foi feita pelos relatórios de retorno, não pelo git.

## Não verificado

- Ida e volta dos cursores pelo app, fechando e reabrindo o projeto (item 20): os roteiros não reabrem o projeto; coberto só pelo teste de unidade e por leitura.
- Cursor além do fim de uma simulação mais curta (item 21): só por leitura.
- Ausência de re-renderização do App durante o arrasto com a gravação de cursores ligada (item 38): não medido.
- Botão `Cursors` da barra e tecla `←`: só por leitura.
