# Verificação · Bloco 03 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 30 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 3

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm (`~/.nvm/versions/node/v26.15.0/bin/npm`), GHDL presente (`/usr/bin/ghdl`, testes de integração não foram pulados).

Além dos comandos do perfil, rodei uma **sonda própria** de interface: o mesmo mecanismo do `npm run test:ui` (Electron em `xvfb`, variáveis `VHDLSIM_SMOKE…`), com um roteiro gravado em `/tmp` e sobre cópia temporária de `examples/counter`. Nada foi gravado no repositório; a pasta temporária foi apagada. As linhas marcadas "sonda" citam a saída dela.

As ressalvas são leves: nenhum critério de aceite ficou sem confirmação.

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 22 passed (22)`, `Tests 132 passed (132)`, `test exit=0` |
| 2a | Existe `tests/renderer/selection.test.ts` | OK | arquivo presente; `✓ tests/renderer/selection.test.ts (7 tests)` |
| 2b | Clique simples substitui a seleção | OK | `tests/renderer/selection.test.ts:7-14` |
| 2c | Ctrl+clique inclui e depois retira a mesma linha | OK | `tests/renderer/selection.test.ts:15-24` |
| 2d | Shift+clique seleciona o intervalo a partir da âncora nos dois sentidos | OK | `tests/renderer/selection.test.ts:30-40` (`[2,3,4,5]` para baixo, `[0,1,2]` para cima, âncora 2) |
| 3a | Teste: mover três itens não vizinhos mantém a ordem relativa | OK | `tests/renderer/waveform.test.ts:75-90` (`[4,0,2]→5` = `bdface`, `[1,3,5]→0`, `[0,2,5]→3`); `✓ waveform.test.ts (16 tests)` |
| 3b | Teste: remover vários de uma vez devolve a lista sem eles | OK | `tests/renderer/waveform.test.ts:91-95` |
| 4a | `Waveform.tsx` sem o estado `selected: number \| null` | OK | `Waveform.tsx:71` (`useState(sel.EMPTY)`); `grep "useState<number \| null>"` em `features/waveform/` → nenhuma ocorrência |
| 4b | `drawWaves` recebe o conjunto de linhas selecionadas | OK | `draw.ts:43` (`selected: ReadonlySet<number>`), `draw.ts` laço usa `selected.has(i)`; `Waveform.tsx:159` (`selected: selection.rows`) |
| 5a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-multiselect.ui.mjs` (clique, Ctrl, Shift, Ctrl+A, setas, menu, arrastar, Delete) |
| 5b | `npm run test:ui` passa com todos os roteiros | OK | `ok wave-multiselect {...}`, `ui-test: all 7 passed`, `test:ui exit=0` |
| 5c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-multiselect.png` regravada nesta execução (21:25:55); aberta: `rst` e `tc` destacadas na lista e no canvas, `count` sem destaque, filete azul em `tc` |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 6 | Funções puras `click`, `toggle`, `range`, `all` em `selection.ts` | OK | `selection.ts:18,24,36,44` |
| 7 | Clique / Ctrl+clique / Shift+clique na lista | OK | `SignalList.tsx:35-52`; roteiro: `click`, `ctrlAdds`, `ctrlRemoves`, `shiftDown`, `shiftUp` = `true` |
| 8 | Ctrl+A com foco na onda seleciona tudo | OK | `Waveform.tsx:270`; roteiro `selectAll: true` (evento disparado na página) |
| 9 | ↑/↓ movem; Shift+↑/↓ estendem | OK | `Waveform.tsx:276-277`, `selection.ts:54-58`; roteiro `arrow: true`, `shiftArrow: true` |
| 10 | `Delete` / `Backspace` removem todos os selecionados | OK | `Waveform.tsx:259-261,271`; roteiro `afterDelete`; sonda `afterBackspace: ["tc","done"]` |
| 11 | Arrastar move todos os selecionados, na ordem | OK | `Waveform.tsx:341-346`, `waveItems.ts:215-223`; roteiro `afterMove: ["rst","count","tc","done","clk","en"]` |
| 12 | Troca de base do menu vale para todos os selecionados | OK | `Waveform.tsx:393`; sonda: `clk`+`count` selecionados, `Hexadecimal` escolhido → `radixClkAfter` e `radixCountAfter` = `Hexadecimal`, `radixEnAfter` = `Binary` (não selecionado) |
| 13 | `Remove` do menu vale para todos os selecionados | OK | `Waveform.tsx:379,396` (`removeSelected`); roteiro `menuRemove: "Remove 2 items from wave (Del)"`. O clique no item não foi exercitado; é a mesma função do `Delete` (item 10) |
| 14 | Título do menu mostra quantos são | OK | `WaveContextMenu.tsx:50-51`; roteiro `menuTitle: "2 items selected"`. Só aparece com mais de um item (declarado nas pendências do relatório) |
| 15 | Linha ativa (âncora) em ←/→, encaixe do cursor e `Enter` | OK | `Waveform.tsx:94,207,273,278-281`; sonda: âncora `clk` → `C1: 25 ns` vira `30 ns`; âncora `rst` → fica em `25 ns` (sem borda seguinte em `rst`); `Enter` com `clk`+`count` selecionados e âncora em `count` expande `count` |
| 16 | Todas as selecionadas destacadas na lista e no canvas | OK | `SignalList.tsx:54-55,71`, `draw.ts` (`selected.has(i)` → faixa e traço 1.6); captura do item 5c |
| 17 | Linha de bit de vetor expandido age sobre o vetor inteiro ao remover e mover | OK | `Waveform.tsx:96-100`; sonda: bit `(6)` + `clk` selecionados, arrasto → `["rst","en","tc","done","clk","count",…bits]`; `Delete` → `["rst","en","tc","done"]` |
| 18 | `Force…` e `NoForce` continuam para um único sinal | OK | `Waveform.tsx:391-392` usam `menuItem` (linha clicada) |
| 19 | Seleção não entra na sessão salva | OK | estado local (`Waveform.tsx:71`); `session.ts` sem menção a seleção (diff sem `select`/`anchor`) |
| 20 | Escopo: nada em `src/shared/`, `src/main/`, formato da sessão ou comandos do Transcript por causa desta fase | OK | `git diff --stat -- src/shared src/main` vazio; `commands.ts`, `session.ts` e `App.tsx` alterados só pelo que o Retorno da Fase 01 declara (divisores), sem linha de seleção |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 21 | Arquivos citados existem e batem com o `git status` | OK | `selection.ts`, `selection.test.ts`, `wave-multiselect.ui.mjs` novos (`??`); os demais em ` M` |
| 22 | Canvas: clique seleciona, Ctrl+clique inclui ou retira | OK | `Waveform.tsx:204`; sonda `canvasClick: [1]`, `canvasCtrlAdd: [1,4]` (âncora 4), `canvasCtrlRemove: [1]` |
| 23 | Menu fora da seleção seleciona só a linha clicada; dentro, mantém | OK | `Waveform.tsx:337`; sonda `menuOutside: {sel:[4], titles:["Radix"]}`; roteiro `menuKeeps: true` |
| 24 | `removeItems` e `moveItems` em `waveItems.ts` | OK | `waveItems.ts:197-200,215-223` |
| 25 | Classe `.anchor` no CSS | OK | `styles.css:196` |
| 26 | Números da bateria (22 arquivos, 132 testes, 7 roteiros) | OK | iguais aos obtidos nesta verificação |
| 27 | `removeItem` ficou sem uso em `src/` | OK | `grep removeItem\b src/renderer` → só a definição em `waveItems.ts:194` |
| 28 | Documentação de código do que é público e novo | OK | `selection.ts` (cabeçalho, `Selection`, 6 funções), `waveItems.ts:196,210`, `SignalList.tsx:32,37`, `WaveContextMenu.tsx` (cabeçalho, `count`), `draw.ts:42`; sem TODO, stub ou código comentado |
| 29 | Depois de mover, os itens continuam selecionados; depois de remover, seleção vazia | NÃO PEDIDO | declarado no relatório; roteiro `movedStaySelected: true`, `deleteClears: true`. Coerente com o pedido |
| 30 | `step` e `remap` em `selection.ts` (a seleção acompanha as linhas quando a lista muda) | NÃO PEDIDO | declarado; `selection.ts:54,64`, `Waveform.tsx:88-92`; testado em `selection.test.ts:48-71`. `step` atende às setas do pedido; `remap` é adição |
| 31 | Rótulos do menu com a quantidade (`Radix of the selected signals`, `Remove N items…`) | NÃO PEDIDO | declarado; `WaveContextMenu.tsx:57,70,77` |
| 32 | Ctrl+A com teclado físico | NÃO VERIFICÁVEL | sem `xdotool` no ambiente; o roteiro dispara o evento na página. Por leitura, no Linux nada intercepta (`menu.ts:47-49` remove o menu nativo; `shared/menu.ts` não tem atalho com `A`) |
| 33 | Cmd+A no macOS | NÃO VERIFICÁVEL | lá existe `{ role: 'editMenu' }` (`menu.ts:57`), que traz "Select All" nativo; não há macOS aqui para saber quem recebe a tecla primeiro |

## Falhas e lacunas

- Nenhuma falha.
- Lacuna de cobertura automática (não de comportamento): o roteiro do repositório não cobre troca de base em grupo, Ctrl+clique no canvas, linha de bit nem `Backspace`. A sonda desta verificação confirmou os quatro, mas ela não fica no repositório.
- Observações, sem marca (o pedido não cobre): Shift+clique no canvas põe o C2 e reduz a seleção à linha clicada (`Waveform.tsx:204,210`); clique simples no canvas também reduz a seleção (já listado nas pendências do relatório); `f`, `i`, `o` agem mesmo com Ctrl pressionado (anterior à fase).
- As mudanças das Fases 01 e 02 estão juntas no mesmo diff não commitado; a separação entre elas foi feita pelos dois relatórios de retorno, não pelo git.

## Não verificado

- Ctrl+A por teclado físico (item 32): sem ferramenta de teclado na tela virtual.
- Cmd+A no macOS (item 33): ambiente é WSL/Linux.
- Clique no item `Remove` do menu com vários selecionados: só por leitura (mesma função do `Delete`, que foi executado).
