# Bloco 05 · Fase 05: Síntese pelo GHDL e tradução do resultado

Status: pendente

## Pedido

O tradutor `translateVhdl` (em `src/shared/vsim/`, fases 02 e 03 deste bloco) lê o VHDL do usuário e recusa VHDL comportamental (`case`, `generate`, processos combinacionais). Para exportar **qualquer VHDL sintetizável**, usar a síntese do GHDL: ela transforma o projeto em um VHDL simples e regular, que o mesmo tradutor consegue ler.

### O que o GHDL produz

Com a biblioteca de trabalho já compilada, o comando

```bash
ghdl synth --std=08 --workdir=<projeto>/.vhdlsim/work-08 -fsynopsys -frelaxed --out=raw-vhdl <entidade>
```

escreve na saída padrão um arquivo VHDL com uma entidade e uma arquitetura por entidade do projeto (a hierarquia é mantida). Conferido em 2026-12-10 com o GHDL 5.0.1. Trechos reais:

Contador de `examples/counter/counter.vhd`:

```vhdl
architecture rtl of counter is
  signal cnt : std_logic_vector (7 downto 0);
  signal n7 : std_logic_vector (7 downto 0);
  signal n8 : std_logic_vector (7 downto 0);
  signal n10 : std_logic_vector (7 downto 0);
  signal n15 : std_logic;
  signal n16 : std_logic;
  signal n18 : std_logic_vector (7 downto 0) := "00000000";
begin
  count <= cnt;
  tc <= n16;
  -- counter.vhd:17:10
  cnt <= n18; -- (isignal)
  -- counter.vhd:25:20
  n7 <= std_logic_vector (unsigned (cnt) + unsigned'("00000001"));
  -- counter.vhd:24:7
  n8 <= cnt when en = '0' else n7;
  -- counter.vhd:22:7
  n10 <= n8 when rst = '0' else "00000000";
  -- counter.vhd:31:25
  n15 <= '1' when cnt = "11111111" else '0';
  -- counter.vhd:31:16
  n16 <= '0' when n15 = '0' else '1';
  -- counter.vhd:21:5
  process (clk)
  begin
    if rising_edge (clk) then
      n18 <= n10;
    end if;
  end process;
end rtl;
```

Um `case` com quatro ramos seguido de um `generate` que inverte a ordem dos bits vira:

```vhdl
  n5 <= '1' when op = "00" else '0';
  n8 <= '1' when op = "01" else '0';
  n11 <= '1' when op = "10" else '0';
  n13 <= n11 & n8 & n5;
  -- mix.vhd:10:5
  with n13 select n14 <=
    n9 when "100",
    n6 when "010",
    n3 when "001",
    n12 when others;
  -- mix.vhd:17:41
  n16 <= t (3);
  n20 <= n19 & n18 & n17 & n16;
```

Instâncias aparecem como `u1 : entity work.ha port map (a => a, b => b, s => u1_c_s, c => u1_c_c);`.

Observações: genéricos já vêm resolvidos em números; antes de cada comando há um comentário `-- <arquivo>:<linha>:<coluna>` apontando para o código original; uma entidade inexistente faz o GHDL sair com código diferente de zero e mensagem `cannot find entity or configuration`; projetos que o GHDL não sintetiza (por exemplo com latch ou saída em alta impedância) também terminam com código diferente de zero e mensagens de erro.

### Fazer

1. **Main** (`src/main/ghdl/synth.ts`): `synthesize(projectDir, top, std, log): Promise<{ ok: boolean; vhdl?: string }>`.
   - se a pasta de trabalho não existir, registra `** Error: work library is empty — compile the project first.` e devolve `ok: false`;
   - executa o comando acima com `execFile` (não com `run` de `process.ts`, que mistura saída padrão e de erro), usando `findGhdl`, `stdArgs`, `workDir` e `toolEnv` de `src/main/ghdl/toolchain.ts`, com limite de 60 s;
   - sucesso: devolve o texto da saída padrão;
   - falha: envia cada linha da saída de erro ao Transcript como erro e devolve `ok: false`.
