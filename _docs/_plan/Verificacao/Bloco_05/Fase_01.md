# Verificação · Bloco 05 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 20 · FALHA 1 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Verificação isolada (sem o histórico de quem implementou), em 2026-12-24. Comandos rodados dentro do Ubuntu (WSL), Node do nvm. Os 6 critérios de aceite estão OK; a única FALHA é em uma afirmação do relatório (item 19), não em critério de aceite, por isso o veredito não é REPROVADO.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` com saída 0 e `npm test` passa, incluindo `architecture.test.ts` | OK | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 33 passed (33)`, `Tests 282 passed (282)`, `test exit=0` · `architecture rules > shared is pure: no Electron, Node, React or other layers` ✓ · únicos imports: `src/shared/vsim/layout.ts:6`, `write.ts:6-7` (só `./model` e `./layout`) |
| 2 | Critério 2: teste cobre a codificação (`Input Pin`, vazio, `a=b`, `ção`) | OK | `tests/shared/vsim.test.ts:42-47`; `encodeVsimText > escapes spaces, %, = and non-ASCII bytes` ✓; regra em `src/shared/vsim/write.ts:21,30` |
| 3 | Critério 3: meio somador (`vsim 1`, `main`, `circuit`, `c XOR`/`c AND` com `width=1 inputs=2`, sem `w `, túneis `a`, `b`, `c` em (x−4,y−1), (x−4,y+1), (x,y) da `AND`) | OK | `tests/shared/vsim.test.ts:53-71` ✓ · saída gerada por mim: `c AND 14 13 0 width=1 inputs=2`, `c Tunnel 10 12 2 width=1 label=a`, `c Tunnel 10 14 2 width=1 label=b`, `c Tunnel 14 13 0 width=1 label=c`; nenhuma linha `w ` |
| 4 | Critério 4: `Multiplexer` `sel=2` com entradas em y = −2, −1, +1, +2 e `sel` em (−2, 3); `Subcircuit` de `full adder` com saídas em x + 7 | OK | `tests/shared/vsim.test.ts:91-107` e `109-134` ✓; `src/shared/vsim/layout.ts:65-69,101-108` (plexer) e `60-62,138-147` (bw) |
| 5 | Critério 5: erros (larguras 1 e 4 no mesmo fio citando o fio; `Subcircuit` inexistente; largura 65) | OK | `tests/shared/vsim.test.ts:157-185` ✓; `write.ts:113-116` (mensagem cita fio e larguras), `write.ts:66`, `write.ts:41,92` |
| 6 | Critério 6a: duas chamadas de `writeVsim` devolvem textos idênticos | OK | teste `is deterministic` ✓ (`vsim.test.ts:153-155`) · script meu fora do repo → `identical: true` |
| 7 | Critério 6b: abrir o meio somador no vibesim não escreve `Open failed` na saída de erro | OK | `~/github/vibesim/vibesim /tmp/vsimver.FnKGjC/half.vsim --screenshot …/half.png` → saída 0, stderr vazio (0 ocorrências de `Open failed`), stdout `wrote … half.png (1500x900)`; captura inspecionada: barra de estado `Opened half.vsim`, `16 components, 0 wires`, portas XOR e AND com túneis `a`, `b`, `s`, `c` sobre os pinos. Controle negativo (arquivo inválido) → stderr `line 1: record outside circuit` |
| 8 | Pedido: validação de `main` inexistente, circuitos com mesmo nome, pino inexistente, instanciação recursiva | OK | `write.ts:82,85,108,67`; teste `rejects a missing main, duplicated circuits and pins the type does not have` ✓ e `rejects unknown and recursive subcircuits` ✓ (`vsim.test.ts:170-175,187-193`) |
| 9 | Pedido: modelo com os campos pedidos e `VsimType` como união dos nomes da tabela | OK | `src/shared/vsim/model.ts:7-32` (22 nomes, todos os da tabela), `37-82` |
| 10 | Pedido: tabela de pinos (deslocamentos e larguras por tipo) | OK | `layout.ts:79-149` conferido linha a linha com a tabela da fase (portas, `NOT`/`Buffer`, `Controlled Buffer`, `Multiplexer`, `Splitter`, `Bit Extender`, `Adder`, `Subtractor`, `Comparator`, `D Flip-Flop`, `Register`, `Subcircuit`) |
| 11 | Pedido: disposição (entradas em x = 0, y = 4·i; caixa dos pinos + 3; 4 livres entre caixas; saídas em uma coluna à direita, y = 4·i; tudo `facing` 0) | OK | `layout.ts:158,161-187,189-190`; `write.ts:154`; teste `places the ports in declaration order…` ✓; saída real: XOR em (14,1), AND em (14,13), `Output Pin` em x = 24 |
| 12 | Pedido: `Tunnel` sobre cada pino ligado, `facing` 2 na metade esquerda, largura do fio | OK | `write.ts:152-163,127-129`; saída real: túneis em x = 10 com `facing` 2, em x = 14 com `facing` 0 |
| 13 | Pedido: sempre escrever `width`; `inputs`, `sel`, `width2`, `bitmap`, `value` quando o tipo usa; `value` em hexadecimal; `Splitter` com `sel=2` | OK | `write.ts:136-149`; testes: `width=8 sel=2` (`vsim.test.ts:101`), `width=1 value=0` (`:127`), `width=4 inputs=2 sel=2 bitmap=0,0,0,1` (`:146`) |
| 14 | Relatório: 4 arquivos novos e nada mais tocado | OK | `git status --short -uall` → só `src/shared/vsim/{layout,model,write}.ts`, `tests/shared/vsim.test.ts` e o `Retorno`; `package.json` sem diff |
| 15 | Relatório: `tests/shared/vsim.test.ts` tem 11 testes | OK | `npx vitest run tests/shared/vsim.test.ts --reporter=verbose` → 11 ✓ |
| 16 | Relatório: ordem das chaves igual à do `serializer.cppm` (`width inputs sel width2 mode value label sub bitmap`) | OK | `git -C ~/github/vibesim show wsl2-fixes:src/io/serializer.cppm` linhas 64-79, mesma ordem de `write.ts:138-147` |
| 17 | Relatório: codificação igual à do vibesim | OK | `serializer.cppm:18,21` (`ch <= ' ' \|\| '%' \|\| '=' \|\| >= 127`, vazio = `%`) × `write.ts:21,30` |
| 18 | Relatório: `bw` do `Subcircuit` igual ao do vibesim | OK | `registry.cppm:331` (`clamp(size/2 + 2, 4, 12)`) × `layout.ts:60-62` |
| 19 | Relatório: "cabeçalho de módulo e JSDoc em tudo que é exportado · exceções: nenhuma" | FALHA | Cabeçalhos e funções exportadas: ok (`model.ts:1-4`, `layout.ts:1-5,49,59,71-75,152-156`, `write.ts:1-5,13-17,165-169`). Mas há exportados sem JSDoc próprio: `model.ts:32` (`VsimType`), `model.ts:37` (`VsimProject`), `model.ts:43` (`VsimCircuit`), `layout.ts:16` (`VsimPoint`), `layout.ts:29` (`VsimLayout`). A regra da "Conferência" (função, classe ou componente público novo) não é violada; a afirmação do relatório é que está errada |
| 20 | Documentação: sem comentário que repete o código, código comentado ou histórico | OK | leitura integral de `model.ts`, `layout.ts`, `write.ts`; comentários de linha explicam o porquê (`layout.ts:142-143,168-169`, `write.ts:90,159`) |
| 21 | Relatório: nenhum arquivo de `~/github/vibesim` alterado | OK | `git -C ~/github/vibesim status --short` → 2 arquivos com mudança só de modo, datados de 2026-12-10 19:44, anteriores à fase (arquivos da fase: 2026-12-24 12:18) |
| 22 | Relatório: fumaça extra, `top` instanciando `half adder` abre no vibesim com stderr vazio | NÃO VERIFICÁVEL | não repetido; ver "Não verificado" |
| 23 | Relatório: com `xvfb-run` o vibesim não abre (`Couldn't find matching GLX visual`) | NÃO VERIFICÁVEL | não repetido; ver "Não verificado" |
| 24 | Validações além das pedidas (recusa `Input Pin`/`Output Pin`/`Tunnel` em `components`; portas repetidas; `inputs` 2 a 32; `sel` 1 a 24; `bitmap`; `D Flip-Flop` com `width` ≠ 1; `Constant` negativa; ponta de `Splitter` sem bits; `mode` 0 a 255) | NÃO PEDIDO | `write.ts:39-56,91,109`; declaradas no relatório, menos o limite de `mode` (`write.ts:42`). Sem teste próprio |
| 25 | Quebra de coluna quando a altura passa de 80 unidades | NÃO PEDIDO | `layout.ts:45,177-181`; declarada no relatório; compatível com "componentes em colunas"; sem teste (nenhum teste tem componentes suficientes para abrir segunda coluna) |

