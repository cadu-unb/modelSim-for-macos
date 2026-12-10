# Bloco 05 · Fase 03: Registradores e aritmética básica no tradutor

Status: pendente

## Pedido

A Fase 02 deste bloco criou `translateVhdl` em `src/shared/vsim/`, que traduz VHDL estrutural e de fluxo de dados para o modelo de circuito do vibesim e recusa qualquer `process`. Ampliar o subconjunto com o mínimo de VHDL sequencial e aritmético que aparece em exercícios de sistemas digitais: registradores descritos por um processo em molde fixo, soma, subtração e comparações.

### Processo com relógio (molde aceito)

```vhdl
process (clk, rst)                       -- lista de sensibilidade: clk, e rst se houver reset assíncrono
begin
  if rst = '1' then                      -- opcional: reset assíncrono, ativo em '1' ou em '0'
    q <= (others => '0');                -- valor de reset: só zeros
  elsif rising_edge(clk) then            -- ou falling_edge(clk), ou clk'event and clk = '1' / '0'
    if clr = '1' then                    -- opcional: reset síncrono (só zeros)
      q <= (others => '0');
    elsif en = '1' then                  -- opcional: habilitação
      q <= <expressão>;
    end if;
  end if;
end process;
```

- Sem reset assíncrono, o processo começa direto em `if rising_edge(clk) then`.
- Mais de um sinal pode ser atribuído no mesmo processo; cada um vira um registrador.
- A expressão à direita é qualquer expressão combinacional aceita pelo tradutor (as da Fase 02 mais as desta fase), podendo usar o próprio sinal registrado (ex.: `q <= q + 1`).

Mapeamento, usando os componentes do vibesim (pinos e semântica na Fase 01 deste bloco):

| VHDL | Circuito |
|---|---|
| sinal registrado de qualquer largura | `Register` com `width`; `D` = expressão, `clk` = relógio, `Q` = o sinal |
| `falling_edge` | `Register` com `mode=1` |
| reset assíncrono ativo em `'1'` | ligado direto em `clr` |
| reset assíncrono ativo em `'0'` | `NOT` antes de `clr` |
| habilitação `en = '1'` | ligado em `en` (ativo em `'0'`: `NOT` antes) |
| reset síncrono | `Multiplexer` (`sel=1`) antes de `D`, escolhendo entre a expressão e um `Constant` zero |

### Aritmética e comparações

Para operandos `unsigned`, `signed` ou `std_logic_vector` de mesma largura, e um operando podendo ser literal inteiro:

| VHDL | Circuito |
|---|---|
| `a + b`, `a + 1` | `Adder` (`A`, `B`, saída `out`; `cin` e `cout` desligados) |
| `a - b`, `a - 1` | `Subtractor` |
| `a = b`, `a /= b` | `Comparator`, saída `eq` (com `NOT` para `/=`) |
| `a < b`, `a > b`, `a <= b`, `a >= b` | `Comparator` com `mode=0` para `unsigned` e `std_logic_vector`, `mode=1` para `signed`; saídas `lt` / `gt`, combinadas com `eq` por `OR` para `<=` e `>=` |
| `unsigned(x)`, `signed(x)`, `std_logic_vector(x)` | sem componente (mesmo fio) |
| `to_unsigned(n, w)`, `to_signed(n, w)` com n literal | `Constant` |
| `resize(x, w)` aumentando a largura | `Bit Extender` com `mode=0` para `unsigned` e `mode=2` para `signed` |

As comparações passam a valer também como condição de `when … else` e dos `if` do molde.

### Continua recusado (problema com arquivo e linha)

Processo combinacional (`process (all)` ou sem borda de relógio), `case`, `variable`, `wait`, laços, valor de reset diferente de zero, valor inicial de sinal diferente de zero (o estado no vibesim sempre começa em 0), `set` assíncrono em registrador de mais de 1 bit, multiplicação, divisão, deslocamentos, `resize` reduzindo a largura, e operandos de larguras diferentes sem `resize`.

A mensagem de cada problema diz o que foi encontrado e, quando houver, a forma aceita (ex.: "processo combinacional: reescreva com atribuição concorrente `when … else`, ou exporte no modo sintetizado").

## Premissas

- Decisão do usuário (2026-12-10): a exportação terá dois modos, escolhidos a cada exportação: **fiel** (este tradutor, sobre o VHDL do usuário) e **sintetizado** (o GHDL sintetiza e o resultado passa por este mesmo tradutor). O que este tradutor recusa no modo fiel, como processo combinacional com `case`, o usuário pode exportar no modo sintetizado; as mensagens de recusa devem dizer isso.
- Molde fixo em vez de análise geral de processos: cobre contador, registrador e registrador de deslocamento escritos do jeito ensinado em disciplina, com regras simples de explicar.
- Reset só com zeros porque o `Register` do vibesim só zera; aceitar outros valores exigiria lógica extra que mudaria o circuito esperado pelo aluno.
- `Register` também para sinais de 1 bit: tem habilitação e `clr`, que o `D Flip-Flop` não tem.

## Depende de

- Bloco 05 · Fase 02.

## Escopo

- Pode mexer: `src/shared/vsim/` (tradutor e analisadores), `tests/shared/vsim-translate.test.ts`.
- Não mexer: `src/shared/vsim/model.ts`, `layout.ts` e `write.ts` (só usar; mudança necessária vira pendência no retorno), `src/main/`, `src/renderer/`, `package.json`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Teste: `examples/counter/counter.vhd` (o contador de exemplo do repositório) é traduzido sem problemas, e o circuito tem um `Register` e um `Adder`; se o arquivo usar algo fora do subconjunto, o teste usa um contador equivalente escrito no próprio teste e o retorno registra o que impediu.
- [ ] 3. Teste: registrador com reset assíncrono ativo em `'0'` gera um `NOT` ligado ao pino `clr` do `Register`.
- [ ] 4. Teste: registrador com `falling_edge(clk)` gera `Register` com `mode` igual a 1.
- [ ] 5. Teste: `y <= '1' when a < b else '0';` com `a`, `b` `unsigned(3 downto 0)` gera um `Comparator` de `width` 4 com `mode` 0, usando a saída `lt`.
- [ ] 6. Teste: um processo combinacional com `case` devolve `project: null` e um problema cuja mensagem cita "processo combinacional", com a linha do `process`.
