# Retorno · Bloco 04 · Fase 03

Status: implementada

## O que foi feito
- `src/shared/contract.ts`: tipo novo `CompileMode = 'all' | 'selected' | 'out-of-date'`; `compile(dir, files, std, mode?)` (padrão `'all'`); `CompileResult.compiled: string[]`; `MenuAction` troca `'compile'` por `'compile-selected'`, `'compile-out-of-date'` e `'compile-all'`; `FileAction` ganha `'compile'`.
- `src/main/ghdl/compileState.ts` (**novo**): registro em memória, por pasta de trabalho, da data de modificação de cada arquivo na última análise bem-sucedida (`markAnalysed`, `forgetAnalysed`, `analysedFiles`, `isOutOfDate`, `clearCompileState`, `fileMtime`).
- `src/main/ghdl/compile.ts`: `compileFiles(..., mode = 'all')`. `all` apaga a pasta e zera o registro; `selected` analisa só os arquivos recebidos; `out-of-date` ordena com `orderFiles` e analisa do primeiro alterado em diante, ou registra `Nothing to compile.`. Pasta inexistente = `all`. `bumpCompile` é chamado sempre que algo é analisado. As linhas `vcom <arquivo>`, o resumo e a linha `perf:` contam só os arquivos analisados.
- `src/main/project/files.ts`: `listProject` preenche `mtimeMs` de cada arquivo.
- `src/shared/project.ts`: `ProjectFile.mtimeMs` (ver Pendências: ficou opcional).
- `src/main/ipc/handlers.ts`: repassa `mode`. `src/main/ipc/dialogs.ts`: item `Compile` no menu de contexto do arquivo.
- `src/shared/menu.ts`: menu Compile com `Compile Selected`, `Compile Out-of-Date` (`CmdOrCtrl+B`) e `Compile All` (`CmdOrCtrl+Shift+B`).
- `src/renderer/src/features/simulation/useSimulation.ts`: `compile(mode, selected?)`; o estado por arquivo passa a guardar o resultado e a data de modificação com que foi compilado, e `status` é calculado (inclui `stale`); diagnósticos e estados dos arquivos não analisados são mantidos; a compilação automática antes de simular usa `'out-of-date'` e também dispara quando há arquivo `stale`.
- `src/renderer/src/features/project/ProjectPanel.tsx`: `FileStatus` ganha `'stale'`, mostrado como `?`.
- `src/renderer/src/features/project/LibraryPanel.tsx` (**arquivo a mais**, vizinho na pasta permitida): rótulo de `stale` na tabela `STATUS_LABEL`, exigido pelo tipo.
- `src/renderer/src/features/transcript/commands.ts`: `vcom` → `out-of-date`, `vcom -all` → `all`, `vcom <arquivo>` → `selected` (aceita aspas ou chaves; outra opção com `-` dá erro de uso). `help.ts`: as três formas.
- `src/renderer/src/app/App.tsx`: ações de menu novas (Compile Selected age sobre a aba ativa do editor e fica desabilitada sem aba de arquivo), item `Compile` do menu de contexto, comando `vcom <arquivo>` resolvido pelo nome relativo do painel.
- `src/renderer/src/app/Toolbar.tsx`: botão `Compile` (o que mudou) e segundo botão `Compile All`. `styles.css`: cor de `.st.stale`.
- `README.md`: tabela de comandos com as três formas de `vcom`.
- Testes: `tests/main/ghdl.test.ts` (bloco `compile modes`, 7 testes), `tests/main/files.test.ts` (`mtimeMs`), `tests/renderer/commands.test.ts` (três formas de `vcom`), `tests/shared/menu.test.ts` (ações e atalhos novos), `tests/ui/compile-modes.ui.mjs` (**roteiro novo**), `tests/ui/compile-shortcut.ui.mjs` (só o comentário de cabeçalho).