2. **Contrato**: método `synthesize(dir, top, std): Promise<{ ok: boolean; vhdl?: string }>` em `Api`, `METHODS` e `createHandlers`.
3. **Tradutor** (`src/shared/vsim/`): `translateSynthesized(vhdl: string, top: string): { project, problems }`, que reaproveita `translateVhdl` e acrescenta o que a saída do GHDL usa além do subconjunto das fases 02 e 03:
   - expressão qualificada `unsigned'("0001")` e `signed'(…)`, tratada como o literal;
   - valor inicial de sinal só com zeros (`:= "00000000"`, `:= '0'`), aceito e ignorado;
   - `subtype` de vetor declarado na arquitetura (aparece em `--out=vhdl`; em `raw-vhdl` não é esperado, mas não deve derrubar a leitura);
   - **local do problema**: quando um trecho não é suportado, `path` e `line` do problema vêm do comentário `-- <arquivo>:<linha>:<coluna>` imediatamente anterior, e não da linha do texto sintetizado; sem comentário, usar `path: '<synthesized>'` e a linha do texto.
4. O que o tradutor não entender da saída do GHDL (memórias, processos em outra forma, operadores não mapeados) vira problema, como no modo fiel; o projeto inteiro é recusado e todos os problemas são listados.

## Premissas

- Decisão do usuário (2026-12-10): a exportação terá dois modos escolhidos a cada exportação, **fiel** e **sintetizado**. Esta fase cria o motor do modo sintetizado; a escolha na interface é a Fase 06.
- `--out=raw-vhdl` em vez de `--out=verilog` ou `--out=dot`: é VHDL, mantém a hierarquia e os nomes das portas, e cai no subconjunto que o tradutor já lê. Assim há um tradutor só.
- A síntese exige o projeto compilado na pasta de trabalho; quem chama (Fase 06) compila antes, como o app já faz antes de simular.
- Padrão VHDL: o mesmo selecionado no app (`08` ou `93c`), passado a `stdArgs`.

## Depende de

- Bloco 05 · Fase 03 (aritmética e registradores no tradutor, que a saída do GHDL usa).

## Escopo

- Pode mexer: `src/main/ghdl/synth.ts` (novo), `src/main/ipc/handlers.ts`, `src/shared/contract.ts`, `src/shared/vsim/` (tradutor e analisadores), `tests/shared/vsim-translate.test.ts`, `tests/main/ghdl.test.ts`.
- Não mexer: `src/main/ghdl/simulate.ts`, `compile.ts`, `process.ts`, `src/shared/vsim/model.ts`, `layout.ts`, `write.ts` (só usar), `src/renderer/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa com o GHDL instalado.
- [ ] 2. Teste (sem GHDL): o trecho do contador acima, completado com a declaração da entidade, passa por `translateSynthesized` sem problemas e gera um circuito com um `Register`, um `Adder`, um `Comparator` e `Multiplexer`; `writeVsim` grava o resultado sem lançar erro.
- [ ] 3. Teste (sem GHDL): o trecho com `with n13 select` passa sem problemas e gera um `Multiplexer` com `sel=3`.
- [ ] 4. Teste (sem GHDL): um comando não suportado precedido de `-- alu.vhd:42:7` gera um problema com `path` terminando em `alu.vhd` e `line` igual a 42.
- [ ] 5. Teste de integração em `tests/main/ghdl.test.ts` (pulado sem GHDL): depois de compilar `examples/counter`, `synthesize(dir, 'counter', '08', log)` devolve `ok: true` e um texto que contém `entity counter`; para a entidade `nope` devolve `ok: false`.
- [ ] 6. `synthesize` aparece em `Api`, em `METHODS` e em `createHandlers`.
