# Bloco 05 · Fase 02: Tradutor de VHDL estrutural e de fluxo de dados para o modelo de circuito

Status: pendente

## Pedido

Traduzir VHDL "lógico" (estrutural e de fluxo de dados, sem processos) para o modelo de circuito do vibesim criado na Fase 01 deste bloco (`VsimProject`, `VsimCircuit`, `VsimComponent` em `src/shared/vsim/model.ts`; gravado por `writeVsim` em `src/shared/vsim/write.ts`). Código puro em `src/shared/vsim/`, com testes.

### Entrada e saída

`translateVhdl(sources: { path: string; text: string }[], top: string): { project: VsimProject | null; problems: Problem[] }`, com `Problem = { path: string; line: number; message: string }`.

- Cada entidade usada (o `top` e as que ele instancia, em cadeia) vira um `VsimCircuit` com o nome da entidade. O `main` é o `top`.
- Se houver qualquer problema, `project` é `null` e `problems` lista **todos** os trechos não suportados, com arquivo e linha.

### Subconjunto aceito

**Entidade e sinais**
- Portas `in` e `out` dos tipos `std_logic`, `std_ulogic`, `bit`, e vetores `std_logic_vector`, `std_ulogic_vector`, `bit_vector`, `unsigned`, `signed` com faixa `(N downto 0)`, sendo N um número ou um genérico inteiro com valor padrão.
- Declarações de `signal` dos mesmos tipos na arquitetura. Uma arquitetura por entidade (havendo mais de uma, usa-se a última do arquivo e registra-se isso como problema apenas se elas tiverem nomes diferentes e nenhuma configuração).
- Largura máxima de 64 bits.

**Atribuições concorrentes**
- `y <= expressão;` com: `and`, `or`, `nand`, `nor`, `xor`, `xnor`, `not`, parênteses, nomes de sinais e portas, bit indexado `a(3)`, fatia `a(7 downto 4)`, concatenação `&`, literais `'0'`, `'1'`, `"0101"`, `x"A5"`, `(others => '0')`, `(others => '1')`.
- Condicional: `y <= a when <cond> else b when <cond> else c;`, com condição formada por `sinal = literal`, `sinal /= literal`, `sinal = sinal` (1 bit) e `and`, `or`, `not` entre condições.
- Selecionada: `with s select y <= a when "00", b when "01", c when others;`.
- A cláusula `after <tempo>` é aceita e descartada.

**Instanciação**
- `rótulo : entity work.<entidade> port map (...)` e `rótulo : <componente> port map (...)`, com associação por nome ou por posição, e `open` em saídas.

### Mapeamento

| VHDL | Componente do vibesim |
|---|---|
| `and`, `or`, `xor`, `nand`, `nor`, `xnor` | porta de mesmo nome, `width` igual à largura dos operandos; operadores iguais em cadeia (`a and b and c`) viram uma só porta com `inputs` = número de operandos (vale para `and`, `or`, `xor`) |
| `not` | `NOT` |
| cópia simples `y <= a;` | `Buffer` com `width` igual à largura do sinal |
| literal | `Constant` com `width` e `value` |
| bit indexado, fatia, concatenação | `Splitter` com `bitmap` explícito |
| `when … else` | cadeia de `Multiplexer` com `sel=1`; cada condição vira lógica de 1 bit (comparação com literal: `XNOR` bit a bit e `AND`, ou `NOT` para 1 bit) |
| `with … select` | um `Multiplexer` com `sel` = largura do seletor; entradas não citadas recebem o valor de `others` |
| instanciação | `Subcircuit` com `sub` = nome da entidade e `label` = rótulo |
| porta da entidade | `inputs` / `outputs` do circuito |

Fios: usar o nome do sinal ou da porta VHDL como nome do fio; fios intermediários recebem nomes gerados (`n1`, `n2`, …) que não colidam com nomes do código.

### Recusado (vira problema com arquivo e linha)

`process`, `generate`, `function`, `procedure`, `block`, portas `inout` ou `buffer`, faixas `to`, tipos enumerados, registros e matrizes, `generic map` com valor diferente do padrão, atribuição de `'Z'`, `'X'`, `'U'` ou `'-'`, aritmética e comparações de ordem (`+`, `-`, `<`, `>`), entidade instanciada que não está nos arquivos, e realimentação combinacional (um sinal que depende de si mesmo sem registrador).

## Premissas

- Decisão do usuário (2026-12-10): a exportação terá **dois modos, escolhidos pelo usuário a cada exportação**. Modo **fiel**: este tradutor lê o VHDL do usuário, mantém nomes e hierarquia, e recusa o que está fora do subconjunto. Modo **sintetizado**: o GHDL sintetiza o projeto (aceita qualquer VHDL sintetizável, como `case` e `generate`) e o resultado passa por este mesmo tradutor. O tradutor é um só; por isso precisa de mensagens claras sobre o que recusa.
- O tradutor recusa o projeto inteiro quando encontra algo fora do subconjunto, listando tudo de uma vez: um circuito exportado pela metade simularia errado no vibesim sem avisar.
- Entidade vira subcircuito (a hierarquia é mantida), para o desenho no vibesim espelhar o código do aluno.
- Faixas `to` são recusadas nesta fase porque invertem a ordem dos bits e pedem um mapeamento à parte.
- A análise de VHDL reaproveita `stripComments` de `src/shared/vhdl/scan.ts`; o analisador de expressões é novo e fica em `src/shared/vsim/`.

## Depende de

- Bloco 05 · Fase 01.

## Escopo

- Pode mexer: `src/shared/vsim/` (arquivos novos: analisador de VHDL, analisador de expressões, tradutor), `tests/shared/vsim-translate.test.ts` (novo).
- Não mexer: `src/shared/vsim/model.ts`, `layout.ts` e `write.ts` (só usar; mudança necessária vira pendência no retorno), `src/shared/vhdl/` (só usar), `src/main/`, `src/renderer/`, `package.json`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Teste: um meio somador (`s <= a xor b; c <= a and b;`) vira um circuito com 2 entradas, 2 saídas, um `XOR` e um `AND`, sem problemas, e `writeVsim` grava o resultado sem lançar erro.
- [ ] 3. Teste: um somador completo que instancia dois meio somadores (`entity work.half_adder`) vira dois circuitos; o do topo tem dois `Subcircuit` com `sub` igual a `half_adder` e um `OR`.
- [ ] 4. Teste: `with sel select y <= a when "00", b when "01", c when others;` com `sel` de 2 bits vira um `Multiplexer` com `sel=2` cujas entradas 2 e 3 recebem o mesmo fio de `c`.
- [ ] 5. Teste: `y <= a(7 downto 4) & b(3 downto 0);` gera `Splitter` com `bitmap` correto, e a largura do fio `y` é 8.
- [ ] 6. Teste: um arquivo com um `process` e uma porta `inout` devolve `project: null` e dois problemas, cada um com o caminho do arquivo e a linha certa.
