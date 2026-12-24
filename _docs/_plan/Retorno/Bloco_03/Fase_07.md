# Retorno · Bloco 03 · Fase 07

Status: implementada

## O que foi feito
- `src/renderer/src/features/waveform/waveFormat.ts` (novo): funções puras `toWaveDo(items)` e `fromWaveDo(texto)`, mais `matchKeyCase(items, keys)` e a tabela `RADIX_NAMES`.
  - Escrita: `onerror {resume}`, uma linha `add wave -noupdate ...` por sinal e por divisor na ordem da lista, `update`. Sinal: `-radix <nome>` sempre (`binary`, `octal`, `hexadecimal`, `unsigned`, `decimal` para `signed`, `ascii`), `-color <nome>` e `-height <px>` só quando diferentes do padrão (`tall` = 48). Item de grupo: `-group {<nome>}` antes das opções. Divisor: `-divider {<rótulo>}`. Rótulo ou nome que as chaves não comportam (chave desbalanceada ou barra invertida) vai entre aspas com escape; caminho com caractere fora de `[A-Za-z0-9_/.:()-]` vai entre chaves.
  - Leitura: separa cada linha em palavras no estilo Tcl (chaves, aspas, palavra solta) e trata `add wave` com `-noupdate`, `-radix`, `-color`, `-height`, `-group`, `-divider`. Ignora sem aviso: linha em branco, `#`, `onerror`, `quietly`, `update`, `TreeUpdate`, `WaveRestoreCursors`, `WaveRestoreZoom`, `configure wave`. Qualquer outra linha gera `line <n>: unknown command "...", line skipped`. Opção desconhecida gera `line <n>: option -x ignored`.
- `src/shared/contract.ts`: `MenuAction` ganha `save-wave-format` e `load-wave-format`; `Api` e `METHODS` ganham `saveTextDialog(defaultName, content)` e `openTextDialog(extensions)`.
- `src/shared/menu.ts`: itens `Save Wave Format…` e `Load Wave Format…` no menu File, depois de `Open Waveform (VCD)…` (sem atalho).
- `src/main/ipc/dialogs.ts`: `chooseTextFileToSave` e `chooseTextFile` (diálogos nativos; o filtro vem da extensão).
- `src/main/ipc/handlers.ts`: handlers `saveTextDialog` (pergunta, grava, devolve o caminho) e `openTextDialog` (pergunta, lê, devolve `{ path, content }`).
- `src/renderer/src/features/transcript/commands.ts`: comandos `write format wave <arquivo>` (`kind: 'write-format'`) e `do <arquivo.do>` (`kind: 'do'`); `do` com arquivo que não termina em `.do` devolve mensagem de uso. `RADIX_NAMES` saiu daqui e passou a ser importado de `waveFormat.ts` (uma tabela só para o Transcript e para o arquivo).
- `src/renderer/src/features/transcript/help.ts`: duas linhas novas.
- `src/renderer/src/app/App.tsx`: `applyWaveFormat` (substitui a lista, manda os avisos para o Transcript, informa quantos sinais não existem na simulação atual, mostra a aba Wave), `saveWaveFormat` e `loadWaveFormat` (itens do menu; nome sugerido `<projeto>/wave.do`), `withFile` (caminho relativo parte da pasta do projeto) e os dois casos novos em `execute`.
- `README.md`: duas linhas na tabela de comandos.
- `tests/renderer/waveFormat.test.ts` (novo, 15 casos), `tests/renderer/commands.test.ts` (1 caso novo), `tests/ui/wave-format.ui.mjs` (roteiro novo).
- **Fora da lista "Pode mexer":** `tests/shared/menu.test.ts`, duas linhas. O arquivo tem um `Record<MenuAction, true>` que obriga a citar cada `MenuAction`; sem as duas entradas novas, `npm run typecheck` falha (item 1 do checklist). Nenhuma outra mudança no arquivo. Ver Pendências.

