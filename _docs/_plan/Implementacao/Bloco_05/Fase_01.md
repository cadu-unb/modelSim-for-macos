# Bloco 05 · Fase 01: Modelo de circuito e gravador do formato `.vsim`

Status: pendente

## Pedido

O vibesim é um simulador de circuitos lógicos no estilo do Logisim (outro projeto do usuário, em `~/github/vibesim`). Ele abre arquivos de texto `.vsim`. O objetivo do bloco é exportar projetos VHDL deste app para esse formato. Esta fase cria a base: um **modelo de circuito** em memória e a função que o grava como texto `.vsim`. A tradução de VHDL para o modelo é das fases seguintes.

Tudo é código puro em `src/shared/vsim/` (sem Electron, Node ou React), com testes em `tests/shared/vsim.test.ts`.

### Modelo (`src/shared/vsim/model.ts`)

```ts
export interface VsimProject { main: string; circuits: VsimCircuit[] }
export interface VsimCircuit {
  name: string
  inputs: VsimPort[]            // ordem de declaração
  outputs: VsimPort[]
  components: VsimComponent[]
}
export interface VsimPort { name: string; width: number }   // o nome é também o nome do fio ligado a ela
export interface VsimComponent {
  type: VsimType
  width?: number                // largura dos dados (padrão 1)
  inputs?: number               // nº de entradas da porta lógica / nº de pontas do Splitter
  sel?: number                  // bits de seleção do Multiplexer
  width2?: number               // largura de saída do Bit Extender
  mode?: number
  value?: bigint                // Constant
  bitmap?: number[]             // Splitter
  sub?: string                  // Subcircuit: nome do circuito instanciado
  label?: string
  pins: Record<string, string>  // nome do pino -> nome do fio; pino ausente fica desligado
}
```

`VsimType` é a união dos nomes da tabela de pinos abaixo. Um **fio** é identificado pelo nome; todos os pinos com o mesmo nome de fio dentro de um circuito estão ligados.

### Formato do arquivo

Texto simples, um registro por linha, campos separados por espaço, linhas terminadas em `\n`:

```
vsim 1
main <nome do circuito principal>
circuit <nome>
c <Tipo> <x> <y> <facing> chave=valor ...
end
```

- Vários blocos `circuit … end` por arquivo. Um componente `Subcircuit` instancia outro circuito pelo nome (`sub=`).
- **Codificação de textos** (nomes de circuito, de tipo, `label`, `sub`): cada byte UTF-8 menor ou igual a 0x20, igual a `%` ou `=`, ou maior ou igual a 0x7F vira `%XX` com hexadecimal maiúsculo. O texto vazio é escrito como `%`. Exemplos: `Input Pin` → `Input%20Pin`; `D Flip-Flop` → `D%20Flip-Flop`; `full adder` → `full%20adder`.
- `x`, `y`: inteiros em unidades de grade. `facing`: 0 = leste (padrão), 1 = sul, 2 = oeste, 3 = norte.
- Chaves usadas aqui: `width`, `inputs`, `sel`, `width2`, `mode` (decimal); `value` (hexadecimal, sem prefixo); `label`, `sub` (texto codificado); `bitmap` (decimais separados por vírgula).
- **Não existe lista de ligações.** A ligação é geométrica: dois pinos no mesmo ponto da grade estão ligados, e todos os componentes `Tunnel` com o mesmo `label` no mesmo circuito formam um fio. Por isso o gravador **não escreve fios** (`w`): ele põe um `Tunnel` em cima de cada pino ligado, com `label` igual ao nome do fio e `width` igual à largura do fio.
- Todos os pinos de um fio precisam ter a mesma largura, inclusive os `Tunnel`; senão o vibesim marca o fio como erro.
- Largura máxima de um barramento: 64 bits.

### Posição dos pinos (para `facing` 0, relativa à posição do componente)

