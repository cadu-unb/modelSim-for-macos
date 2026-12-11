# Verificação · Bloco 02 · Fase 03

Veredito: APROVADO
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Comandos rodados dentro do Ubuntu (embrulho `wsl.exe` do perfil), `ghdl` em `/usr/bin/ghdl`. Além dos testes do repositório, o verificador rodou uma **sonda própria**: um teste do vitest escrito em pasta temporária fora do repositório (`/tmp/verif-b02f03-*`, removida ao final), que chama `compileFiles` e `simulate` reais sobre uma cópia de `examples/counter`, com `VHDLSIM_PERF=1`, e anota para cada chamada se a data de `<top>.sim` mudou, o fim do VCD, as linhas `vsim`/`run` e a linha `perf:`. As linhas `sonda Xn` abaixo vêm dela.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` com saída 0 e `npm test` passa com o GHDL, sem pular integração | OK | `typecheck exit=0`; `Test Files 18 passed (18)`, `Tests 101 passed (101)`, `test exit=0`; `GHDL integration (7)` e `force integration (GHDL) (1)` executaram, nenhum `↓` (pulado) na saída detalhada |
| 2 | Critério 2: teste com duas chamadas de `simulate` para o mesmo top, tempos diferentes, data de `<top>.sim` inalterada na segunda, as duas `ok: true` | OK | `tests/main/ghdl.test.ts:79-89` (100 ns e 200 ns; `:85-87`); `✓ GHDL integration > does not elaborate again when only the stop time changes` |
| 3 | Critério 3: teste em que, depois de novo `compileFiles`, o `simulate` seguinte altera a data de `<top>.sim` | OK | `tests/main/ghdl.test.ts:91-99`; `✓ GHDL integration > elaborates again after a new compilation` |
| 4 | Critério 4: teste unitário, sem GHDL, de que `elaborationKey` muda com o texto do testbench de force e com `bumpCompile` | OK | `tests/main/buildCache.test.ts:10-13` e `:19-28` (só importa `buildCache`, l.2); `✓ changes the key when the force testbench text changes`, `✓ changes the key of a work directory when bumpCompile is called for it`; 5 de 5 passam |
| 5 | Pedido 1: `buildCache.ts` com registro em memória por pasta de trabalho e as quatro funções | OK | `src/main/ghdl/buildCache.ts:7`, `:9` (dois `Map`, sem acesso a disco), `:14`, `:22`, `:28`, `:33` |
| 6 | Pedido 1: chave formada por carimbo, nome da unidade e texto do testbench de force (ou vazio) | OK | `buildCache.ts:24` (`[carimbo ?? 0, unit, wrapperSrc ?? ''].join('\0')`) |
| 7 | Pedido 1: `compileFiles` chama `bumpCompile(wd)` a cada compilação | OK | `src/main/ghdl/compile.ts:41-45` (logo depois do `rmSync`/`mkdirSync`, antes de qualquer análise; vale também para compilação que falha) |
| 8 | Pedido 2: com `isElaborated` verdadeiro e `<top>.sim` presente, pula a análise do testbench de force e a elaboração; senão faz como antes e marca depois da elaboração bem-sucedida | OK | `src/main/ghdl/simulate.ts:57-79` (condição l.61, `markElaborated` l.78 só depois do `e.code !== 0` da l.74) |
| 9 | Funciona: só o tempo muda → executável reaproveitado e resultado certo | OK | sonda A1 `exeChanged=true end=100ns perf="elaborate · run"`; A2 (250 ns) `exeChanged=false end=250ns perf="run"`; A3 (50 ns) `exeChanged=false end=50ns` |
| 10 | Funciona: `<top>.sim` apagado → elabora de novo | OK | sonda B `ok=true exeChanged=true perf="elaborate · run"` |
| 11 | Premissa: a chave é por pasta; compilar em outro padrão VHDL não invalida a pasta do primeiro | OK | sonda C1 (93c, primeira) `exeChanged=true`; C2 (08, depois de compilar 93c) `exeChanged=false`; C3 (93c, 120 ns) `exeChanged=false end=120ns` |
| 12 | Premissa: mudar o `force` muda a chave; mesmo `force` reaproveita (caminho que o relatório declara sem teste de integração) | OK | sonda D2 (force w1) `perf="analyse-wrapper · elaborate · run" scope=vhdlsim_force`; D3 (mesmo w1, 200 ns) `exeChanged=false end=200ns perf="run" scope=vhdlsim_force`; D4 (w2) `exeChanged=true`, com `analyse-wrapper` |
| 13 | Funciona: tirar o `force` ou trocar de top não reaproveita executável errado | OK | sonda D5 (sem force, depois de force) `exeChanged=true scope=counter`; D6 (outro top) e D7 (volta ao anterior) `exeChanged=true` com o `scope` certo em cada um |
| 14 | Funciona: compilação com erro não deixa executável antigo ser usado | OK | sonda F: `compile ok=false`, depois `simulate` → `ok=false`, `** Error: elaboration of counter_tb failed.` |
| 15 | Relatório (pendência 3): elaboração que falha depois de uma bem-sucedida mantém o registro anterior, sem dano observado | OK | sonda E1 (top inexistente) `ok=false`, `exeChanged=false`; E2 (top anterior) `ok=true exeChanged=false perf="run"`, VCD do top certo (`scope=counter`) |
| 16 | Pedido 3: mensagens `vsim work.<top>` e `run …` iguais, com e sem reaproveitamento | OK | `simulate.ts:44`, `:83` (fora do `if`, sem alteração no `git diff`); sonda A1 e A2: `["vsim work.counter_tb","run 100 ns"]` e `["vsim work.counter_tb","run 250 ns"]`; `ghdl.test.ts:88` |
| 17 | Relatório: com `PERF_ENV`, a linha `perf:` de uma simulação que reaproveita traz só `run` | OK | sonda A2/A3/C2/D3: `perf: run N ms`; o teste da Fase 01 (`ghdl.test.ts:59-77`) segue passando porque compila antes de simular |
| 18 | Escopo: só `buildCache.ts`, `simulate.ts`, `compile.ts`, `ghdl.test.ts` e `tests/main/buildCache.test.ts`; `forceWrapper.ts`, `process.ts`, `src/shared/`, `src/renderer/` e IPC intactos nesta fase | OK | datas de modificação: os cinco arquivos em 21:37 (relatório 21:38); `forceWrapper.ts` e `process.ts` em 19:14 e fora do `git status`; `contract.ts`, `handlers.ts`, `index.ts`, `useSimulation.ts` em 21:15-21:17 (Fase 01) e `Waveform.tsx`, `SignalList.tsx`, `waveView.ts` em 21:29-21:30 (Fase 02). As linhas de `PERF_ENV`/`endStep` no `git diff` de `compile.ts` e `simulate.ts` estão declaradas em `Retorno/Bloco_02/Fase_01.md:9-10`. `grep` em `src`: `buildCache` só é usado por `compile.ts:7` e `simulate.ts:8` |
| 19 | Documentação de código do que foi tocado | OK | cabeçalho `buildCache.ts:1-4`; JSDoc nas quatro funções exportadas (`:13`, `:18-21`, `:27`, `:32`) e nos dois mapas (`:6`, `:8`); JSDoc de `simulate` atualizado (`simulate.ts:20`); comentários de porquê em `simulate.ts:59-60`, `compile.ts:44`, `buildCache.ts:10`, `:23`. Sem TODO, código comentado ou comentário de histórico |

Depois da sonda: `git status --short` com as mesmas 17 entradas de antes, `git status --short examples` vazio, nenhum processo do `ghdl` ou `.sim` aberto, pasta temporária removida.

## Falhas e lacunas
- Nenhuma falha.
- Observação sem marca (declarada no relatório): no teste do critério 2 a primeira das duas chamadas já reaproveita o executável deixado por um teste anterior do mesmo `describe`; o critério, como escrito, é cumprido, e a sequência "primeira elabora, segunda não" foi confirmada pela sonda (item 9).
- Observação sem marca: o reaproveitamento com `force` e o caso do executável apagado não têm teste no repositório (não estavam no checklist); a sonda os confirmou (itens 10 e 12), mas nada os protege de regressão.
- Observação sem marca: o formato da linha `perf:` descrito na Fase 01 (`elaborate … · run …`) passa a ter a variante só com `run`; consequência direta do pedido e declarada no relatório.

## Não verificado
- O caminho pelo app (`npm run dev` / IPC) não foi exercitado. `src/main/ipc/handlers.ts:82` e `:95` chamam as mesmas `compileFiles` e `simulate` conferidas acima, e a fase não toca a interface nem o contrato.
- Registro que some ao reabrir o app (premissa "em memória"): conferido só por leitura (`buildCache.ts:7-11`, variáveis de módulo), não reiniciando o app.