Decisões de implementação que o pedido deixava em aberto:
- Sinal sem `-radix` no arquivo é lido como `bin` (a função não conhece a largura do sinal). Por isso a escrita sempre grava `-radix`.
- `-height <px>` maior que 24 é lido como `tall`; até 24, altura normal.
- `-color` com nome fora da paleta, `-radix` desconhecido e `-height` não numérico geram aviso e o sinal fica com o padrão.
- Opção desconhecida: a palavra seguinte é tratada como valor dela, a menos que seja outra opção ou a última palavra da linha (que é o sinal). Assim `-format Logic /tb/clk` não vira um sinal chamado `Logic`.
- Prefixo de dataset (`sim:/tb/clk`) é retirado na leitura. Ao carregar com uma simulação aberta, caminho que difere só em maiúsculas/minúsculas passa a usar a grafia da simulação (`matchKeyCase`); o ModelSim guarda a caixa do código-fonte e o GHDL não.
- Sinal repetido no arquivo e padrão com `*` são pulados com aviso (a lista da onda não admite o mesmo sinal duas vezes).
- Linhas de um mesmo `-group` que não estão juntas no arquivo vão para o mesmo grupo, criado onde o nome aparece primeiro.
- Divisor dentro de grupo é gravado e lido como `-group {<nome>} -divider {<rótulo>}`.
- Linha terminada em `\` continua na seguinte (o número do aviso é o da primeira).

## Documentação de código (se `etapas.documentar_codigo`)
- Documentados: `waveFormat.ts` (cabeçalho e todas as funções, tabelas e a interface `WaveDoResult`), `contract.ts` (os dois métodos), `dialogs.ts` (`textFilter`, `chooseTextFileToSave`, `chooseTextFile`), `commands.ts` (variantes `write-format` e `do`, `fileArgument`), `App.tsx` (`applyWaveFormat`, `saveWaveFormat`, `loadWaveFormat`, `withFile`), `tests/ui/wave-format.ui.mjs` (cabeçalho) · exceções: os dois handlers novos de `handlers.ts` não têm comentário próprio, como os demais do arquivo (a descrição está no contrato).

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: arquivo de formato de onda (`*.do`, texto, sintaxe do ModelSim) · Linhas: `onerror {resume}`, `add wave -noupdate [-group {<nome>}] [-radix <base>] [-color <nome>] [-height <px>] <caminho>`, `add wave -noupdate [-group {<nome>}] -divider {<rótulo>}`, `update` · Valores controlados: base em `binary | octal | hexadecimal | unsigned | decimal | ascii` na escrita (na leitura, qualquer chave de `RADIX_NAMES`); cor em `WAVE_COLORS`; altura em pixels vinda de `ROW_HEIGHTS` · Origem única de: nada. É derivado de `WaveItem[]`; a sessão interna (`session-<top>.json`) não mudou.
- O que **não** vai para o arquivo: `id` de divisor e de grupo (a leitura cria ids novos com `newDivider` / `newGroup`), `collapsed` do grupo (volta aberto), `expanded` do barramento (volta fechado), grupo sem itens, cursores e zoom.
- Estrutura: `RADIX_NAMES` (`waveFormat.ts`) · Chaves: `bin`, `binary`, `oct`, `octal`, `ascii`, `hex`, `hexadecimal`, `unsigned`, `dec`, `decimal`, `signed` · Origem única de: nome digitado ou lido → `Radix`. Usada por `commands.ts` e por `fromWaveDo`. `RADIX_DO_NAME` (interna) é o sentido inverso, um nome por base.
- Estrutura: `WaveDoResult` · Chaves: `items` (`WaveItem[]`), `avisos` (`string[]`, cada um começando por `line <n>:`). O nome `avisos` é o do pedido; o restante do código usa inglês.
- Estrutura: `Command` (`commands.ts`) · Variantes novas: `{ kind: 'write-format', path }` e `{ kind: 'do', path }` (`path` como digitado).
- Estrutura: `MenuAction` (`contract.ts`) · Valores novos: `save-wave-format`, `load-wave-format`.
- Contrato: `saveTextDialog(defaultName: string, content: string): Promise<string | null>` e `openTextDialog(extensions: string[]): Promise<{ path: string; content: string } | null>`. `defaultName` aceita nome ou caminho absoluto (é assim que a pasta do projeto é sugerida); extensões sem ponto.

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 25 passed (25)`, `Tests 185 passed (185)`, `test exit=0` (GHDL presente: os testes de integração rodaram) |
| 2 | `waveFormat.test.ts`: `fromWaveDo(toWaveDo(items)).items` igual a `items` (sinal em hex, divisor com espaço, grupo com dois sinais) | passou, com ressalva | `npm test` → caso `reads back what toWaveDo wrote: signal in hexadecimal, divider with a space, group with two signals`. A comparação é `toEqual` com os `id` de divisor e de grupo trocados por `expect.any(String)`: o arquivo não guarda ids, então os lidos são novos. Todo o resto (ordem, caminhos, base, cor, altura, rótulos, nome e itens do grupo) é comparado por igualdade. Ver Pendências |
| 3 | Trecho real de ModelSim devolve um sinal `hex` e nenhum aviso | passou | `npm test` → caso `reads a ModelSim file: one signal in hex and no warning` (as cinco linhas do checklist; resultado `{ items: [{ kind: 'signal', key: '/tb/dut/count', radix: 'hex' }], avisos: [] }`) |
| 4 | Linha `foo bar` gera aviso com o número da linha e não interrompe | passou | `npm test` → caso `warns about an unknown line, with its number, and goes on reading` (`avisos` = `['line 3: unknown command "foo bar", line skipped']`; os sinais antes e depois são lidos) |
| 5 | `saveTextDialog` e `openTextDialog` em `Api`, `METHODS` e `createHandlers`; `help.ts` e `README.md` citam `write format wave` e `do` | passou | busca → `contract.ts:91`, `:93` (`Api`), `:136`, `:137` (`METHODS`); `handlers.ts:61`, `:67`; `help.ts:16`, `:17`; `README.md:113`, `:114` |
| 6 | Roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura de tela | passou | `npm run test:ui` → `ui-test: 12 script(s), virtual screen (/usr/bin/xvfb-run)`, doze linhas `ok` (`compile-shortcut`, `cursor-drag`, `run-wave`, `titlebar`, `transcript-bottom`, `wave-cursors`, `wave-divider`, `wave-format`, `wave-group`, `wave-multiselect`, `wave-search`, `wave-style`), `ui-test: all 12 passed`, `ui exit=0`. Captura: `out/ui-shots/wave-format.png` |

