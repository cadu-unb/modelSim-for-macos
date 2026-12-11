# Verificação · Bloco 02 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 4 · NÃO PEDIDO 2

Verificação com contexto isolado (2026-12-10), comandos rodados dentro do Ubuntu (WSL) pelo embrulho do perfil do projeto. Os smokes usaram cópias de `examples/counter` em `mktemp -d`. O arrasto foi disparado por uma sonda própria (`/tmp/verif21/probe.js`: `mousedown` no canvas, 120 `mousemove` um por quadro, `mouseup`, depois um clique sem mover). `git diff | sha1sum` igual antes e depois dos smokes; nenhum processo do Electron ficou aberto.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` sai com 0 e `npm test` passa | OK | `typecheck exit=0`; `npm test` → `Test Files 16 passed (16)`, `Tests 89 passed (89)`, `test exit=0` (GHDL 5.0.1 presente, integração não pulada) |
| 2 | Critério 2: smoke com `VHDLSIM_PERF=1` imprime `perf: compile`, `elaborate`, `run`, `read`, `parse` | OK | `npm run build` → `✓ built in 1.68s`, `build exit=0`; smoke → `smoke js => # perf: gpu unavailable (…) · compositing disabled_software \| # perf: compile 87.0 ms (2 files) \| # perf: elaborate 245.8 ms · run 5.1 ms \| # perf: read 1.0 ms · parse 0.9 ms (21642 bytes, 12 signals) \| # perf: first-draw 14.6 ms` |
| 3 | Critério 3: o mesmo comando sem `VHDLSIM_PERF=1` imprime texto vazio | OK | `cat -A` → `smoke js => $`; rodada de controle listando todas as linhas mostra que o Run -All aconteceu (`Compile finished…`, `Waveform written…`) e nenhuma tem `perf:` |
| 4 | Critério 4: o retorno traz a tabela de tempos para `run 1 us` e `run 10 ms` | OK | `Retorno/Bloco_02/Fase_01.md:65-81` (duas tabelas, 4 cenários cada, todas as colunas pedidas) |
| 5 | Critério 5: o retorno traz `perf: gpu …` e `perf: drag …` no ambiente padrão e com `GALLIUM_DRIVER=d3d12` | OK | `Retorno/Bloco_02/Fase_01.md:90-94` (padrão) e `:100-104` (`d3d12`); ressalvas nos itens 20 a 23 |
| 6 | Pedido 1: `VHDLSIM_PERF=1` liga a medição e `api.windowInfo()` devolve `perf` | OK | `src/main/ipc/handlers.ts:100`; sonda no smoke: `"perf":true` com a variável e `"perf":false` sem ela |
| 7 | Pedido 1: campo `perf: boolean` em `WindowInfo` | NÃO PEDIDO | `src/shared/contract.ts:49` declara `perf?: boolean` (opcional), não `perf: boolean`. Desvio declarado no retorno (Pendência 1) e a causa confere: `src/main/app/window.ts:53-55` devolve `WindowInfo` sem `perf` e está fora de "Pode mexer". Em execução o campo sempre vem booleano (item 6) |
| 8 | Pedido 2: `perf: compile <ms> ms (<n> files)` pelo `log`, tipo `'info'` | OK | `src/main/ghdl/compile.ts:44,65,83`; teste `logs perf lines only with time measurement on` passou; smoke → `perf: compile 87.0 ms (2 files)` |
| 9 | Pedido 2: `perf: analyse-wrapper … · elaborate … · run …` | OK | `src/main/ghdl/simulate.ts:45-53,60,68,89-91,102`; smoke com force → `perf: analyse-wrapper 45.7 ms · elaborate 207.1 ms · run 4.3 ms`; sem force → `perf: elaborate 216.1 ms · run 4.4 ms` |
| 10 | Pedido 3: `services/perf.ts` com `perfEnabled`, `time`, `timeAsync`; `loadVcd` registra `read`/`parse`; primeira pintura registra `first-draw` | OK | `src/renderer/src/services/perf.ts:25,30,41`; `useSimulation.ts:49,117-125`; `Waveform.tsx:105-108`; smoke → `perf: read 1.0 ms · parse 0.3 ms (7461 bytes, 12 signals)` e `perf: first-draw 12.1 ms`, uma vez por carga |
| 11 | Pedido 4: `Waveform.tsx` conta renders, mede cada `drawWaves` e registra `perf: drag …` ao soltar o mouse | OK | `Waveform.tsx:47-49,97-103,130-142`; sonda → `perf: drag 120 moves · 121 renders · draw avg 0.3 ms · max 1.4 ms`; clique sem mover não gera linha. Diferença pequena: aqui saem 121 renders (o do `mousedown` entra na conta), o retorno anota 120 |
| 12 | Pedido 5: `perf: gpu <renderizador> · compositing <estado>` ao abrir, com `getGPUInfo('basic')` e `getGPUFeatureStatus()` | OK | `src/main/index.ts:13-30,35`; a linha apareceu nas 8 execuções com a medição ligada: `gpu unavailable (GPU access not allowed…) · compositing disabled_software` no padrão e `gpu unknown · compositing enabled` com `d3d12` |
| 13 | Premissa: com a medição desligada, nenhuma linha `perf:` e nenhum contador atualizado | OK | guardas em `perf.ts:31,42,58,76`, `simulate.ts:49`, `compile.ts:83`, `Waveform.tsx:49,98,131,133,139`, `useSimulation.ts:120`, `index.ts:35`; smoke sem a variável, com force e arrasto de 120 movimentos → `"perf":[]` |
| 14 | Escopo: só arquivos de "Pode mexer"; `package.json`, `src/renderer/src/app/` e comportamento de compilação/simulação intactos | OK | `git status --short`: 8 modificados e 2 novos, todos na lista; `git diff` de `compile.ts` e `simulate.ts` só acrescenta cronômetro e linha `perf:`; em `index.ts` só `logGpu` e o gancho em `openWindow` |
| 15 | Retorno: teste novo de integração e 3 testes de `perf.ts` | OK | `tests/main/ghdl.test.ts:59-77`; `tests/renderer/perf.test.ts:16,30,43`; `✓ tests/renderer/perf.test.ts (3 tests)`, `✓ logs perf lines only with time measurement on` |
| 16 | Documentação de código (Conferência da `documentador-codigo`): públicos novos com docstring, sem lógica alterada | OK | `perf.ts:1-5` e JSDoc em cada exportação (`:16,24,29,40,51,56,61,69,74`); `contract.ts:48,52`; `index.ts:9-12`; `compile.ts:32`; `simulate.ts:19-20`; comentários de porquê em `Waveform.tsx:45-46,104` e `useSimulation.ts:124` |
| 17 | Retorno: números da tabela de tempos | OK | refeito aqui, uma execução por cenário, mesma ordem de grandeza: padrão `counter_tb` 1 us → compile 85.4, elaborate 216.1, run 4.4, read 1.0, parse 0.3, first-draw 12.1; force 10 ms → analyse-wrapper 49.9, elaborate 211.5, run 1909.3, read 287.2, parse 1703.7, first-draw 66.1; `d3d12` force 10 ms → run 1856.8, read 281.4, parse 1602.6, first-draw 56.5 |
| 18 | Retorno (Pendência 5): `bytes` confere com o tamanho do arquivo | OK | `ls -l` do VCD em 4 cenários: 7461, 21642, 7600 e 77825276 bytes, iguais aos da linha `read` |
| 19 | Retorno (Pendência 7): erro `ENOENT … session-counter.json` não vem desta fase | OK | reproduzido nos smokes com `vsim counter`; a leitura está em `src/renderer/src/features/simulation/useSession.ts:23`, arquivo que não aparece em `git status` |
| 20 | Pedido 5 / Pendência 2: nome do renderizador (`llvmpipe` ou placa) | NÃO VERIFICÁVEL | neste ambiente `getGPUInfo` rejeita (padrão) ou volta sem nome (`d3d12`); a linha existe, mas não diz qual renderizador está em uso |
| 21 | Retorno: no arrasto com onda grande, `d3d12` "cerca de 12% mais rápido" e `max 90 ms` | NÃO VERIFICÁVEL | não se repetiu: aqui o relógio dos 120 movimentos foi 2547 ms no padrão e 3374 ms com `d3d12` (sinal contrário), com `draw avg 28.0 · max 47.0` e `avg 29.2 · max 53.1`. Uma execução de cada lado; a diferença entre ambientes está dentro do ruído |
| 22 | Retorno: sondagem à parte de `2d_canvas` e `rasterization` | NÃO VERIFICÁVEL | o código só registra `gpu_compositing` (`index.ts:29`); a sonda citada não está no repositório |
| 23 | Retorno (Pendências 3 e 6): arrasto com a mão e linha de GPU em `npm run dev` | NÃO VERIFICÁVEL | o smoke não move o mouse de verdade (aqui também foi sintético); `npm run dev` não foi rodado |
| 24 | Retorno: constante `PERF_ENV` e auxiliares `startPerf`, `lastMs`, `mark`, `sinceMark`, `formatMs`, `perfLog` | NÃO PEDIDO | `contract.ts:53`; `perf.ts:17,52,57,62,70,75`. Declarados no retorno, documentados e cobertos por teste; servem às linhas pedidas |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Item 7: `perf` ficou opcional no tipo. Para cumprir o pedido ao pé da letra, o planejador precisa liberar `src/main/app/window.ts` ou aceitar o campo opcional.
- Item 11: a sonda desta verificação conta 121 renders para 120 movimentos; o retorno anota 120. A conclusão "um render por movimento" se mantém.
- Item 21: a frase do retorno sobre o `d3d12` ser cerca de 12% mais rápido não deve servir de base para decisão; a conclusão que se sustenta é a outra ("a diferença de GPU não apareceu nos números").
- A linha `perf: gpu` cumpre o formato, mas não responde à pergunta do pedido (se o Mesa caiu em `llvmpipe`); o dado útil que ela traz é `compositing disabled_software` no padrão contra `enabled` com `d3d12`.

## Não verificado

- Nome do renderizador de vídeo: o Electron não o entrega neste ambiente e `glxinfo` não está instalado.
- Diferença de desempenho entre o ambiente padrão e `GALLIUM_DRIVER=d3d12`: uma execução por cenário não separa efeito de ruído; uso de CPU não é medido pela fase.
- Sondagem de `2d_canvas` e `rasterization`: feita fora do código entregue.
- Arrasto manual do cursor e a linha de GPU sob `npm run dev`: sem como mover o mouse pelo smoke; `npm run dev` não foi rodado.
