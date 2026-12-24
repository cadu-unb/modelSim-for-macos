# Janela de ondas

Como organizar os sinais, medir tempos com cursores, buscar valores e guardar o arranjo da janela de ondas.

## Como usar

Depois de simular (`Run` ou `Run -All`), na aba **Wave**:

1. **Selecionar sinais**: clique seleciona um; `Ctrl`+clique inclui ou retira; `Shift`+clique seleciona o intervalo; `Ctrl+A` seleciona tudo.
2. **Agir sobre a seleção**: botão direito abre o menu, com base numérica (`Radix`), cor (`Color`), altura (`Height`), `Group…`, `Insert Divider…` e remover. `Delete` remove os selecionados; arrastar move todos juntos.
3. **Medir**: clique na onda posiciona o cursor ativo; `Shift`+clique posiciona um segundo cursor. A faixa de cursores, abaixo da onda, mostra o tempo de cada um e a diferença entre vizinhos.
4. **Buscar**: `Ctrl+F` abre a barra de busca; `Esc` fecha.
5. **Guardar o arranjo**: no Transcript, `write format wave wave.do`; para trazer de volta, `do wave.do`.

## Detalhes

### Divisores e grupos

- **Divisor** é uma faixa com um rótulo, para separar blocos de sinais. Crie pelo menu de contexto (`Insert Divider…`) ou com `add wave -divider "Clock e reset"`.
- **Grupo** junta sinais sob um nome e pode ser fechado. Selecione os sinais, botão direito, `Group…`. Ou: `add wave -group Controle clk rst`. No cabeçalho do grupo, o botão direito oferece renomear, desfazer o grupo e `Remove Group`.

`Delete` sobre o cabeçalho de um grupo remove o grupo **e os sinais dele**, sem pedir confirmação. Para manter os sinais, use desfazer o grupo.

### Cursores

- O botão `+` da faixa de cursores cria um cursor no meio da tela.
- Duplo clique no nome renomeia. O cadeado trava o cursor no lugar.
- Clique na linha de um cursor torna-o o ativo. A coluna de valores mostra o valor de cada sinal no cursor ativo.
- `←` / `→` levam o cursor ativo à borda anterior ou seguinte do sinal selecionado.

### Busca

| Modo | O que faz |
|---|---|
| `Signal` | digite parte do nome; a primeira linha que casa é selecionada; `Enter` vai à próxima, `Shift+Enter` à anterior |
| `Value` | leva o cursor ativo ao próximo instante em que o sinal selecionado vale o que você digitou (`1010`, `16#A`, `x"A"`) |
| `Edge` | leva o cursor à próxima borda: qualquer, de subida ou de descida |

Sem resultado, a barra mostra `Not found` e o cursor não se move.

### Bases, cores e altura

Bases: binário, octal, hexadecimal, sem sinal, com sinal e ASCII. Cores: `green`, `yellow`, `cyan`, `magenta`, `orange`, `blue`, `red`, `white`. Altura: normal ou alta (o dobro).

Pelo Transcript:

```
radix hex
add wave -radix hex -color cyan /counter_tb/count
```

Valores indefinidos continuam com cores próprias, qualquer que seja a cor do sinal: `X` vermelho, `Z` amarelo, `U` laranja.

### Formato da onda (`wave.do`)

```
write format wave wave.do
do wave.do
```

O arquivo usa a sintaxe do ModelSim e fica na pasta do projeto. Guarda sinais, bases, cores, alturas, divisores e grupos. Também há `File → Save Wave Format…` e `File → Load Wave Format…`.

`do wave.do` **acrescenta** os sinais do arquivo à lista atual; `File → Load Wave Format…` **substitui** a lista. Para trocar a lista pelo Transcript, rode `delete wave *` antes do `do wave.do`.

Não são guardados no arquivo: cursores, zoom, grupo fechado e vetor expandido. Esses ficam só na sessão do projeto, que o app salva sozinho.

### Exportar como imagem

`File → Export Wave Image…`, ou o botão correspondente na barra da onda. Escolha fundo escuro (como na tela) ou claro (para imprimir) e o lugar para salvar. A imagem traz o trecho visível: nomes, valores no cursor ativo e as ondas.

## Erros conhecidos

- Buscar um valor entre aspas (`"1010"`) dá `Not found` → a busca não tira as aspas → digite sem aspas: `1010`.
- Um submenu do menu de contexto (`Radix`, `Color`, `Height`) sai para fora da janela → ele abre sempre para a direita → abra o menu de contexto mais à esquerda.
- As etiquetas de dois cursores muito próximos ficam uma sobre a outra na régua → não há ajuste de posição → leia os tempos na faixa de cursores.

## Ver também

- [Janela e menus](janela-e-menus.md)
- [Medir o desempenho](medir-desempenho.md)

[⬆️ Voltar ao README](../README.md)
