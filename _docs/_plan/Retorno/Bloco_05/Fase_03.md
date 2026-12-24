# Retorno · Bloco 05 · Fase 03

Status: implementada

## O que foi feito
- `src/shared/vsim/expr.ts`: expressões novas: literal inteiro, `+` e `-` (mesma precedência de `&`, da esquerda para a direita), comparações `<`, `>`, `<=`, `>=` (além de `=` e `/=`), conversões `unsigned(x)`, `signed(x)`, `std_logic_vector(x)`, `to_unsigned(n, w)`, `to_signed(n, w)` e `resize(x, w)`. Aceita também `(sinal'range => '1')` como `(others => '1')`. Multiplicação, divisão (`/`, `mod`, `rem`), `**`, deslocamentos e `abs` são recusados com mensagem própria.
- `src/shared/vsim/parse.ts`: processo com relógio no molde da fase vira o comando `Registers` (borda por `rising_edge`, `falling_edge` ou `clk'event and clk = '1'/'0'`, reset assíncrono, reset síncrono, habilitação, vários sinais por processo). Recusas com linha: processo combinacional (linha do `process`), `case`, `variable`, `wait`, laço, valor de reset diferente de zero, forma fora do molde, valor inicial de sinal diferente de zero. Portas e sinais passam a guardar se são `signed`.
- `src/shared/vsim/translate.ts`: `Register` por sinal registrado (`mode` 0 ou 1, `clr`, `en`, `Multiplexer` + `Constant` zero para o reset síncrono), `Adder`, `Subtractor`, `Comparator` (`mode` 1 quando há operando `signed`; `lt`/`gt`/`eq`, com `NOT` ou `OR` conforme o operador), `Bit Extender` (`mode` 0 ou 2), recusa de `resize` que reduz e de operandos de larguras diferentes. A análise de realimentação combinacional passou a tratar `Register` como corte do caminho e `Adder`, `Subtractor`, `Comparator` e `Bit Extender` como dependência de todos os bits.
- `tests/shared/vsim-translate.test.ts`: 9 testes novos e 3 ajustados (ver "Pendências", item 3).

Decisões tomadas dentro do pedido, para o verificador conferir:
- **Reset síncrono junto com habilitação:** o pino `en` do `Register` recebe `OR(reset síncrono, habilitação)`, não só a habilitação. Sem isso, o registrador não zeraria com a habilitação em 0, ao contrário do VHDL (é o caso do `examples/counter`).
- **`=` e `/=` com mais de 1 bit** passaram a gerar `Comparator` (saída `eq`), como manda a tabela da fase; antes (Fase 02) geravam `XNOR` + `Splitter` + `AND`. Com 1 bit continua como na Fase 02 (o próprio fio, `NOT`, `XNOR` ou `XOR`), o que mantém `rst = '1'` ligado direto em `clr`.
- **`(sinal'range => bit)`** foi aceito porque o `examples/counter/counter.vhd` usa essa forma; sem isso o item 2 cairia no contador escrito no teste.

