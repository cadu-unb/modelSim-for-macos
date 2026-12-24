# Verificação · Bloco 03 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 33 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 4

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (testes de integração não foram pulados). `npm run typecheck`, `npm test` e `npm run test:ui` foram rodados nesta verificação; as capturas de `out/ui-shots/` foram regravadas por ela.

As ressalvas são leves: nenhum critério de aceite ficou sem confirmação.

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit 0` |
| 1b | `npm test` passa | OK | `Test Files 22 passed (22)`, `Tests 140 passed (140)` |
| 2a | Teste: `groupItems` cria o grupo na posição do primeiro selecionado, itens na ordem original | OK | `tests/renderer/waveform.test.ts:96-105` (seleção `[3, 1]` → grupo na posição 1 com `[divider, q]`); `✓ waveform.test.ts (23 tests)` |
| 2b | Teste: `ungroup` devolve os itens ao lugar do grupo | OK | `tests/renderer/waveform.test.ts:106-110` |
| 2c | Teste: `buildRows` omite os itens de um grupo fechado | OK | `tests/renderer/waveform.test.ts:115-127` (fechado → `['group:g1', '/tb/uut/q']`) |
| 3 | Teste: `itemsForData` mantém o grupo e retira só os sinais que sumiram | OK | `tests/renderer/waveform.test.ts:128-134` (`/gone` sai, `clk` com `hex` e o divisor ficam) |
| 4 | Teste: sessão com grupo gravada por `serializeSession` e lida por `parseSession` sem perda | OK | `tests/renderer/simulation.test.ts` "round-trips a wave list with a group, still in version 3" (`v` = 3, `toEqual(s)`); `✓ simulation.test.ts (6 tests)` |
| 5a | Teste: `parseCommand('add wave -group Control clk rst')` devolve o grupo `Control` com `clk` e `rst` | OK | `tests/renderer/commands.test.ts` → `{ kind: 'add-group', name: 'Control', patterns: ['clk', 'rst'] }`; `✓ commands.test.ts (3 tests)` |
| 5b | `help.ts` e `README.md` citam `add wave -group` | OK | `grep` → `README.md:110`, `src/renderer/src/features/transcript/help.ts:12` |
| 6a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-group.ui.mjs` (comando, seta, `Enter`, `Group…`, menu do cabeçalho, `Rename…`, arrastar, `Ungroup`, `Remove Group`) |
| 6b | `npm run test:ui` passa com todos os roteiros | OK | `ok wave-group {...}`, `ui-test: all 8 passed`, `exit 0` |
| 6c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-group.png` regravada nesta execução (21:37); aberta: `Control (3)` aberto com `clk`, `rst`, `en` recuados, `Closed (1)` fechado, faixas sem onda no canvas |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 7 | Modelo `{ kind: 'group', id, name, collapsed, items }`, um nível só | OK | `waveItems.ts:33-43` (`items: LeafItem[]`, `LeafItem = SignalItem \| DividerItem`) |
| 8 | `buildRows` gera cabeçalho e, se aberto, as linhas internas; cada linha sabe o grupo | OK | `waveItems.ts:213-239`; campo `group` em `waveItems.ts:56,70`; teste `waveform.test.ts:122` |
| 9 | Funções puras `groupItems`, `ungroup`, `toggleGroup`, `renameGroup` | OK | `waveItems.ts:367,376,379,383` |
| 10 | `itemsForData`, `addSignals`, `setRadixAll`, `moveItem`, `removeItem` percorrem os grupos | OK | `waveItems.ts:270,280,314,319,328`; testes `waveform.test.ts:135-178` |
| 11 | Sessão continua na versão 3, sem mudança de lógica para grupos | OK | `session.ts` (`SESSION_VERSION = 3`); `readWaves` não distingue `kind` |
| 12 | Cabeçalho com seta, nome e quantidade de sinais | OK | `SignalList.tsx:117-141`; roteiro `headers: ["Control(2)"]`, `spansColumns: true` |
| 13 | Clique na seta ou `Enter` alterna | OK | `SignalList.tsx:130-133`, `Waveform.tsx:277`; roteiro `closed` (seta fecha) e reabertura por `Enter` (`afterGroup` volta a listar os 3 de `Control`) |
| 14 | `Group…` no menu com vários selecionados, com o `PromptDialog` | OK | `WaveContextMenu.tsx` (`many && item('Group…', p.onGroup)` nos menus de sinal e divisor), `App.tsx` `groupDialog`; roteiro `afterGroup.headers: ["Data(2)","Control(3)"]`, `firstRowIsData: true` |
| 15 | Menu do cabeçalho: `Rename…`, `Ungroup`, `Remove Group` | OK | `Waveform.tsx:391-401`; roteiro `groupMenu: ["Rename…","Ungroup","Remove Group"]`, `afterRename`, `afterUngroup`, `afterRemoveGroup` (o sinal do grupo some) |
| 16 | Arrastar para dentro e para fora de grupo aberto; arrastar o cabeçalho move o grupo | OK | `waveItems.ts:340-360`, `Waveform.tsx:348-353`; testes `waveform.test.ts:154-178`; roteiro `draggedIn`, `draggedOut`, `groupMoved` (eventos `dragstart`/`drop` enviados às linhas) |
| 17 | No canvas, o cabeçalho é faixa sem onda | OK | `draw.ts` (`row.kind !== 'signal'` → `fillRect` com `C.group`; `if (!row.sig) continue`); captura do item 6c |
| 18 | Comando cria o grupo ou acrescenta ao de mesmo nome, com a regra de `matchSignals` | OK | `commands.ts` `groupCommand`, `App.tsx` caso `add-group` (usa `matchSignals`), `waveItems.ts:391-406`; roteiro `afterCommand` e `afterSecondCommand` (`Control(3)`) |
| 19 | Escopo: nada em `src/shared/`, `src/main/` nem no contrato | OK | `git status --short` sem linha nessas pastas; `README.md` só a tabela de comandos (diff de 2 linhas) |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 20 | Arquivos citados existem e batem com o `git status` | OK | os 13 arquivos alterados em ` M`; `tests/ui/wave-group.ui.mjs` novo (`??`) |
| 21 | Tipos `GroupItem`, `LeafItem`, `GroupRow`; `WaveItem = LeafItem \| GroupItem` | OK | `waveItems.ts:30-43,74-88` |
| 22 | Índice `wi` conta o grupo e depois os itens dele, abertos ou fechados | OK | `waveItems.ts:123-130,233-236`; teste `waveform.test.ts:123,126` (`[0,1,2,3,3,3,4]`, fechado `[0,4]`) |
| 23 | Funções novas `newGroup`, `itemAt`, `addToGroup` | OK | `waveItems.ts:114,133,391` |
| 24 | `moveItem` e `removeItem` viraram caso de um item de `moveItems` e `removeItems` | OK | `waveItems.ts:319,328` |
| 25 | Item do menu achado com `itemAt` | OK | `Waveform.tsx:296-297` |
| 26 | Prop `onToggleGroup`, classe `in-group`, estilos `.wave-group` | OK | `SignalList.tsx:29,147`; `styles.css:196-207`; roteiro `indented: true` |
| 27 | Comando sem nome ou sem padrão devolve erro de uso; nome entre aspas ou chaves | OK | `commands.test.ts` (`add wave -group Control` e `add wave -group` → `Usage: …`; `"Data bus"` e `{Data bus}`) |
| 28 | Regras de arrastar declaradas (nível segue o alvo; depois do alvo vindo de cima; grupo ao lado de outro grupo; cabeçalho de grupo vazio recebe para dentro) | OK | `waveItems.ts:340-360`; `waveform.test.ts:160-177` |
| 29 | Números da bateria (22 arquivos, 140 testes, 8 roteiros) | OK | iguais aos obtidos nesta verificação |
| 30 | `git status` sem mudança em `examples/` | OK | `git status --short examples` vazio depois do `test:ui` |
| 31 | Documentação de código do que é público e novo | OK | `waveItems.ts:29,32,73,113,132,362,375,378,382,386`; `SignalList.tsx:1-5,28`; `WaveContextMenu.tsx:1-5,43`; `Waveform.tsx:36-39`; `commands.ts` (`groupCommand`); `App.tsx` (`groupDialog`, `renameGroupDialog`); sem TODO, stub ou código comentado (`grep TODO\|FIXME src/renderer/src` vazio) |
| 32 | `session.ts` só teve o comentário do cabeçalho mudado por esta fase | OK | diff: a linha do cabeçalho cita grupos; o resto (versão 3, `readWaves`) é o declarado no Retorno da Fase 01 |
| 33 | `add wave -group`: sinal que já está na lista é movido para o grupo mantendo a base; grupo novo no fim | NÃO PEDIDO | declarado; `waveItems.ts:391-406`, `waveform.test.ts:179-188`. Coerente com "a lista não aceita o mesmo sinal duas vezes" |
| 34 | `Group…` com nome em branco cria o grupo `Group`; `Rename…` em branco não muda nada | NÃO PEDIDO | `App.tsx` `groupDialog` (`name.trim() \|\| 'Group'`), `renameGroupDialog` (`v.trim() && …`). O primeiro está declarado; o segundo não |
| 35 | `Delete` com cabeçalho selecionado remove o grupo e os sinais, sem confirmação | NÃO PEDIDO | declarado nas pendências; `Waveform.tsx:263-265,275`, `waveItems.ts:146-159` |
| 36 | `insertDivider`, `renameDivider`, `setRadix`, `toggleExpand`, `removeItems`, `moveItems` também percorrem os grupos | NÃO PEDIDO | declarado; `waveItems.ts:302-325,340`; teste `waveform.test.ts:135-153`. Necessário para as funções da Fase 01 e 02 continuarem valendo dentro de um grupo |
| 37 | Arrastar com o mouse de verdade (arrasto nativo do navegador) | NÃO VERIFICÁVEL | o roteiro envia `dragstart` e `drop` direto às linhas (`wave-group.ui.mjs:45-48`); o próprio relatório declara. Os manipuladores são os mesmos do arrasto real (`SignalList.tsx:90-97`), que já existia antes da fase |

## Falhas e lacunas

- Nenhuma falha.
- Lacuna de cobertura automática (não de comportamento): o roteiro não cobre `Delete` sobre um cabeçalho nem `Group…` aberto pelo menu de um divisor; os dois foram conferidos só por leitura.
- Observações, sem marca (o pedido não cobre):
  - `Group…` com um cabeçalho e os sinais dele na seleção tira os sinais para um grupo novo e deixa o grupo antigo vazio (`waveItems.ts:367-373`; o grupo selecionado fica de fora, como o relatório diz, mas o efeito do grupo vazio não está declarado);
  - um grupo fica vazio na lista quando todos os sinais dele somem dos dados novos (`waveItems.ts:270-277`, coberto pelo teste `waveform.test.ts:131-133`);
  - o nome do grupo em `add wave -group` diferencia maiúsculas de minúsculas (`waveItems.ts:392`), ao contrário dos padrões de sinal;
  - `parseSession` não valida o conteúdo de `waves`: um arquivo editado à mão com grupo dentro de grupo seria aceito (o app não grava isso).
- As mudanças das Fases 01, 02 e 03 estão juntas no mesmo diff não commitado; a separação entre elas foi feita pelos relatórios de retorno, não pelo git.

## Não verificado

- Arrasto nativo com o mouse (item 37): sem ferramenta de ponteiro na tela virtual.
- `Delete` sobre o cabeçalho e `Group…` pelo menu de um divisor: só por leitura.