O que o roteiro `wave-format` exercita: monta uma lista com divisor, `count` em hex e ciano e um grupo `Control` com `clk` e `rst`; `write format wave wave.do` grava em `<projeto>/wave.do` e o roteiro lê o arquivo (primeira e última linha, linha do divisor, linha `-radix hexadecimal -color cyan .../count`, duas linhas `-group {Control}`); `delete wave *` esvazia a lista e `do wave.do` devolve as mesmas linhas, sem avisos. Depois grava `modelsim.do` à mão (caminho em maiúsculas com `sim:`, `-format Logic`, `-height 48`, um sinal inexistente, `foo bar`, `TreeUpdate`, `WaveRestoreCursors`) e roda `do modelsim.do`: a lista passa a ser divisor, `clk`, grupo `Data bus` com `count` (48 px) e `nope` riscado; o Transcript mostra os dois avisos com número de linha e `1 signal(s) of modelsim.do are not in the current simulation.` Por fim `do nothing.do` (erro `ENOENT`) e `do run.tcl` (mensagem de uso) não mexem na lista.

Texto gravado pelo roteiro em `wave.do`:

```
onerror {resume}
add wave -noupdate -radix binary /counter_tb/en
add wave -noupdate -radix hexadecimal -color cyan /counter_tb/count
add wave -noupdate -radix binary /counter_tb/tc
add wave -noupdate -radix binary /counter_tb/done
add wave -noupdate -divider {Clock and reset}
add wave -noupdate -group {Control} -radix binary /counter_tb/clk
add wave -noupdate -group {Control} -radix binary /counter_tb/rst
update
```