## Documentação de código (se `etapas.documentar_codigo`)
- `src/shared/vsim/expr.ts`, `src/shared/vsim/parse.ts`, `src/shared/vsim/translate.ts`: cabeçalhos de módulo atualizados; JSDoc nas funções, tipos e métodos novos · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `Expr` (`expr.ts`) · Chaves novas: variantes `integer` (`value`), `arith` (`op`, `left`, `right`), `convert` (`signed`, `arg`), `resize` (`arg`, `width`); em `compare`, `equal: boolean` foi trocado por `op` · Valores controlados: `CompareOp` = `=`, `/=`, `<`, `>`, `<=`, `>=`; `arith.op` = `+`, `-` · Origem única de: a expressão analisada. `to_unsigned`/`to_signed` não têm variante própria: viram `convert` sobre um `literal`.
- Estrutura: `Registers` (`parse.ts`), novo membro de `Statement` · Chaves: `kind` (`'registers'`), `line`, `clock`, `falling`, `reset?`, `clear?`, `enable?`, `assigns[]` (`target`, `value`) · Valores controlados: `kind` · Origem única de: um processo com relógio; relógio, borda e condições ficam uma vez por processo, não por sinal.
- Estrutura: `PortDecl` e `SignalDecl` (`parse.ts`) · Chave nova: `signed: boolean` · Origem única de: o tipo declarado (usado para o `mode` do `Comparator` e do `Bit Extender`).

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa | passou | `npm run typecheck` → saída 0 · `npm test` → `Test Files 34 passed (34)`, `Tests 304 passed (304)`, saída 0 |
| 2 | `examples/counter/counter.vhd` traduzido sem problemas, com um `Register` e um `Adder` | passou | `npx vitest run tests/shared/vsim-translate.test.ts` → `22 passed`; teste "translates the counter of examples/counter into a Register fed by an Adder" lê o arquivo real do repositório (não foi preciso contador equivalente) |
| 3 | Reset assíncrono ativo em `'0'` gera `NOT` ligado ao `clr` | passou | mesmo comando; teste "puts a NOT before clr for an asynchronous reset active in 0" |
| 4 | `falling_edge(clk)` gera `Register` com `mode` 1 | passou | mesmo comando; teste "makes a Register of mode 1 for falling_edge, also for a 1-bit signal" |
| 5 | `y <= '1' when a < b else '0';` com `unsigned(3 downto 0)` gera `Comparator` `width` 4, `mode` 0, saída `lt` | passou | mesmo comando; teste "compares unsigned values with a Comparator of mode 0, using lt" |
| 6 | Processo combinacional com `case` devolve `project: null` e um problema na linha do `process` | passou, com diferença de texto | mesmo comando; teste "refuses a combinational process with case, at the line of the process". A mensagem está em inglês e cita "combinational process", não "processo combinacional" (ver Pendências, item 1) |

Fumaça: todo circuito dos testes novos que traduz sem problemas também passa por `writeVsim` sem erro (feito pelo `circuitOf` e, no contador, por chamada direta).

Não testado: abrir no vibesim um `.vsim` com `Register`, `Adder`, `Comparator` ou `Bit Extender`. Não é item do checklist desta fase e não foi rodado.

## Pendências / dúvidas
1. **Idioma da mensagem do item 6.** O checklist pede que a mensagem cite "processo combinacional"; o perfil do projeto manda textos em inglês e todas as mensagens do tradutor (Fase 02) estão em inglês. Mantive inglês: "a combinational process (one without a clock edge) is not supported; rewrite it with concurrent assignments ("when ... else", "with ... select") or export in synthesized mode". Se o texto em português for mesmo o desejado, é decisão do planejador (e valeria para todas as mensagens).
2. **`set` assíncrono de 1 bit.** A fase lista como recusado só o `set` em registrador de mais de 1 bit, mas não diz como mapear o de 1 bit (a premissa manda usar `Register`, que não tem `set`). Todo valor de reset diferente de zero é recusado, com qualquer largura.
3. **Testes da Fase 02 ajustados**, porque o comportamento pedido mudou: (a) o teste de recusa de processo usava um registrador, agora aceito; passou a usar um processo combinacional; (b) o teste de `when/else` esperava `XNOR` + `AND` para `op = "10"`; agora espera `Comparator`; (c) o teste que lista recusas usava `a + b` e `a < b`, agora aceitos; passou a usar `a * b` e `a sll 1`.
4. **Limites do molde**, recusados com mensagem e linha: mais de dois ramos dentro da borda (ex.: carga + contagem com `if load … elsif en …` em que o primeiro ramo não é zero), `if` aninhado além do molde, comandos depois do `if` da borda, sinal atribuído em um ramo e não no outro (reset e carga precisam cobrir os mesmos sinais). Contador com carga paralela escrito assim só sai no modo sintetizado.
5. **Sinal de menos unário** (`-a`, `a + (-1)`) continua recusado; só `to_signed` aceita inteiro negativo.
6. **Lista de sensibilidade** do processo não é conferida (o GHDL já compila o projeto antes).
7. **Manual do usuário:** o subconjunto de VHDL aceito na exportação mudou; quando a exportação chegar à interface, a `documentador-manual` precisa descrever o molde de registrador e as operações aceitas.
