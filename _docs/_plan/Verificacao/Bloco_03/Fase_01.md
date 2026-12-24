# Verificação · Bloco 03 · Fase 01

Veredito: APROVADO
Contagem: OK 27 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 2

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (`/usr/bin/ghdl`, testes de integração não foram pulados).

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 21 passed (21)`, `Tests 123 passed (123)`, `test exit=0` |
| 2a | `draw.ts`, `SignalList.tsx` e `Waveform.tsx` não multiplicam índice por `ROW_H` | OK | `grep -rn ROW_H src` → só `waveItems.ts:56` (definição), `waveItems.ts:122` (dentro de `rowLayout`), `SignalList.tsx:8` (import) e `SignalList.tsx:55` (`layout.height + ROW_H`, folga no fim, sem índice). Nenhuma ocorrência em `draw.ts` nem em `Waveform.tsx`; nenhum `* 24` nos três |
| 2b | Os três usam `rowLayout` / `rowAt` | OK | `Waveform.tsx:83` (`items.rowLayout(rows)`), `Waveform.tsx:183` (`items.rowAt(layout, …)`), `draw.ts:121` (`rowAt(layout, scrollTop)`) e `layout.rows[i].top/height` no laço; `SignalList.tsx` usa `layout.rows[i].height` |
| 2c | Teste: `rowLayout` de três linhas → `top` 0, 24, 48 e total 72; `rowAt(30)` = 1 | OK | `tests/renderer/waveform.test.ts`, "lays the rows out one below the other and finds the row at a coordinate" (passa; cobre também y = 0, 71, 72, −1 e lista vazia) |
| 2d | Teste: `buildRows` devolve linha sem sinal para divisor | OK | idem, "builds a row without signal for a divider" (passa) |
| 2e | Teste: `itemsForData` mantém os divisores quando os dados mudam | OK | idem, "keeps the dividers when the data changes" (passa) |
| 2f | Teste: `setRadixAll` não altera divisores | OK | idem, "leaves dividers out of radix and expansion changes" (passa; cobre também `setRadix` e `toggleExpand`) |
| 3 | Teste: `parseSession` converte a versão 2 em `kind: 'signal'` e aceita a versão 3 com divisor | OK | `tests/renderer/simulation.test.ts`, "converts the wave list of version 2 and accepts dividers in version 3" (passa); `session.ts:12` `SESSION_VERSION = 3`, `session.ts:26-32` `readWaves` |
| 4 | Teste: `parseCommand('add wave -divider "Clock and reset"')` → `{ kind: 'add-divider', label: 'Clock and reset' }` | OK | `tests/renderer/commands.test.ts`, em "parses wave and force commands" (passa; mais chaves, sem aspas e sem rótulo) |
| 5a | `help.ts` cita `add wave -divider` | OK | `src/renderer/src/features/transcript/help.ts:11` |
| 5b | Tabela de comandos do `README.md` cita `add wave -divider` | OK | `README.md:109`; `git diff README.md` mostra só essa linha |
| 6a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-divider.ui.mjs` (novo, não versionado ainda): comando, largura, `Insert Divider…`, menu do divisor, renomear, `Delete` |
| 6b | `npm run test:ui` passa com todos os roteiros | OK | `ok wave-divider {"afterCommand":["Clock and reset"],"spansColumns":true,"afterInsert":["Inputs","Clock and reset"],"insertedOnTop":true,"dividerMenu":["Rename…","Remove"],"afterDelete":["Clocks"],"signalsKept":true}`; `ui-test: all 6 passed`; `test:ui exit=0` (passou na 1ª rodada aqui) |
| 6c | O relatório traz a captura de tela do roteiro | OK | Relatório cita `out/ui-shots/wave-divider.png` (pasta ignorada pelo git, por isso vem o caminho e a descrição). Arquivo regenerado nesta verificação e aberto: divisor "Clocks" centralizado acima de `clk`, cobrindo as colunas Signal e Value, faixa mais clara no canvas, sem onda |

