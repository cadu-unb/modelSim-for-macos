# Verificação · Bloco 04 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 22 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil, em 2026-12-24, GHDL 5.0.1. As mudanças das Fases 01 a 04 ainda estão no mesmo working tree (sem commit); os itens abaixo tratam só do que é da Fase 05. "Smoke extra" = execução minha do app em tela virtual sobre um projeto temporário em `/tmp` (entidade `two` com as arquiteturas `pass` e `inv`, mais o pacote `pk`), apagado ao final.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` saída 0 e `npm test` passa com o GHDL | OK | `typecheck exit=0`; `npm test` → `Test Files 30 passed (30)`, `Tests 236 passed (236)`, `test exit=0`; integração executada, não pulada (`GHDL integration (14)`, `architecture choice (GHDL integration) (3)`) |
| 2 | Critério 2: teste de `parseLibraryListing` com a saída do checklist; integração de `listLibrary` em `examples/counter` compilado | OK | `tests/main/library.test.ts:10-17` (as três unidades, `of: 'counter'`), `:34-52` (`counter`, `rtl of counter`, `counter_tb`, `sim of counter_tb`, 4 unidades; lista vazia antes de compilar) ✓ `library.test.ts (5 tests)` |
| 3 | Critério 3: integração com entidade de duas arquiteturas; ondas diferentes; trocar de arquitetura elabora de novo | OK | `tests/main/ghdl.test.ts:191-259`: `q` = `0` em `pass` e `1` em `inv` (`:224-236`); `mtime` do executável igual quando só o tempo muda e diferente depois de trocar de arquitetura (`:238-246`) ✓ os três testes verdes |
| 4 | Critério 4: `parseCommand` de `vsim -t ps work.counter_tb(sim)` e `vsim -t xyz tb`; `parseTime('100', 'ps')` e `parseTime('100')` | OK | `tests/renderer/commands.test.ts:15` e `:18`; `tests/shared/time.test.ts:6` (`100e6` fs) e `:12` (`100e3` fs) ✓ `commands.test.ts (11 tests)`, `time.test.ts (4 tests)` |
| 5 | Critério 5: roteiro `start-simulation`: menu abre o diálogo com `work`, `counter_tb`/`sim` e o texto da resolução; OK com `us` e `run 2` chega a 2 us | OK | `tests/ui/start-simulation.ui.mjs`; `npm run test:ui` → `ok start-simulation`: `menu[0]` = `Start Simulation…`, `libraries: ["work"]`, `entity+sel:counter_tb, architecture+sel:sim`, `resolution: "1 fs (fixed by this GHDL build)"`, `> vsim -t us work.counter_tb(sim)`, `Now: 0 ns` depois do OK, `Now: 2 us` depois de `run 2` |
| 6 | Critério 6: `npm run test:ui` passa com todos; captura no retorno; `help.ts` e `README.md` citam `vsim -t` e a resolução fixa | OK | `ui-test: all 19 passed`, `ui exit=0`; `out/ui-shots/start-simulation.png` regerado (112413 bytes, 10:55) e aberto: bate com a descrição do retorno; `help.ts:7-10,30`; `README.md:105,143` |
| 7 | Pedido 1: `listLibrary(dir, std)` no contrato e nos handlers; `LibraryUnit`; `library.ts` com função pura; pasta inexistente devolve lista vazia | OK | `contract.ts:85-89,148,191`; `handlers.ts:12,110`; `library.ts:19-29,35-44`; teste `gives an empty list before anything is compiled` ✓ |
| 8 | Pedido 2: `arch` em `simulate`, repassado ao `ghdl -e`; `<top>-<arch>.sim` / `.vcd`; chave de elaboração; `entity work.<top>(<arch>)` no testbench de force | OK | `contract.ts:146`; `simulate.ts:33,45-48,62,79-80`; `buildCache.ts:23-25`; `forceWrapper.ts:161,225`; `handlers.ts:111-123`; smoke extra: `two-pass.sim`, `two-pass.vcd`, `two-inv.sim`, `two-inv.vcd` em `work-08` |
| 9 | Pedido 3: diálogo aberto pelo menu e por botão ao lado do `Top` | OK | `menu.ts:62`; `contract.ts:24`; `Toolbar.tsx:70`; `App.tsx:643,706,817-831`; roteiro (menu e botão `Simulate…`, verificação `again`) |
| 10 | Pedido 3: Library com `work`, pasta e padrão VHDL | OK | `StartSimulationDialog.tsx:103-116`; roteiro: `where` = `…/.vhdlsim/work-08` + `VHDL-2008` |
| 11 | Pedido 3: árvore de entidades com arquiteturas; Top atual marcado; uma arquitetura já escolhida; várias: a última | OK | `StartSimulationDialog.tsx:65-76,121-137`; smoke extra: `entity+sel two`, `architecture pass`, `architecture+sel inv` ao abrir; depois do OK com `pass`, reabrir mostra `pass` marcada |
| 12 | Pedido 3: pacotes em seção separada, sem poder ser escolhidos | OK | `StartSimulationDialog.tsx:138-144` (sem `onClick`); smoke extra: `Packages (cannot be simulated)` + `package+disabled pk`; clicar no pacote não muda a seleção |
| 13 | Pedido 3: Resolution fixa com dica; Default time unit `fs ps ns us ms` | OK | `StartSimulationDialog.tsx:13-14,155-169`; roteiro: `resolutionHint` e `unitChoices: fs,ps,ns,us,ms` |
| 14 | Pedido 3: biblioteca vazia ou desatualizada mostra aviso e botão `Compile`, que compila e recarrega | OK | `StartSimulationDialog.tsx:78-86,146-153`; roteiro: `The work library is out of date.` e lista sem aviso depois do Compile; smoke extra: `The work library is empty.` com OK desabilitado, lista preenchida depois do Compile |
| 15 | Pedido 3: `OK` define Top, arquitetura e unidade, zera o tempo sem executar; `Cancel` não muda nada | OK | `App.tsx:185-188,477-490,829`; smoke extra: com `Now: 3 ns`, Cancel mantém `Now: 3 ns` / `Top: two(pass)`; OK com `inv` e `ps` → `Now: 0 ns`, `Top: two(inv)` |
| 16 | Pedido 4: `arch` e `timeUnit` guardados por projeto e por Top na sessão, opcionais; sessões antigas válidas; barra de status `Top: <entidade>(<arquitetura>)` | OK | `session.ts:23-26,67-76` (`SESSION_VERSION` 3); `useSession.ts:63-125`; `StatusBar.tsx:26`; `tests/renderer/simulation.test.ts:109-117` ✓; smoke extra: `session-two.json` com `"arch": "inv"`, `"timeUnit": "ps"` |
| 17 | Pedido 5: `vsim [-t <unidade>] [work.]<entidade>[(<arquitetura>)]`; `-t` inválido é erro | OK | `commands.ts:172-191`; smoke extra: `# vsim: invalid time unit "xyz" (use fs, ps, ns, us, ms).` |
| 18 | Pedido 6: unidade padrão em `parseTime` e `parseForce` por parâmetro opcional com padrão `ns`; aplicada em `run`, no campo de tempo e em `force` | OK | `time.ts:13-21,38-41`; `force.ts:29-33`; `useSimulation.ts:229,290`; `App.tsx:582`; `tests/shared/force.test.ts` (casos `us` e `ps`) ✓; smoke extra com `ps`: `force d 1 500` gravado com `t: 500000` fs e `run 1500` → `Now: 1.5 ns` |
| 19 | Pedido 6: campo de tempo da barra de ferramentas usa a unidade padrão | NÃO VERIFICÁVEL | nenhum roteiro digita no campo sem unidade e clica em Run. Lido no código: `useSimulation.ts:229` (`parseTime(runLength, d.timeUnit)`) |
| 20 | Retorno: `vsim <entidade>` sem `-t` e sem arquitetura não mexe nos dois valores | OK | `App.tsx:480-482`; `useSession.ts:65-70`; smoke extra: `vsim two` depois de `two(inv)` mantém `Top: two(inv)` |
| 21 | Retorno: `listLibrary` retira as unidades do testbench de force (`vhdlsim_force`) | OK | `library.ts:42-43` (lido; não executado na interface) |
| 22 | Retorno: `Now:` da barra de ferramentas fixo à direita, cobrindo o que não cabe (`Open VCD` escondido a 1440 px) | NÃO PEDIDO | `styles.css:96-97`; visto na captura (1440 px: depois de `Restart` vem direto `Now: 2 us`). Declarado no retorno; muda o layout da barra |
| 23 | Retorno: confirmar o diálogo sem trocar de Top limpa a lista da onda | NÃO PEDIDO | `App.tsx:185-188` (`selectTop` → `resetRun` → `session.setWaves([])`, `useSimulation.ts:112-117`); smoke extra: `"waves": []` na sessão depois do OK. Comportamento antigo do `vsim`, agora alcançado por um botão novo; declarado no retorno |
| 24 | Escopo: `compile.ts`, janela de ondas e formato do VCD sem mudança desta fase; `examples/` intacto | OK | `compile.ts` sem nenhuma ocorrência de `arch`, `listLibrary` ou `parseLibraryListing` (o diff dele é das fases anteriores); `git status --short examples` vazio depois do `test:ui` e do smoke extra; arquivos novos da fase batem com `git status` (`library.ts`, `StartSimulationDialog.tsx`, `library.test.ts`, `time.test.ts`, `start-simulation.ui.mjs`) |
| 25 | Documentação de código (cabeçalho de módulo, JSDoc nos públicos novos, sem TODO) | OK | `library.ts:1-4,12,15-18,31-34`; `StartSimulationDialog.tsx:1-5,12,16,19-38,45-48`; `time.ts:19,36`; `force.ts:26`; `simulate.ts:20-21`; `buildCache.ts:20`; `forceWrapper.ts:158`; `session.ts:23-29,63-66`; `useSession.ts:58-62`; `commands.ts:173-176,196-198`; `StatusBar.tsx:9`; `start-simulation.ui.mjs:1-9`; grep de `TODO`/`FIXME` sem resultado |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Item 22: o `Now:` fixo à direita esconde o botão `Open VCD` em janelas de 1440 px. Decisão de layout que pede aceite do usuário.
- Item 23: `OK` do diálogo no mesmo Top apaga a lista de sinais da onda (volta ao padrão na execução seguinte). O pedido fala só em "zera o tempo de simulação"; perder a lista ao reabrir o diálogo para trocar a unidade pode surpreender. Pede aceite do usuário.
- "Depende de": a árvore do diálogo não reaproveita o componente da aba Library (`LibraryPanel.tsx` fica fora de "Pode mexer"); só as classes de estilo. Declarado no retorno; o pedido condiciona o reaproveitamento, não o exige como critério.
- Lacuna de roteiro: o roteiro `start-simulation` só cobre entidade com uma arquitetura e sem pacotes; várias arquiteturas, pacotes, Cancel e "OK zera o tempo depois de uma execução" foram conferidos só no smoke extra desta verificação, que não fica no repositório.
- Observação: a unidade padrão não vale para `examine -time` nem para `wave zoom range` (continuam em ns); declarado no retorno e fora da lista do pedido.
- Observação: `-t` aceita só a unidade (`ps`), não `10ps`; coerente com o pedido.
- Observação: o campo de tempo da barra continua mostrando `100 ns` depois de escolher `us` (o valor tem unidade explícita, então nada muda no resultado).
- Pendência para o fim do bloco: `src/renderer/src` está em `usuario.cobre`; o diálogo, `vsim -t` e a arquitetura pedem a `documentador-manual`. `docs/arquitetura.md` não cita `listLibrary`.

## Não verificado

- Campo de tempo da barra de ferramentas com valor sem unidade (item 19): nenhum roteiro cobre; só leitura de código.
- Filtro de `vhdlsim_force` na lista (item 21): conferido só no código.
- Menu nativo do macOS: ambiente é WSL.