Duas decisões além do texto do pedido, ambas para a simulação não quebrar:
- **`selected` invalida os arquivos posteriores.** Medido no GHDL 5.0.1: reanalisar só `counter.vhd` deixa o testbench obsoleto e a elaboração falha (`architecture "sim" of "counter_tb" is obsoleted by entity "counter"`). Por isso, depois de um `selected`, os arquivos já registrados que vêm depois na ordem de compilação saem do registro; a compilação automática antes de simular (`out-of-date`) os refaz. Na interface, depois de um `selected` a próxima simulação sempre confere de novo.
- **Primeiro `out-of-date` da sessão apaga a pasta.** Se a pasta de trabalho existe mas nada foi analisado nela nesta sessão do app, `out-of-date` se comporta como `all`. Sem isso, uma biblioteca deixada por outra sessão era reaproveitada (visto no roteiro `compile-shortcut`: 2 avisos `-Wlibrary` porque a cópia do exemplo trazia uma `.vhdlsim/` antiga). Bate com a premissa "a primeira compilação depois de abrir é completa".

## Documentação de código (se `etapas.documentar_codigo`)
- `compileState.ts` (cabeçalho e todas as funções), `compile.ts` (cabeçalho e `compileFiles`), `files.ts` (`listProject`, `mtimeOrZero`), `contract.ts` (`CompileMode`, `compile`, `compiled`), `project.ts` (`mtimeMs`), `useSimulation.ts` (`CompiledFile`, `status`, `compile`), `ProjectPanel.tsx` (`FileStatus`), `Toolbar.tsx` (props novas), `commands.ts` (variante `selected`), `compile-modes.ui.mjs` (cabeçalho) · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `CompileMode` (`contract.ts`) · Valores controlados: `'all' | 'selected' | 'out-of-date'` · Origem única de: o modo de compilação, usado pelo contrato, por `compileFiles`, por `useSimulation.compile` e pelo `Command` de `vcom`.
- Estrutura: `CompileResult` (`contract.ts`) · Chaves: `ok`, `diagnostics`, `failed`, `compiled` (nova: caminhos absolutos dos arquivos analisados, na ordem de compilação; inclui os que falharam).
- Estrutura: registro de `compileState.ts` · `Map<pasta de trabalho, Map<caminho absoluto, mtimeMs>>`, só em memória · Origem única de: "este arquivo está analisado nesta pasta". Zerado quando a pasta é apagada; a entrada do arquivo some quando a análise falha.
- Estrutura: `ProjectFile.mtimeMs` (`project.ts`) · número, ms desde a época · Origem única: `statSync` em `listProject`.
- Estrutura: `CompiledFile` (`useSimulation.ts`, estado de tela, não salvo) · Chaves: `result` (`'ok' | 'warning' | 'error'`), `mtimeMs` (o do arquivo quando foi compilado).
- Estrutura: `FileStatus` (`ProjectPanel.tsx`) · Valores controlados: `'ok' | 'error' | 'warning' | 'stale' | 'none'`. `stale` e `none` **não são gravados**: `none` = arquivo sem `CompiledFile`; `stale` = `mtimeMs` da lista de arquivos diferente do de `CompiledFile`. Cobre o salvamento pelo editor (que já relê a lista) e a mudança feita fora do app (vista no `refresh`).
- Estrutura: `MenuAction` · valores novos `'compile-selected'`, `'compile-out-of-date'`, `'compile-all'` (o antigo `'compile'` foi renomeado para `'compile-all'`). `FileAction` · valor novo `'compile'`.
- Estrutura: `Command` de `vcom` (`commands.ts`) · `{ kind: 'compile', mode: 'out-of-date' | 'all' }` ou `{ kind: 'compile', mode: 'selected', file }` (`file` como digitado, relativo à pasta do projeto).

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), com o Node do nvm e GHDL 5.0.1.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa com o GHDL | passou | `npm run typecheck` → sem erros, saída 0 · `npm test` → `Test Files 27 passed (27)`, `Tests 214 passed (214)`; os testes de integração com o GHDL rodaram (`GHDL integration (14)` não foi pulado) |
| 2 | Teste: `out-of-date` sem mudanças devolve `compiled` vazio e `ok: true` | passou | `tests/main/ghdl.test.ts` › `analyses nothing in out-of-date mode when no file changed` (confere também o log `Nothing to compile.`) → passou em `npm test` |
| 3 | Teste: alterado só `counter_tb.vhd`, `out-of-date` devolve só o testbench | passou | `tests/main/ghdl.test.ts` › `analyses only the testbench in out-of-date mode when only it changed` → `compiled` = `[counter_tb.vhd]`, uma linha `vcom`, resumo `1 file(s)` |
| 4 | Teste: `selected` com um arquivo não apaga os resultados dos outros; a simulação segue funcionando | passou | `tests/main/ghdl.test.ts` › `keeps the results of the other files in selected mode` (um arquivo marcador na pasta de trabalho continua lá e `simulate` de `counter_tb` dá `ok`) e › `makes the files after a selected one out of date...` (selecionado o `counter.vhd`, o `out-of-date` seguinte refaz o testbench e a simulação dá `ok`) |
| 5 | `parseCommand('vcom -all')` e `parseCommand('vcom counter.vhd')` devolvem `all` e `selected`; `help.ts` e `README.md` citam as três formas | passou | `tests/renderer/commands.test.ts` › `parses the three forms of vcom` → passou · `help.ts` linhas `vcom`, `vcom -all`, `vcom <file.vhd>` · `README.md` linhas `vcom`, `vcom -all`, `vcom counter.vhd` da tabela de comandos |
| 6 | Roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura de tela | passou | `npm run test:ui` → `ui-test: all 17 passed` (inclui `ok compile-modes` e `ok compile-shortcut`) · captura: `out/ui-shots/compile-modes.png` (painel com `counter.vhd ✓` e `counter_tb.vhd ?`, botões `Compile` e `Compile All`, Transcript com `Nothing to compile.` e duas compilações de `1 file(s)`) |