| Tipo | Pinos (nome: deslocamento x,y) |
|---|---|
| `Input Pin` | `out`: 0,0 |
| `Output Pin` | `in`: 0,0 |
| `Constant` | `out`: 0,0 |
| `Tunnel` | 0,0 |
| `AND`, `OR`, `XOR`, `NAND`, `NOR`, `XNOR` | `out`: 0,0 · entradas `in0`…`in(n-1)`: -4, -(n-1)+2·i (n = `inputs`, de 2 a 32) |
| `NOT`, `Buffer` | `out`: 0,0 · `in`: -3,0 |
| `Controlled Buffer` | `out`: 0,0 · `in`: -3,0 · `ctrl`: -2,2 |
| `Multiplexer` | `out`: 0,0 · `sel`: -2,h · entradas `in0`…`in(n-1)`: -4,off(i) |
| `Splitter` | `combined`: 0,0 · pontas `end0`…`end(k-1)`: 2, sp·(i+1) |
| `Bit Extender` | `in`: -4,0 · `out`: 0,0 |
| `Adder` | `out`: 0,0 · `A`: -4,-1 · `B`: -4,1 · `cin`: -2,-2 · `cout`: -2,2 |
| `Subtractor` | `out`: 0,0 · `A`: -4,-1 · `B`: -4,1 · `bin`: -2,-2 · `bout`: -2,2 |
| `Comparator` | `gt`: 0,-1 · `eq`: 0,0 · `lt`: 0,1 · `A`: -4,-1 · `B`: -4,1 |
| `D Flip-Flop` | `D`: 0,1 · `clk`: 0,5 · `Q`: 4,1 · `nQ`: 4,5 · `set`: 2,0 · `reset`: 2,6 |
| `Register` | `D`: 0,1 · `en`: 0,3 · `clk`: 0,5 · `Q`: 4,1 · `clr`: 2,6 |
| `Subcircuit` | entradas à esquerda: 0, 1+2·i · saídas à direita: bw, 1+2·i |

Detalhes:

- **Multiplexer**: n = 2^`sel`; h = ⌊n/2⌋ + 1. `off(i)`: para n ímpar, i − ⌊n/2⌋; para n par, i − n/2 se i < n/2, senão i − n/2 + 1 (a linha do meio é pulada). Com `sel=1`: entradas em y = −1 e +1, `sel` em (−2, 2).
- **Splitter**: `width` é a largura do lado `combined`; `inputs` é o número de pontas; `sp` é o valor de `sel` (usar sempre `sel=2`). `bitmap` tem um número por bit do lado `combined`, do bit 0 (menos significativo) para cima, dizendo a qual ponta o bit vai. A largura de cada ponta é a quantidade de bits apontados para ela, e dentro da ponta os bits ficam do menos para o mais significativo. Exemplo do próprio vibesim: `c Splitter 3 0 0 width=4 inputs=4 sel=2 bitmap=0,1,2,3`.
- **Subcircuit**: `bw` = limitar(⌊(nº de bytes do nome do circuito)/2⌋ + 2, entre 4 e 12). A ordem das entradas (i) é a dos `Input Pin` do circuito instanciado **ordenados por y e depois x da posição deles dentro daquele circuito**; o mesmo para as saídas com os `Output Pin`. Exemplo: `full adder` (10 bytes) dá bw = 7.
- Sempre escrever `width` explicitamente (os padrões variam por tipo: `Adder` e `Register` assumem 8, `Splitter` assume 2). Escrever também `inputs`, `sel`, `width2`, `bitmap` e `value` sempre que o tipo os usa.
- Semântica útil para as fases seguintes: `Register` carrega na borda de subida do `clk` (com `mode=1`, na de descida), a menos que `en` valha 0 (desligado conta como habilitado); `clr` é assíncrono, ativo em 1, e zera. `D Flip-Flop` tem 1 bit; `set` e `reset` são assíncronos, ativos em 1, e `reset` vence. Todo estado começa em 0. `Bit Extender`: `mode` 0 completa com zeros, 2 estende o sinal.

### Disposição (`src/shared/vsim/layout.ts`)

O vibesim tem o comando **Arrange** (Ctrl+Shift+L), que reorganiza o desenho. O gravador só precisa de uma disposição correta e determinística:

1. `Input Pin` do circuito em x = 0, na ordem de declaração, y = 4·i.
2. Componentes em colunas à direita, sem sobreposição: reservar para cada um a caixa que envolve todos os seus pinos, ampliada em 3 unidades para cada lado, com pelo menos 4 unidades livres entre caixas.
3. `Output Pin` do circuito em uma única coluna à direita de todos os componentes, na ordem de declaração, y = 4·i.
4. Com os itens 1 e 3, a ordem por (y, x) dos pinos coincide com a ordem de declaração, que é a ordem usada nas instâncias de `Subcircuit`.
5. Todos os componentes com `facing` 0. Cada `Tunnel` fica exatamente sobre o pino; `facing` 2 quando o pino está na metade esquerda do componente, 0 caso contrário (só aparência).
6. Mesma entrada, mesma saída: sem aleatoriedade.