## Itens do pedido e afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 7 | `WaveItem` é união por `kind` (`signal` / `divider` com `id` e `label`) | OK | `waveItems.ts:9-26` |
| 8 | `moveItem`, `removeItem` funcionam com divisores; `addSignals` não duplica nem mexe em divisores | OK | `waveItems.ts:156-160, 194-202`; teste "adds, inserts, renames, moves and removes dividers" (passa) |
| 9 | Sessão gravada com `v: 3`; arquivo da versão 2 é convertido no aplicativo (não só no teste) | OK | Sonda própria em cópia temporária: sessão `v: 2` com `rst` e `count` (hex, expandido) → a lista abriu com `rst`, `−count[7:0]` e os 8 bits; o arquivo foi regravado com `"v": 3` e `"kind": "signal"`. Sessão `v: 3` com divisor → lista `["Saved div","clk"]` |
| 10 | Lista: divisor é faixa com rótulo centralizado ocupando nome + valor | OK | `SignalList.tsx:71-84` (`width: nameW + valueW + 1`), `styles.css:188-194` (`justify-content: center`); `spansColumns: true` no roteiro; captura |
| 11 | Canvas: linha do divisor é faixa de fundo mais claro, sem onda | OK | `draw.ts:19` (`divider: '#1b211b'`), `draw.ts:126-129`, `if (!row.sig) continue`; captura |
| 12 | `add-divider` executado em `App.tsx` | OK | `App.tsx:291-293`; roteiro (`afterCommand`) |
| 13 | Menu do sinal ganhou `Insert Divider…`, que pede rótulo com `PromptDialog` e insere acima | OK | `WaveContextMenu.tsx:67`, `App.tsx:245-252`; roteiro (`afterInsert`, `insertedOnTop`); sonda: menu do sinal = `Force…, Binary, Hexadecimal, Unsigned, Signed (decimal), Apply radix to all signals, Insert Divider…, Remove from wave (Del)` |
| 14 | Menu do divisor mostra só `Rename…` e `Remove` | OK | `WaveContextMenu.tsx:45-51`; roteiro (`dividerMenu`) |
| 15 | `Rename…` funciona | OK | `App.tsx:254-261`, `waveItems.ts:185-186`; roteiro (rótulo vira `Clocks`) |
| 16 | Tecla `Delete` funciona com divisores | OK | `Waveform.tsx:237-248`; roteiro (`afterDelete: ["Clocks"]`, `signalsKept: true`) |
| 17 | Arrastar para reordenar funciona com divisores (relatório: "não testado na interface") | OK | Sonda própria (eventos `dragstart`/`drop` na página, cópia temporária): divisor do fim solto sobre a linha 1 → `["clk","Tail div","rst",…]`; sinal `clk` solto sobre o divisor → `["Tail div","clk","rst",…]`; ordem gravada na sessão |
| 18 | Item `Remove` do menu do divisor (relatório: "não testado na interface") | OK | Sonda própria: clique em `Remove` → nenhum divisor na lista, 6 sinais intactos |
| 19 | Escopo: nada em `src/shared/`, `src/main/`, contrato de IPC nem `examples/` | OK | `git status --short src/shared src/main src/preload examples` → vazio; os 14 arquivos alterados e o roteiro novo estão na lista de "Pode mexer" e batem com o relatório |
| 20 | Documentação de código: público novo com docstring; sem TODO, código comentado ou comentário de histórico | OK | `newDivider`, `insertDivider`, `renameDivider`, `rowLayout`, `rowAt`, `DividerItem`, `RowLayout` (`waveItems.ts`), `readWaves` (`session.ts:25`), `dividerLabel` (`commands.ts:43`), `drawWaves` (`draw.ts:69`), cabeçalhos de `SignalList.tsx`, `WaveContextMenu.tsx`, `wave-divider.ui.mjs`; `grep TODO\|FIXME` nos arquivos tocados → vazio |
| 21 | Nenhum processo deixado aberto; árvore de trabalho igual à de antes | OK | `pgrep -c 'electron|Xvfb'` → 0 ao final; `git status` idêntico antes e depois das execuções; pasta temporária da sonda removida |
| 22 | Quando nenhum sinal da lista sobrevive, `itemsForData` mantém os divisores e põe os sinais padrão depois deles | NÃO PEDIDO | `waveItems.ts:146-153`; declarado em Pendências do relatório. O pedido só diz "mantém os divisores"; a ordem é decisão do implementador. Coberto por teste |
| 23 | Rótulo vazio é aceito (`add wave -divider` sem rótulo, ou OK com campo vazio) | NÃO PEDIDO | `commands.ts:43-47`, `App.tsx:250`; declarado em Pendências. O pedido não define. Coberto por teste (`label: ''`) |

## Falhas e lacunas

- Nenhuma falha.
- Os dois NÃO PEDIDO são decisões de caso de borda dentro do escopo, declaradas no relatório e cobertas por teste; não foram consideradas ressalvas relevantes. Se o usuário quiser outro comportamento (rótulo vazio como erro; outra ordem dos sinais padrão), é ajuste pequeno.
- Observações que não afetam o veredito (já em Pendências do relatório): o texto de ajuda de `delete wave *` diz "remove all signals" e o comando também remove os divisores; o `PromptDialog` seleciona o texto até o último ponto ao abrir; o manual de uso (`_docs/`) ainda não cita divisores (cabe à `documentador-manual` no fim do bloco).
- O relatório diz que o item 6 passou "na 2ª rodada" depois de corrigir o roteiro; aqui o roteiro corrigido passou de primeira.

## Não verificado

- Nada ficou sem verificação. As duas coisas que o relatório listou como "não testado" (arrastar divisor e `Remove` do menu, na interface) foram exercitadas por sonda própria, com o mesmo mecanismo do `test:ui` (Electron em tela virtual, cópia temporária de `examples/counter`), sem gravar nada no repositório. Limite da sonda: os eventos de arrastar são disparados na página (`DragEvent`), não por um mouse físico.