Captura conferida a olho (`out/ui-shots/wave-format.png`): divisor `From ModelSim`, `clk` verde, grupo `Data bus (1)` com `count` alto e em magenta, `nope` riscado e sem traço; no Transcript, os avisos de `modelsim.do`, o erro de `nothing.do` e a mensagem de uso de `do run.tcl`. A pasta `out/` é ignorada pelo git; para gerar a imagem de novo: `npm run test:ui -- wave-format`.

Fumaça: a aplicação sobe e simula nos 12 roteiros (Electron em tela virtual, cópia temporária de `examples/counter`). Nenhum processo ficou aberto.

Não testado:
- Os diálogos nativos de **File → Save Wave Format…** e **Load Wave Format…** (`saveTextDialog`, `openTextDialog`, `chooseTextFileToSave`, `chooseTextFile`): diálogo nativo não é alcançável pelos roteiros, que só disparam eventos na página. O que foi conferido: os tipos fecham (`Handlers` e `Record<MenuAction, ...>` obrigam os handlers e as ações a existir), os dois itens entram no menu File (o roteiro `titlebar` conta 9 itens no menu File aberto, o mesmo número de entradas clicáveis de `MENU`, incluídas as duas novas) e o caminho comum (`toWaveDo`, `applyWaveFormat`) é o mesmo dos comandos do Transcript, exercitado pelo roteiro. Abrir e confirmar os dois diálogos à mão continua por fazer.
- Um `wave.do` gerado por um ModelSim de verdade: só trechos escritos à mão, no estilo dele.

## Pendências / dúvidas
- **Arquivo fora do escopo:** `tests/shared/menu.test.ts` recebeu as duas ações novas na lista `ACTIONS`. `tests/shared/` não está em "Pode mexer", mas o pedido manda acrescentar valores a `MenuAction` e esse teste exige que a lista os cite, senão o `typecheck` não passa. Fica para o planejador confirmar ou ajustar o escopo.
- **Item 2 do checklist e os ids:** a igualdade literal com `items` não é possível para divisores e grupos, porque o `id` não existe no formato do ModelSim. O teste compara tudo menos o `id`. Alternativa, se a igualdade literal for exigida: ids previsíveis na leitura (`d1`, `g1`...), o que foge de `newDivider` / `newGroup`.
- O arquivo não guarda grupo fechado, barramento expandido nem grupo vazio (ver "Estruturas de dados"). O ModelSim tem `-expand` para o primeiro caso; está fora do subconjunto pedido e é lido com aviso.
- Dois grupos com o mesmo nome na lista viram um só depois de salvar e carregar (no arquivo o grupo é identificado pelo nome).
- Sinais ausentes ficam riscados só até a próxima simulação: `itemsForData` (já existente) tira da lista os sinais que não existem nos dados novos.
- Carregar um formato sem simulação aberta mantém a caixa dos caminhos como está no arquivo; se o arquivo veio do ModelSim com maiúsculas, esses sinais não casam com os da simulação seguinte e são retirados por `itemsForData`. Carregar depois de simular resolve.
- `write format wave <arquivo>` grava em qualquer nome, sem exigir `.do` e sem perguntar antes de sobrescrever (o ModelSim também não pergunta). O diálogo do menu confirma a sobrescrita.
- `withFile` em `App.tsx` monta o caminho com `/`; em Windows um caminho relativo ficaria com separadores misturados. O app tem como alvo macOS e Linux.
- Manual de uso (`_docs/`): a fase muda o que o usuário toca (dois itens no menu File, comandos `write format wave` e `do`). Fica para a `documentador-manual`.
- `README.md` já aparecia como modificado antes desta fase (fases anteriores sem commit); desta fase são só as duas linhas da tabela de comandos.