### Gravador (`src/shared/vsim/write.ts`)

`writeVsim(project: VsimProject): string`. Antes de gravar, validar e lançar `Error` com mensagem legível quando: o circuito `main` não existe; um `Subcircuit` aponta para circuito inexistente ou há instanciação recursiva; um pino não existe naquele tipo; pinos de larguras diferentes estão no mesmo fio (a mensagem cita o fio e as larguras); alguma largura passa de 64; dois circuitos têm o mesmo nome.

A largura de cada pino sai do tipo e das propriedades (por exemplo: entradas e saída de uma porta lógica têm `width`; `sel` do `Multiplexer` tem `sel` bits; `cin`, `cout`, `clk`, `en`, `clr`, `set`, `reset`, `ctrl` e as saídas do `Comparator` têm 1 bit; pontas do `Splitter` conforme o `bitmap`; `out` do `Bit Extender` tem `width2`; pinos de `Subcircuit` conforme as portas do circuito instanciado).

## Premissas

- Túneis em vez de fios desenhados: o próprio vibesim monta os circuitos de teste assim (`tests/test_engine.cpp`), dispensa roteamento e não cria ligações acidentais. O usuário organiza o desenho com Arrange.
- A lista de tipos é a necessária para lógica combinacional, registradores e aritmética básica; outros tipos do vibesim (memórias, contadores, displays) ficam de fora.
- A especificação acima foi lida do código do vibesim em `~/github/vibesim`, branch `wsl2-fixes` (commit `7fe8a0a`, baseada no commit `69d59ec` do projeto original), arquivos `src/io/serializer.cppm` e `src/model/registry.cppm`, versão de formato `vsim 1`. Essa branch é a referência indicada pelo usuário. Em caso de dúvida sobre um detalhe, esses arquivos podem ser consultados, só para leitura (`git -C ~/github/vibesim show wsl2-fixes:<caminho>`).

## Depende de

- nada

## Escopo

- Pode mexer: `src/shared/vsim/` (novo: `model.ts`, `layout.ts`, `write.ts`), `tests/shared/vsim.test.ts` (novo).
- Não mexer: todo o resto do repositório, `package.json`, e qualquer arquivo de `~/github/vibesim`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa (incluindo `tests/architecture.test.ts`: `src/shared` não importa Electron, Node nem React).
- [ ] 2. `tests/shared/vsim.test.ts` cobre a codificação: `Input Pin` → `Input%20Pin`, texto vazio → `%`, `a=b` → `a%3Db`, `ção` codificado byte a byte em UTF-8.
- [ ] 3. O mesmo arquivo cobre um meio somador (entradas `a`, `b`; `XOR` → `s`; `AND` → `c`): a saída começa com `vsim 1`, tem `main` e `circuit` com o nome dado, uma linha `c XOR` e uma `c AND` com `width=1 inputs=2`, nenhuma linha começando por `w `, e, para a porta `AND` em (x, y), linhas `c Tunnel` em (x−4, y−1), (x−4, y+1) e (x, y) com os `label` `a`, `b` e `c`.
- [ ] 4. O mesmo arquivo cobre: `Multiplexer` com `sel=2` tem entradas em y = −2, −1, +1, +2 e `sel` em (−2, 3) relativos ao componente; um `Subcircuit` de um circuito chamado `full adder` tem as saídas em x + 7.
- [ ] 5. O mesmo arquivo cobre os erros: fio com pinos de larguras 1 e 4 lança erro citando o fio; `Subcircuit` para circuito inexistente lança erro; largura 65 lança erro.
- [ ] 6. Duas chamadas de `writeVsim` com o mesmo projeto devolvem textos idênticos. Se `~/github/vibesim/vibesim` existir, abrir o arquivo do meio somador com `~/github/vibesim/vibesim <arquivo> --screenshot /tmp/vsim.png` não escreve `Open failed` na saída de erro.
