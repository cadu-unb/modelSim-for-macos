# Verificação · Bloco 05 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 3

Verificação isolada (sem o histórico de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, em 2026-12-24.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` com saída 0 e `npm test` passa | OK | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 34 passed (34)`, `Tests 295 passed (295)`, `test exit=0` |
| 2 | Critério 2: meio somador vira 2 entradas, 2 saídas, um `XOR` e um `AND`, sem problemas, e `writeVsim` não lança | OK | `tests/shared/vsim-translate.test.ts:48-61` (compara `inputs`, `outputs` e a lista inteira de componentes; `writeVsim` em `:59`); `npx vitest run tests/shared/vsim-translate.test.ts --reporter=verbose` → `✓ turns a half adder into one XOR and one AND` |
| 3 | Critério 3: somador completo com dois `entity work.half_adder` vira dois circuitos; topo com dois `Subcircuit` (`sub` = `half_adder`) e um `OR` | OK | `tests/shared/vsim-translate.test.ts:63-79` (`circuits` = `['full_adder', 'half_adder']`, componentes do topo em `:73-77`); mesma execução → `✓ keeps the hierarchy: a full adder made of two half adders` |
| 4 | Critério 4: `with sel select` de 2 bits vira um `Multiplexer` com `sel=2`, entradas 2 e 3 no fio de `c` | OK | `tests/shared/vsim-translate.test.ts:93-101` (`sel: 2`, `in2: 'c'`, `in3: 'c'`); `✓ turns with/select into one Multiplexer, ...`; código em `src/shared/vsim/translate.ts:266-294` |
| 5 | Critério 5: `y <= a(7 downto 4) & b(3 downto 0);` gera `Splitter` com `bitmap` correto e `y` com 8 bits | OK | `tests/shared/vsim-translate.test.ts:103-112` (`outputs` = `y` de 8 bits; bitmaps `[1,1,1,1,0,0,0,0]`, `[0,0,0,0,1,1,1,1]` e junção `[0,0,0,0,1,1,1,1]` com `end0` = metade baixa); `✓ turns slices and concatenation into Splitters with explicit bitmaps`; sonda própria `y <= a(3)` em vetor de 4 bits → `bitmap=1,1,1,0` |
| 6 | Critério 6: `process` + porta `inout` devolve `project: null` e dois problemas com caminho e linha certos | OK | `tests/shared/vsim-translate.test.ts:114-144` (linhas 8 e 14, depois de comentário de bloco de duas linhas; mensagens casam `inout` e `process`); `✓ refuses a process and an inout port, with file and line` |
| 7 | Assinatura `translateVhdl(sources, top): { project, problems }` e `Problem = { path, line, message }` | OK | `src/shared/vsim/translate.ts:470`; `src/shared/vsim/parse.ts:10-14` |
| 8 | Arquivos novos existem: `expr.ts`, `parse.ts`, `translate.ts`, `vsim-translate.test.ts` | OK | `git status --short` → `?? src/shared/vsim/`, `?? tests/shared/vsim-translate.test.ts`; `ls src/shared/vsim` lista os três |
| 9 | Arquivo de teste tem 13 testes e todos passam | OK | `npx vitest run tests/shared/vsim-translate.test.ts` → `Tests 13 passed (13)` |
| 10 | `tokenize` reaproveita `stripComments` de `src/shared/vhdl/scan.ts` | OK | `src/shared/vsim/expr.ts:6` e `:34` |
| 11 | Escopo: `model.ts`, `layout.ts`, `write.ts` não alterados; nada fora de `src/shared/vsim/` e do teste | OK | data de modificação dos três = 12:18:02, anterior à verificação da Fase 01 (12:21:59); os arquivos da fase são de 12:29 a 12:33; `git diff --stat` vazio (nenhum arquivo versionado alterado) |
| 12 | Recusados do pedido viram problema com arquivo e linha (`process`, `generate`, `function`, `procedure`, `block`, `inout`/`buffer`, faixa `to`, tipos, `generic map` diferente do padrão, `'Z'`, aritmética, comparação de ordem, entidade ausente, realimentação) | OK | testes `:114-144`, `:224-249`, `:251-259`; sonda própria: `buffer` (linha 4), `function` (7), `procedure` (8), `record` (9), `array` (10), `'Z'` (12), `block` (13), `a - a` (14), `f(a)` (15), todos com `project: null`; faixa `to` em expressão → problema na linha 9 |
| 13 | Largura máxima de 64 bits | OK | `src/shared/vsim/parse.ts:188`; sonda: vetor `(64 downto 0)` → `a width of 65 bits is not supported (1 to 64)`; vetor `(63 downto 0)` → sem problemas |
| 14 | Mapeamento: cadeia `and` vira uma porta de 3 entradas, `not` → `NOT`, cópia → `Buffer`, literal → `Constant`, `after` descartado | OK | `tests/shared/vsim-translate.test.ts:146-162` passa; `src/shared/vsim/translate.ts:153-186` |
| 15 | `when … else` vira cadeia de `Multiplexer` com `sel=1`, a primeira condição vencendo; comparação com literal vira `NOT` (1 bit) ou `XNOR` + `AND` | OK | teste `:164-183` passa; sonda `y <= a when s = '1' and not (r /= '0') else b when s = r else '0'` → `AND(s, NOT r)` no mux externo, `XNOR(s, r)` no interno |
| 16 | Fios gerados (`n1`, `n2`, …) não colidem com nomes do código | OK | `src/shared/vsim/translate.ts:51-58`; sonda com `signal n1` declarado → gerados `n2`, `n3` |
| 17 | Realimentação analisada bit a bit; carry em cascata não é tomado por realimentação | OK | teste `:185-210` passa (`bitmap` da junção `[0, 1, 2]`); sonda com instância cuja saída volta à própria entrada → `combinational feedback: "q" depends on itself` |
| 18 | Mais de uma arquitetura: problema só com nomes diferentes e sem configuração | OK | `src/shared/vsim/translate.ts:495-498`; sonda com arquiteturas `x` e `z` → `entity "t" has 2 architectures (x, z) and no configuration says which one to use` |
| 19 | Documentação de código: funções e classes públicas novas com docstring; cabeçalho de módulo nos três arquivos | OK | `expr.ts:1-5`, `:8`, `:30`, `:62`, `:140-143`, `:237-242`; `parse.ts:1-5`, `:112-115`, `:218-221`, `:356-361`; `translate.ts:1-6`, `:461-469` |
| 20 | Alvo parcial (`c(0) <= ...`, saída de instância em bit ou fatia) com `Splitter` de junção | NÃO PEDIDO | `src/shared/vsim/translate.ts:229-244` e `:327-340`; declarado no retorno; o pedido só cita `y <= expressão` |
| 21 | Comparação entre dois sinais de vários bits e `/=` de vários bits | NÃO PEDIDO | `src/shared/vsim/translate.ts:208-220`; declarado no retorno; o pedido cita `sinal = sinal` só para 1 bit |
| 22 | Limites e extras: seletor de `with … select` até 8 bits, árvore de portas acima de 32 operandos, `+`/`-`/`*` em faixas com genérico, recusa de `constant`/`alias`/`attribute`, `assert` ignorado, escolhas com `\|` | NÃO PEDIDO | `src/shared/vsim/translate.ts:14-16`, `:172-180`; `src/shared/vsim/expr.ts:144-167`; `src/shared/vsim/parse.ts:391-393`, `:411-412`, `:301`; declarados no retorno (menos `\|`) |
| 23 | O circuito gerado simula certo no vibesim (`Splitter` nos dois sentidos, `XOR` de 3 entradas como paridade ímpar) | NÃO VERIFICÁVEL | não há vibesim neste ambiente; o próprio retorno lista como pendência |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Imprecisão do retorno: ele diz "JSDoc em tudo que é exportado", com exceção só para `PortDecl` e `SignalDecl`. Também não têm bloco de documentação próprio os tipos exportados `Token` (`expr.ts:18`), `GateOp` (`expr.ts:111`), `Expr` (`expr.ts:113`), `EntityDecl` (`parse.ts:30`), `Instance` (`parse.ts:72`), `Statement` (`parse.ts:83`) e `ArchitectureBody` (`parse.ts:85`). São tipos, não funções nem classes, então não é FALHA pela regra de conferência.
- Um problema pode puxar outro: uma porta recusada (largura 65, por exemplo) sai da lista de portas e cada uso dela gera um segundo problema (`"a" is not a port or signal of this entity`). Não contraria o pedido, mas a lista fica mais longa que a causa.
- Sinal lido e nunca acionado não gera problema (fio solto no desenho); o retorno já registra.
- Declaração `component` não é conferida contra a entidade de mesmo nome, e configuração (`for … use`) não é interpretada: havendo qualquer `configuration` para a entidade, usa-se a última arquitetura sem aviso (`translate.ts:496`).

## Não verificado
- Comportamento no vibesim de verdade (item 23): só foi conferido o modelo em memória e que `writeVsim` grava sem lançar erro.
- `model.ts`, `layout.ts` e `write.ts` estão fora do git (pasta `src/shared/vsim/` ainda não versionada); a conferência de que não mudaram foi pela data de modificação, não por `git diff`.
