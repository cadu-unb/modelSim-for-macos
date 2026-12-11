# Verificação · Bloco 02 · Fase 05

Veredito: APROVADO
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Segunda verificação, depois do retrabalho da rolagem (item 4 do Pedido), que foi a FALHA da rodada anterior. Tudo foi conferido de novo do zero. O único NÃO VERIFICÁVEL (item 20) é um número histórico do relatório, sem peso no aceite; por isso o veredito não leva ressalva.

Comandos rodados dentro do Ubuntu (embrulho `wsl.exe` do perfil), `npm` do nvm (`~/.nvm/versions/node/v26.15.0/bin/npm`), `ghdl` em `/usr/bin/ghdl`. Além dos comandos do checklist, o verificador rodou uma **sonda própria** pelo `VHDLSIM_SMOKE_JS` no app, depois de um `npm run build` feito por ele (`npx electron . --no-sandbox`, `VHDLSIM_SMOKE_CMDS="help"`, projeto em cópia de `examples/counter` dentro de `mktemp -d`, removida ao final). A sonda digita comandos desconhecidos pelo campo do Transcript (cada um gera 2 linhas) e mede `.transcript-body`. "Distância do fim" = `scrollHeight - scrollTop - clientHeight`. Área: 1226 px de largura, 155 px de altura. Rodada **duas vezes**, com os mesmos resultados nas duas.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` com saída 0 e `npm test` passa | OK | `TYPECHECK_EXIT=0`; `Test Files 20 passed (20)`, `Tests 108 passed (108)`, `TEST_EXIT=0`, nenhum teste pulado (`↓`) na saída detalhada |
| 2 | Critério 2: teste de `appendLines` cobre ordem, limite `max` mais o lote e lote vazio | OK | `tests/renderer/appendLines.test.ts:5-7` (ordem), `:9-13` (`[1..5]`+`[6,7]`, `max=3` → `[3,4,5,6,7]`, tamanho `3 + 2`), `:19-22` (lote vazio); os 5 casos `✓` na saída do vitest |
| 3 | Critério 3: `log` não chama `setLines` direto; a chamada fica no retorno de `requestAnimationFrame`, uma vez por quadro | OK | `useTranscript.ts:22-33`: `log` só enfileira (`:23`), guarda `if (frame.current) return` (`:25`), `setLines` só em `:31`, dentro do retorno de `:26`; a outra chamada (`:48`) é do `clear`. Sonda: 30 comandos na mesma tarefa → 0 linhas aplicadas na hora (`A_sync: 0`), 60 depois dos quadros |
| 4 | Critério 4: `.tl` em `styles.css` contém `content-visibility: auto` | OK | `src/renderer/src/app/styles.css:148`; no app: `getComputedStyle('.tl').contentVisibility` → `"auto"`; a regra está no CSS empacotado (`out/renderer/assets/index-6QkydiZ4.css`) |
| 5 | Pedido 1: a ordem das linhas é preservada | OK | `useTranscript.ts:23` (`id` dado na chegada, `push` na fila); sonda: os 30 comandos do lote aparecem na ordem de envio (`inOrder: true`) |
| 6 | Pedido 1: `clear` também esvazia a fila | OK | `useTranscript.ts:46-49`; sonda: comando `clear` → 0 linhas (`I_cleared: 0`) |
| 7 | Pedido 2: `appendLines(prev, batch, max)` pura, em arquivo vizinho, devolve as últimas `max` de `prev` seguidas de `batch`, sem mutar as entradas | OK | `src/renderer/src/features/transcript/appendLines.ts:7-10` (`slice`/`concat`); usada em `useTranscript.ts:31`; teste `appendLines.test.ts:24-30` `✓` |
| 8 | Pedido 3: `.tl` ganha `contain-intrinsic-size` com a altura de uma linha | OK | `styles.css:148` (`auto none auto 1.45em`); no app: `containIntrinsicSize: "auto none auto 17.4px"` (12 px × 1.45) |
| 9 | Premissa: o limite de 5000 linhas continua | OK | `useTranscript.ts:11`; sonda: lote único de 5200 linhas sobre 764 → 5964 no DOM (excesso de um lote, declarado no relatório); lotes seguintes → 5002 linhas (5000 + lote de 2) |
| 10 | Relatório (retrabalho): linhas dentro de um `<div>` interno sem classe com `contentRef`; `ResizeObserver` observa esse `<div>` e refaz `scrollTop = scrollHeight` só se `stick` | OK | `Transcript.tsx:24`, `:34-43`, `:56`; observador desligado ao desmontar (`:42`). No app: `.transcript-body` com 1 filho `DIV` sem classe, que é o pai das `.tl` |
| 11 | Relatório: o efeito de `[lines]` e o cálculo de `stick` no `onScroll` não mudaram; `.tl`, `.transcript-body` e o formato das linhas iguais | OK | `git diff` de `Transcript.tsx`: só a linha do `contentRef`, o efeito novo e o `<div>` em volta do `map` (o conteúdo do `map` só mudou de recuo); `:27-30` e `:51-54` sem alteração |
| 12 | Pedido 4 (alvo do retrabalho): no fim, acompanha linhas **que quebram**, chegando em lote | OK | sonda, os mesmos casos que falharam na rodada anterior: 30 comandos de 1500 caracteres na mesma tarefa → distância 0 px (antes 8347 px), com 10 das últimas 10 linhas quebradas; 30 comandos de 300 caracteres → 0 px (antes 1044 px) |
| 13 | Pedido 4: no fim, acompanha linhas que quebram em **saída contínua** | OK | sonda: 30 comandos de 300 caracteres, um por quadro → 0 px (antes 1669 px), e distância 0 em todos os 60 quadros amostrados (`maxDuring: 0`); 60 comandos de 1500 caracteres, um por quadro → 0 px em todos os quadros; 150 comandos de tamanho aleatório (0 a 1200) em intervalos aleatórios (0 a 30 ms) → 0 px, e uma linha curta depois → 0 px (o acompanhamento não desligou) |
| 14 | Pedido 4: se o usuário rolou para cima, fica onde está | OK | sonda: no topo, lote de 20 comandos de 600 caracteres → `scrollTop: 0`, distância do fim 54425 px; no meio (`scrollTop` 27212), lote e depois 20 comandos um por quadro → `scrollTop` 27212, a linha do topo da área não saiu do lugar (`anchorShift: 0`) |
| 15 | Pedido 4: de volta ao fim, volta a acompanhar | OK | sonda: `scrollTop = scrollHeight` → distância 0; linha curta → 0; 10 comandos de 900 caracteres → 0 |
| 16 | Rolagem no limite de linhas e depois de `clear` | OK | sonda: com o buffer acima de 5000, 30 comandos de 700 caracteres um por quadro → 5002 linhas, distância 0; depois de `clear`, 40 comandos de 800 caracteres → 80 linhas, área com rolagem, distância 0 |
| 17 | Relatório: `useTranscript.ts`, `appendLines.ts`, `styles.css` e o teste não mudaram no retrabalho; quadro pendente cancelado ao desmontar | OK | `find -newer Verificacao/Bloco_02/Fase_05.md` (a anterior; fora `node_modules`, `out`, `.git`): só `Transcript.tsx` e `Retorno/…/Fase_05.md`; `useTranscript.ts:38-44` (`cancelAnimationFrame`) |
| 18 | Escopo: só `features/transcript/` (`Transcript.tsx`, `useTranscript.ts`, `appendLines.ts`), a regra `.tl` e `tests/renderer/`; `commands.ts`, `help.ts`, formato das linhas, classe `.tl` e seletor `.bottom form input` intactos | OK | `git diff` de `styles.css`: só a linha `.tl` e o comentário acima; `commands.ts` e `help.ts` com data 19:14 (anterior ao bloco); `LogLine` em `Transcript.tsx:4-8` sem mudança; a sonda usou `.bottom form input` e `.tl`. As mudanças em `src/main/` e `src/shared/` do `git status` são das fases 01 a 04 (anteriores à verificação passada) |
| 19 | Documentação de código do que foi tocado | OK | comentário de porquê em `Transcript.tsx:32-33`; cabeçalho e JSDoc em `appendLines.ts:1`, `:3-6` e `useTranscript.ts:1-4`, `:16`; porquês em `useTranscript.ts:24`, `:28` e `styles.css:147`. Nenhum público novo sem docstring (o componente `Transcript` já existia sem); sem TODO, código comentado ou comentário de histórico |
| 20 | Relatório: controle "antes do retrabalho" da sonda dele (2 px na rajada, 3199 px na saída contínua) | NÃO VERIFICÁVEL | o `out/` anterior ao retrabalho não existe mais (foi reconstruído) e o verificador não altera código para refazê-lo. Sem peso no aceite: a falha anterior está medida na verificação passada (1044 a 8347 px) e os números "depois" do relatório (0 px) batem com os itens 12 a 15 |

Fumaça: `npm run build` → `✓ built in 1.61s`, `BUILD_EXIT=0`. As duas execuções da sonda saíram com código 0.

Depois das sondas: `git status --short` idêntico ao de antes, `git status --short examples` vazio, nenhum processo do Electron aberto, pastas temporárias removidas. O `npm run build` reescreveu `out/` (ignorado pelo git).

## Falhas e lacunas
- Nenhuma falha.
- Lacuna do planejamento (segue aberta, declarada no relatório): o item 4 do Pedido (rolagem) não tem critério no checklist. Foi conferido aqui pelos itens 12 a 16.
- Observação sem marca (declarada no relatório): não há teste automatizado da rolagem nem do lote no hook (`tests/renderer/` roda sem DOM). O que está provado é a leitura do código e a sonda; não há proteção contra regressão.
- Observação sem marca (declarada no relatório): um lote único maior que o limite fica inteiro na tela até o próximo quadro com linhas (5964 linhas vistas no item 9).
- Observação sem marca (já existia antes da fase): `stick` só desliga quando o usuário se afasta 20 px ou mais do fim (`Transcript.tsx:53`); abaixo disso o `ResizeObserver` leva de volta ao fim.

## Não verificado
- Posição durante o quadro em que as linhas crescem: a sonda amostrou a distância uma vez por quadro (sempre 0) e em repouso; o que acontece dentro de um mesmo quadro, antes da pintura, não é observável por script.
- Ganho de desempenho (menos pintura fora da área visível): não medido; o pedido não traz critério de tempo.
- Linhas vindas do processo principal (`api.onLog`, saída real do GHDL em rajada): as sondas geraram as linhas pelo campo de comando, que passa pelo mesmo `log` (`useTranscript.ts:36`); o caminho do IPC em rajada não foi exercitado.
- Rolagem ao redimensionar a janela ou o painel com o Transcript cheio: não exercitado; o pedido não cobre.