## Falhas e lacunas
- Item 19: o relatório diz que tudo que é exportado tem JSDoc, sem exceções; cinco tipos exportados não têm (`model.ts:32,37,43`, `layout.ts:16,29`). Não é critério de aceite e a regra de documentação (funções, classes, componentes) está cumprida.
- Critério 6b é mais fraco do que parece: no vibesim `Open failed` vai só para a barra de estado; na saída de erro sai apenas o texto do erro (`src/app/app.cppm:350`). Um arquivo inválido também passa na contagem de `Open failed` (controle: stderr `line 1: record outside circuit`, 0 ocorrências). O item foi dado como OK porque o stderr ficou vazio e a captura mostra `Opened half.vsim`. Sugestão ao planejador: nas próximas fases, exigir "stderr vazio".
- Item 24: `writeVsim` recusa `Input Pin`, `Output Pin` e `Tunnel` em `components`, embora estejam em `VsimType`. O relatório já levanta isso como pendência para o planejador; afeta as fases seguintes se elas precisarem de túneis ou pinos próprios.
- Cobertura de teste ausente (não exigida pelos critérios): segunda coluna da disposição, `Register`, `D Flip-Flop`, `Comparator`, `Subtractor`, `Bit Extender`, `Controlled Buffer` (posições conferidas só por leitura, item 10) e as validações extras do item 24.
- A captura confirma que o arquivo abre e que os componentes aparecem; a simulação (valores de `s` e `c` ao mudar `a` e `b`) não foi exercitada, e a fase não pede.

## Não verificado
- Item 22: abrir um projeto com `Subcircuit` no vibesim. Não é critério de aceite e cada execução abre a janela do vibesim na tela do usuário (WSLg); limitei a duas aberturas (meio somador e controle negativo).
- Item 23: falha com `xvfb-run`. Não é critério de aceite; não repetido.
- Comando Arrange do vibesim sobre o arquivo gerado: exige interação com a interface; o relatório também não testou.

Arquivos temporários meus: `/tmp/vsimver.FnKGjC` (dentro do Ubuntu, fora do repositório).
