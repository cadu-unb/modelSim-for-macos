# Verificação · Bloco 03 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 36 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (testes de integração não foram pulados). `npm run typecheck`, `npm test` e `npm run test:ui` foram rodados nesta verificação; as capturas de `out/ui-shots/` foram regravadas por ela (22:25 a 22:26). Nenhum processo do Electron ou do `xvfb` ficou aberto; `examples/` sem alteração.

As ressalvas são leves: os seis critérios de aceite foram confirmados por execução. Ficaram sem prova por execução os dois diálogos nativos do menu File (conferidos só por leitura e tipos). Há um arquivo tocado fora do escopo (declarado no relatório) e um defeito pequeno de borda na leitura de `-radix`, descrito em "Falhas e lacunas".

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 25 passed (25)`, `Tests 185 passed (185)`, `test exit=0`; `✓ tests/renderer/waveFormat.test.ts (15 tests)` |
| 2 | `waveFormat.test.ts`: `fromWaveDo(toWaveDo(items)).items` igual a `items` (sinal em hex, divisor com espaço, grupo com dois sinais) | OK | `tests/renderer/waveFormat.test.ts:16-33` (lista: `count` em `hex`, divisor `Clock and reset`, grupo `Data bus` com `d` e `q`) e `:60-64` (`toEqual`, `avisos` vazio). Ressalva: os `id` de divisor e grupo são comparados com `expect.any(String)` (`:9-14`), pois o arquivo não guarda ids; todo o resto é igualdade. Aceito como atendido; ver "Falhas e lacunas" |
| 3 | Trecho real de ModelSim devolve um sinal `hex` e nenhum aviso | OK | `tests/renderer/waveFormat.test.ts:81-84` (as cinco linhas do critério; `toEqual({ items: [{ kind: 'signal', key: '/tb/dut/count', radix: 'hex' }], avisos: [] })`) |
| 4 | Linha `foo bar` gera aviso com o número da linha e não interrompe | OK | `tests/renderer/waveFormat.test.ts:114-118` (`['line 3: unknown command "foo bar", line skipped']`; `/tb/a` e `/tb/b` lidos) |
| 5a | `saveTextDialog` e `openTextDialog` em `Api` | OK | `src/shared/contract.ts:91`, `:93` |
| 5b | Idem em `METHODS` | OK | `src/shared/contract.ts:136`, `:137` |
| 5c | Idem em `createHandlers` | OK | `src/main/ipc/handlers.ts:61-66`, `:67-70` |
| 5d | `help.ts` cita `write format wave` e `do` | OK | `src/renderer/src/features/transcript/help.ts:16`, `:17` |
| 5e | `README.md` cita `write format wave` e `do` | OK | `README.md:113`, `:114` (tabela de comandos) |
| 6a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-format.ui.mjs` (não rastreado no git): `write format wave wave.do`, leitura do arquivo gravado, `delete wave *` + `do wave.do`, arquivo no estilo ModelSim, `do nothing.do`, `do run.tcl` |
| 6b | `npm run test:ui` passa com todos os roteiros | OK | `ui-test: 12 script(s), virtual screen (/usr/bin/xvfb-run)` … `ok wave-format {...}` … `ui-test: all 12 passed`, `ui exit=0` |
| 6c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-format.png` regravada nesta execução (22:25, 104927 bytes); aberta: divisor `From ModelSim`, `clk` verde, grupo `Data bus (1)` com `count` alto e magenta, `nope` riscado; Transcript com os dois avisos, `1 signal(s) of modelsim.do are not in the current simulation.`, o `ENOENT` e a mensagem de uso |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 7 | `toWaveDo`: primeira linha `onerror {resume}`, última `update`, uma linha por item na ordem | OK | `waveFormat.ts:84-92`; `waveFormat.test.ts:36-52`; arquivo gravado pelo roteiro (saída de `wave-format`, campo `text`) |
| 8 | Sinal: `add wave -noupdate [-radix] [-color] [-height] <caminho>`; nomes `binary`/`octal`/`hexadecimal`/`unsigned`/`decimal`/`ascii` | OK | `waveFormat.ts:27-34`, `:66-77`; teste `:40-47` cobre as seis bases |
| 9 | Divisor `-divider {<rótulo>}` e item de grupo `-group {<nome>}` | OK | `waveFormat.ts:68-69`; teste `:41`, `:43-45`; roteiro: duas linhas `-group {Control}` |
| 10 | `fromWaveDo` devolve `{ items, avisos }`; aceita `-radix hex`/`bin`, nomes entre chaves ou aspas | OK | `waveFormat.ts:155-266`; teste `:101-112` |
| 11 | Ignorados sem aviso: branco, `#`, `onerror`, `quietly`, `update`, `TreeUpdate`, `WaveRestoreCursors`, `WaveRestoreZoom`, `configure wave` | OK | `waveFormat.ts:138`, `:169`, `:180`; teste `:86-99` (`{ items: [], avisos: [] }`) |
| 12 | Opção desconhecida de `add wave` ignorada com aviso | OK | `waveFormat.ts:231-235`; teste `:120-127`; roteiro: `line 4: option -format ignored` |
| 13 | Menu File: `Save Wave Format…` e `Load Wave Format…`; valores em `MenuAction` | OK | `src/shared/menu.ts:44-45`; `src/shared/contract.ts:27-28`; roteiro `titlebar` → `"fileItems":9` |
| 14 | Ações do menu ligadas no renderer | OK | `App.tsx:426-427` → `saveWaveFormat` (`:301`) e `loadWaveFormat` (`:311`) |
| 15 | Nome sugerido `wave.do` na pasta do projeto; filtro `*.do` | OK (leitura) | `App.tsx:303` (`${project.dir}/wave.do`), `:313` (`['do']`); `dialogs.ts:47-60` (filtro pela extensão) |
| 16 | Diálogos nativos de salvar e abrir funcionam de ponta a ponta | NÃO VERIFICÁVEL | diálogo nativo não é alcançável pelos roteiros; só leitura do código e tipos |
| 17 | Ao carregar, a lista é substituída | OK | `App.tsx:289` (`session.setWaves(list)`); roteiro: `modelsim.rows` só tem os itens do arquivo |
| 18 | Sinal inexistente fica na lista marcado como ausente | OK | roteiro: `"missing":["nope"]`, `clkFound: true`; captura (`nope` riscado) |
| 19 | Avisos vão para o Transcript | OK | `App.tsx:286`; roteiro: `modelsim.do: line 4…`, `line 7…` |
| 20 | `write format wave <arquivo>` grava; relativo parte da pasta do projeto | OK | `commands.ts:134-138`, `App.tsx:321-329`, `:380-384`; roteiro: `"file":"/tmp/vhdlsim-ui-9IEeGQ/wave.do"` |
| 21 | `do <arquivo>` carrega quando termina em `.do` | OK | `commands.ts:139-142`, `App.tsx:385-386`; roteiro: ida e volta `after` igual a `before`, `noWarnings: true`; `do run.tcl` → mensagem de uso |
| 22 | Cursores e zoom não gravados; `session-<top>.json` sem mudança de formato | OK | `toWaveDo` só percorre `items`; `session.ts` não é citado nesta fase e o diff dele corresponde ao relatado nas fases 01, 03, 04 e 06 |
| 23 | "Não mexer": `src/main/ghdl/` | OK | `git diff --stat -- src/main/ghdl` vazio |
| 24 | "Não mexer": `src/shared/waveform/` | OK | o diff de `radix.ts` (bases `oct`/`ascii`) é o relatado na Fase 06 e `search.ts` o da Fase 05; nada ali é usado de forma nova por esta fase além do tipo `Radix` |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 25 | `RADIX_NAMES` saiu de `commands.ts` e é importado de `waveFormat.ts` | OK | `commands.ts:9`; `waveFormat.ts:12-24` |
| 26 | `commands.test.ts` ganhou 1 caso | OK | `tests/renderer/commands.test.ts:46-51`; `✓ commands.test.ts (5 tests)` (eram 4 na Fase 06) |
| 27 | `matchKeyCase` ajusta a caixa para a da simulação; prefixo `sim:` retirado | OK | `waveFormat.ts:141-144`, `:272-277`; teste `:168-180`; roteiro: `sim:` + caminho em maiúsculas → `clkFound: true` |
| 28 | Sinal repetido, padrão com `*`, chave aberta e continuação com `\` tratados com aviso | OK | teste `:139-157` |
| 29 | `-height` > 24 lido como `tall` | OK | `waveFormat.ts:227`; teste `:129-137`; roteiro: `countHeight: 48` |
| 30 | Documentação de código nos itens novos | OK | cabeçalho e JSDoc em `waveFormat.ts`; `contract.ts:86-93`; `dialogs.ts:46-57`; `commands.ts:31-34`, `:86`; `App.tsx:283`, `:300`, `:310`, `:320`. Handlers sem comentário próprio, como os demais do arquivo (exceção declarada) |
| 31 | `tests/shared/menu.test.ts` alterado (duas linhas), fora de "Pode mexer" | NÃO PEDIDO | `git diff -- tests/shared/menu.test.ts`: só `'save-wave-format': true` e `'load-wave-format': true` no `Record<MenuAction, true>`; necessário para o typecheck; declarado no relatório |
| 32 | Extras de leitura não pedidos: `matchKeyCase`, prefixo de dataset, continuação com `\`, vários sinais por linha, `-group` + `-divider` | NÃO PEDIDO | dentro dos arquivos do escopo, declarados no relatório e cobertos por teste; sem efeito sobre os critérios |
| 33 | Arquivo gerado por um ModelSim de verdade é lido corretamente | NÃO VERIFICÁVEL | não há ModelSim nem arquivo real no repositório; só trechos escritos à mão |

## Falhas e lacunas
- Nenhuma FALHA em critério de aceite.
- **Critério 2, ids:** a igualdade não é literal para `id` de divisor e de grupo (`expect.any(String)`). É consequência do formato (o `.do` não tem ids) e o relatório declara. Se o planejador exigir igualdade literal, o critério precisa ser reescrito ou a leitura precisa gerar ids previsíveis.
- **Defeito de borda (não coberto por teste):** `waveFormat.ts:217` consulta `RADIX_NAMES[value.toLowerCase()]` em objeto comum; `-radix constructor` (ou `tostring`, `valueof`…) devolve um membro herdado de `Object.prototype`, que é "verdadeiro", e o sinal fica com `radix` inválido em vez de gerar o aviso `radix "…" not supported`. Mesmo defeito já apontado na Fase 06 para o comando `add wave -radix` (`commands.ts:62`, `:127`). Só ocorre com arquivo malformado; correção sugerida: `Object.hasOwn` ou `Map`.
- `tests/shared/menu.test.ts` fora do escopo (item 31): o planejador deve confirmar ou ajustar o escopo.
- Perdas na ida e volta declaradas e confirmadas por leitura: `collapsed` do grupo, `expanded` do barramento, grupo vazio, dois grupos de mesmo nome viram um (`waveFormat.ts:82`, `:256-262`).
- `withFile` (`App.tsx:325`) monta o caminho com `/`; em Windows ficaria com separadores misturados (declarado; alvo é macOS/Linux).
- Manual de uso (`_docs/`) ainda não cita os dois itens de menu nem os comandos novos; fica para a `documentador-manual` no fim do bloco.

## Não verificado
- Diálogos nativos de **File → Save Wave Format…** e **Load Wave Format…** (`saveTextDialog`, `openTextDialog`, `chooseTextFileToSave`, `chooseTextFile`): não alcançáveis em tela virtual pelos roteiros. Conferido só que os tipos fecham, que os handlers gravam/leem (`handlers.ts:61-70`) e que o caminho comum (`toWaveDo`, `applyWaveFormat`) é o mesmo dos comandos do Transcript, exercitado pelo roteiro. Falta abrir e confirmar os dois diálogos à mão.
- Um `wave.do` gerado por um ModelSim de verdade.