O roteiro `compile-modes` confere: os dois botões da barra; `Compile All` compila 2 arquivos; `Compile` em seguida não compila nada; testbench alterado no disco + Refresh mostra `?`; `vcom` recompila só o testbench; `vcom counter.vhd` compila 1 arquivo; o menu Compile lista `Compile Selected`, `Compile Out-of-Date` (Ctrl+B) e `Compile All` (Ctrl+Shift+B).

Não testado:
- Item `Compile` do menu de contexto do arquivo e item de menu `Compile Selected` clicados na interface: o menu de contexto é nativo e os roteiros não o alcançam; o caminho de código que eles chamam (`sim.compile('selected', caminho)`) é o mesmo exercitado por `vcom counter.vhd`.
- `stale` depois de salvar pelo editor: os roteiros não digitam no Monaco. O mecanismo é o mesmo do caso testado (a lista de arquivos é relida depois de salvar e o `mtimeMs` muda).
- Menu nativo do macOS.

## Pendências / dúvidas
- **`ProjectFile.mtimeMs` ficou opcional (`mtimeMs?: number`), não `mtimeMs: number` como o pedido escreve.** Com o campo obrigatório, `classifyFiles` em `src/shared/vhdl/classify.ts` (fora de "Pode mexer") deixa de compilar, porque monta `ProjectFile` sem ele. `listProject` sempre o preenche. Para torná-lo obrigatório é preciso liberar `classify.ts` (ou separar o tipo que `classifyFiles` devolve).
- Depois de `Compile Selected` em um arquivo de design, os arquivos posteriores ficam obsoletos no GHDL mas continuam com `✓` no painel até a próxima compilação (o renderer não sabe quais o main invalidou). A simulação não é afetada, porque recompila antes.
- "Posterior na ordem" segue `orderFiles` (pacote, entidade com portas, testbench). Dois arquivos de design do mesmo nível em que um instancia o outro dependem da ordem da lista, como já acontecia na premissa do `out-of-date`.
- Na captura, com a janela em 1440 px, o texto `Now: 0 ns` da barra de ferramentas quebra em duas linhas por causa do botão a mais.
- Manual de uso (`_docs/`) e `docs/arquitetura.md` não foram tocados (fora do escopo): o menu Compile, os atalhos (`Ctrl+B` agora compila só o que mudou; `Ctrl+Shift+B` compila tudo), o `?` do painel e as formas de `vcom` mudaram para quem usa.
- `examples/counter/.vhdlsim/` existe na máquina (ignorada pelo git) e é copiada para os projetos temporários dos roteiros de interface; não mexi nela.
