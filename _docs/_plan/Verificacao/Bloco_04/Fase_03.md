# Verificação · Bloco 04 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 21 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 2

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil, em 2026-12-24. As mudanças das Fases 01 e 02 ainda estão no mesmo working tree (sem commit); os itens abaixo tratam só do que é da Fase 03.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` saída 0 e `npm test` passa com o GHDL | OK | `typecheck exit=0`; `npm test` → `Test Files 27 passed (27)`, `Tests 214 passed (214)`, `test exit=0`; `tests/main/ghdl.test.ts (15 tests)` com `GHDL integration (14)` executado, não pulado |
| 2 | Critério 2: teste `'out-of-date'` sem mudanças devolve `compiled` vazio e `ok: true` | OK | `tests/main/ghdl.test.ts:111-119` (`toEqual({ ok: true, diagnostics: [], failed: [], compiled: [] })` e log `Nothing to compile.`) ✓ |
| 3 | Critério 3: alterado só `counter_tb.vhd`, `'out-of-date'` devolve só o testbench | OK | `tests/main/ghdl.test.ts:121-129` (`compiled` = `[tb]`, uma linha `vcom`, resumo `1 file(s)`) ✓ |
| 4 | Critério 4: `'selected'` com um arquivo não apaga os resultados dos outros; a simulação do testbench segue funcionando | OK | `tests/main/ghdl.test.ts:138-148` (marcador na pasta de trabalho continua; `simulate(counter_tb)` → `ok`) e `:150-157` ✓ |
| 5 | Critério 5: `parseCommand('vcom -all')` → `all`, `parseCommand('vcom counter.vhd')` → `selected`; `help.ts` e `README.md` citam as três formas | OK | `tests/renderer/commands.test.ts:14-20` ✓ (`commands.test.ts (6 tests)`); `help.ts:4-6`; `README.md:102-104` |
| 6 | Critério 6: roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura no retorno | OK | `tests/ui/compile-modes.ui.mjs` (novo, `git status` `??`); `npm run test:ui` → `ui-test: all 17 passed`, `ui exit=0` (`ok compile-modes`, `ok compile-shortcut`); `out/ui-shots/compile-modes.png` regerado (137811 bytes, 10:17) e aberto: `counter.vhd ✓`, `counter_tb.vhd ?`, botões `Compile` e `Compile All`, Transcript com `Nothing to compile.` e duas compilações de `1 file(s)`; o retorno referencia a captura |
| 7 | Pedido 1: `compile` com quarto parâmetro opcional `mode` (padrão `'all'`); `CompileResult.compiled: string[]` | OK | `src/shared/contract.ts:41,73,131`; `src/main/ipc/handlers.ts:108`; `src/main/ghdl/compile.ts:48` (`mode: CompileMode = 'all'`) |
| 8 | Pedido 2: `all` apaga e analisa tudo; `selected` não apaga e analisa só os recebidos; `out-of-date` ordena com `orderFiles` e analisa do primeiro alterado em diante, ou registra `Nothing to compile.` | OK | `compile.ts:55-70`; testes `ghdl.test.ts:111-157` ✓; roteiro: `all` 2 arquivos, `nothing: []`, `outOfDate` só `vcom counter_tb.vhd` com `1 file(s)` |
| 9 | Pedido 2: "alterado" = data de modificação diferente da última análise bem-sucedida, ou nunca analisado; registro em memória em `compileState.ts`, zerado quando a pasta é apagada | OK | `src/main/ghdl/compileState.ts:8,40-43,46-48`; `compile.ts:56-60` (`clearCompileState` junto do `rmSync`), `:90,94` (marca no sucesso, esquece na falha) |
| 10 | Pedido 2: sem pasta de trabalho, qualquer modo se comporta como `'all'` | OK | `compile.ts:55` (`!existsSync(wd)`); `ghdl.test.ts:171-177` ✓. Ressalva: o teste só exercita `out-of-date`; em `selected` o main só tem o arquivo recebido, então analisa só ele (o `out-of-date` seguinte refaz os demais) |
| 11 | Pedido 2: linhas `vcom <arquivo>` e resumo contam só os analisados | OK | `compile.ts:110-126`; `ghdl.test.ts:126-127` ✓; roteiro: `Compile finished: 1 file(s)` |
| 12 | Dependência: cada análise chama `bumpCompile` | OK | `compile.ts:72` (depois do retorno antecipado de `Nothing to compile.`); `ghdl.test.ts:91` (`elaborates again after a new compilation`) ✓ |
| 13 | Pedido 3: `FileStatus` ganha `'stale'`, mostrado como `?`; `refresh` detecta mudança feita fora do app | OK | `ProjectPanel.tsx:6,24`; `useSimulation.ts:76-83`; `styles.css:144`; roteiro: testbench regravado no disco + Refresh → `"counter_tb.vhd":"stale?"`, e volta a `ok✓` depois de `vcom` |
| 14 | Pedido 3: arquivo fica `stale` quando é salvo pelo editor depois de compilado | NÃO VERIFICÁVEL | os roteiros não digitam no Monaco. Lido no código: salvar relê a lista (`App.tsx:91-96`, `project.refresh()`), e `status` compara o `mtimeMs` novo com o da compilação (`useSimulation.ts:80`); é o mesmo mecanismo do item 13 |
| 15 | Pedido 3: `ProjectFile` ganha `mtimeMs`, preenchido em `files.ts` | OK | `src/main/project/files.ts:44-57`; `tests/main/files.test.ts:22-31` ✓ (`files.test.ts (2 tests)`). Ressalva: o tipo ficou `mtimeMs?: number` (`src/shared/project.ts:44`), não `mtimeMs: number` como o pedido escreve; divergência declarada no retorno (ver Falhas e lacunas) |
| 16 | Pedido 4: menu Compile com `Compile Selected`, `Compile Out-of-Date` (`CmdOrCtrl+B`) e `Compile All` (`CmdOrCtrl+Shift+B`); valores em `MenuAction` | OK | `src/shared/menu.ts:52-57`; `contract.ts:21-23`; `tests/shared/menu.test.ts (14 tests)` ✓; roteiro: `"menu":["Compile Selected","Compile Out-of-DateCtrl+B","Compile AllCtrl+Shift+B"]`; `ok compile-shortcut` (Ctrl+B compila) |
| 17 | Pedido 4: botão `Compile` (o que mudou) e segundo botão `Compile All` | OK | `Toolbar.tsx:51-52`; `App.tsx:557-558`; roteiro: `"toolbar":[true,true]`, `Compile All` → 2 arquivos, `Compile` em seguida → nada |
| 18 | Pedido 4: menu de contexto do arquivo ganha `Compile` | NÃO VERIFICÁVEL | menu nativo, fora do alcance dos roteiros. Lido no código: `src/main/ipc/dialogs.ts:104`, `contract.ts:34` (`FileAction`), `App.tsx:220-222` (`sim.compile('selected', f.path)`) |
| 19 | Pedido 4: `Compile Selected` age sobre o arquivo da aba ativa do editor | NÃO VERIFICÁVEL | o roteiro só confere que o item existe no menu; não o clica. Lido no código: `App.tsx:477` (desabilitado sem aba), `:496` (`sim.compile('selected', activeTab.path)`); o mesmo caminho é exercitado por `vcom counter.vhd` |
| 20 | Pedido 5: `vcom` → o que mudou; `vcom -all` → tudo; `vcom <arquivo>` → um arquivo, nome relativo ao projeto | OK | `commands.ts:107-112`; `App.tsx:409-411` (resolve por `f.rel`); roteiro: `vcom counter.vhd` → `Compile finished: 1 file(s)` sem `vcom counter_tb.vhd` |
| 21 | Pedido 6: compilação automática antes de simular usa `'out-of-date'` | OK | `useSimulation.ts:218-219` (dispara também com arquivo `stale`); roteiros que simulam sem compilar antes (`run-wave`, `side-tabs`, `objects-panel`) seguem passando |
| 22 | Retorno: `selected` tira do registro os arquivos posteriores na ordem (decisão além do pedido) | NÃO PEDIDO | `compile.ts:101-107`; declarado no retorno; coberto por `ghdl.test.ts:150-157` ✓ (`out-of-date` seguinte refaz o testbench e a simulação dá `ok`) |
| 23 | Retorno: primeiro `out-of-date` da sessão apaga a pasta deixada por outra sessão (decisão além do pedido) | NÃO PEDIDO | `compile.ts:55` (`!analysedFiles(wd).length`); declarado no retorno; coberto por `ghdl.test.ts:159-169` ✓; coerente com a premissa "a primeira compilação depois de abrir é completa" |
| 24 | Escopo: só arquivos permitidos; `simulate.ts`, `forceWrapper.ts` e `src/shared/waveform/` intactos; `README.md` só na tabela de comandos | OK | `git status --short`: nenhum dos três aparece; `git diff README.md` tem um só trecho (linhas 99-107, a tabela); `LibraryPanel.tsx` (arquivo a mais, vizinho) está listado no retorno; `examples/` sem alteração depois do `test:ui` (`git status --short examples` vazio) |
| 25 | Documentação de código (cabeçalho de módulo, JSDoc nos públicos novos, sem TODO nem código comentado) | OK | `compileState.ts:1-4,7,10,19,26,31,36-39,45`; `compile.ts:1,31-47`; `files.ts:44,53`; `contract.ts:36-40,72,127-130`; `project.ts:39-43`; `useSimulation.ts:22-27,71-75,125-129`; `ProjectPanel.tsx:5,23`; `Toolbar.tsx:23,25`; `compile-modes.ui.mjs:1-6`; grep de `TODO`/`FIXME` nesses arquivos sem resultado |
| 26 | Retorno: `LibraryPanel.tsx` ganha o rótulo de `stale` | OK | `src/renderer/src/features/project/LibraryPanel.tsx:21` (`stale: 'Changed since compiled'`) |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Divergência do texto do pedido (item 15): `ProjectFile.mtimeMs` é opcional. A justificativa do retorno confere: `classifyFiles` (`src/shared/vhdl/classify.ts:23`) monta `ProjectFile` sem o campo e o arquivo está fora de "Pode mexer" desta fase. `listProject` sempre preenche. Efeito prático: numa lista sem `mtimeMs`, `undefined !== undefined` é falso e o arquivo nunca aparece como `stale`. Decisão do usuário: aceitar opcional ou liberar `classify.ts`.
- Decisões além do pedido (itens 22 e 23): as duas estão declaradas, testadas e protegem a simulação; pedem só o aceite do usuário.
- Observação: depois de `Compile Selected` em arquivo de design, os posteriores ficam fora do registro no main mas seguem com `✓` no painel (`useSimulation.ts:144-153` só atualiza os analisados). Anotado no retorno; a simulação recompila antes (`setCompiledOk(mode !== 'selected' && r.ok)`, `:155`).
- Observação não anotada no retorno: sem GHDL instalado, `compiled` volta vazio (`compile.ts:52`) e, em `all`, o painel fica sem estado nenhum; antes desta fase todos os arquivos ficavam com `✗`.
- Observação não anotada no retorno: `vcom <arquivo>` compara o nome com `f.rel` de forma exata (`App.tsx:411`); maiúsculas diferentes ou `./counter.vhd` caem em `is not a VHDL file of this project`.
- Observação já anotada no retorno: arquivo removido do projeto continua na biblioteca até um `Compile All`; `Now: 0 ns` quebra em duas linhas na barra a 1440 px (visto na captura).
- Lacuna de roteiro: `Compile All` pelo atalho `Ctrl+Shift+B` só tem teste unitário (`tests/shared/menu.test.ts:109`); na interface só o `Ctrl+B` é exercitado.
- Pendência para o fim do bloco: `src/renderer/src` está em `usuario.cobre`; menu Compile, atalhos trocados, `?` do painel e formas de `vcom` pedem a `documentador-manual`.

## Não verificado

- `stale` depois de salvar pelo editor (item 14): os roteiros não digitam no Monaco.
- Item `Compile` do menu de contexto do arquivo (item 18): menu nativo.
- `Compile Selected` clicado no menu (item 19): o roteiro só lista os itens.
- Menu nativo do macOS: ambiente é WSL.
