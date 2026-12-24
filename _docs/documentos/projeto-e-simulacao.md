# Projeto, compilação e simulação

Como ver o projeto no painel lateral, compilar só o que mudou, escolher o que simular e guardar a sequência de trabalho em um roteiro `.do`.

## Como usar

1. Abra a pasta do projeto (`Ctrl+O`). O painel lateral tem três abas: **Project**, **Library** e **sim**.
2. Compile com `Ctrl+B`. Só os arquivos alterados desde a última compilação são analisados.
3. Abra **Simulate → Start Simulation…** (ou o botão `Simulate…`), escolha a entidade e clique em `OK`.
4. Rode com `F9`. Quando a simulação termina, a aba **sim** abre sozinha com a hierarquia de instâncias.
5. Clique em uma instância na aba **sim**: o painel **Objects** mostra os sinais dela. Selecione os que quiser e clique em `Add to Wave`.

## Detalhes

### Abas do painel lateral

| Aba | Mostra | Duplo clique |
|---|---|---|
| **Project** | os arquivos do projeto, separados em pacotes, projeto e testbenches | abre o arquivo no editor |
| **Library** | a biblioteca `work`: cada entidade com as arquiteturas dela, e os pacotes | na entidade, torna ela o Top; em pacote ou arquitetura, abre o arquivo |
| **sim** | a hierarquia de instâncias do que foi simulado | — (um clique escolhe a instância atual) |

A aba **sim** fica desabilitada enquanto não há simulação carregada.

Na aba **Project**, cada arquivo tem uma marca:

| Marca | Significado |
|---|---|
| `✓` | compilado sem erro |
| `!` | compilado com aviso |
| `✗` | erro de compilação |
| `?` | ainda não compilado, ou alterado desde a última compilação |

### Painel Objects

Lista os sinais da instância escolhida na aba **sim**, em três colunas:

| Coluna | Conteúdo |
|---|---|
| `Name` | nome do sinal; a dica do mouse mostra a largura do barramento |
| `Value` | valor no cursor ativo da onda, ou no fim da simulação quando não há cursor |
| `Kind` | `In`, `Out` ou `InOut` para portas; `Signal` para o resto |

- **Selecionar**: clique, `Ctrl+clique` e `Shift+clique`.
- **Levar para a onda**: duplo clique, botão `Add to Wave` (sem seleção, leva todos) ou arrastar até a lista de sinais da onda, na posição desejada.
- **Ordenar**: clique no cabeçalho `Name` ou `Kind`; outro clique inverte.

Um sinal que já está na onda não é repetido.

### Três formas de compilar

| Forma | Menu Compile | Atalho | Transcript |
|---|---|---|---|
| Só o que mudou | Compile Out-of-Date | `Ctrl+B` | `vcom` |
| Tudo, do zero | Compile All | `Ctrl+Shift+B` | `vcom -all` |
| Um arquivo | Compile Selected | — | `vcom counter.vhd` |

`Compile Selected` compila o arquivo aberto no editor. O mesmo comando existe no menu do botão direito sobre o arquivo, na aba **Project**.

Compilar só um arquivo deixa para depois os que vêm adiante dele na ordem de compilação: eles são refeitos sozinhos antes da próxima simulação.

### Diálogo Start Simulation

| Campo | Para que serve |
|---|---|
| `Library` | a biblioteca de trabalho. Só existe a `work`; ao lado aparecem a pasta dela e o padrão VHDL |
| `Design unit` | entidades (`ENT`) com as arquiteturas (`ARCH`) embaixo. Clique na entidade ou em uma arquitetura específica |
| `Resolution` | sempre `1 fs`: o GHDL instalado não aceita outra |
| `Default time unit` | unidade dos tempos digitados sem unidade em `run`, no campo de tempo da barra e em `force` |

Entidade com várias arquiteturas e nenhuma escolhida usa a última da lista. Pacotes aparecem, mas não podem ser simulados.

`OK` equivale ao comando `vsim`. No Transcript:

```
vsim -t us work.counter_tb(sim)
```

### Roteiros `.do`

Um roteiro é um arquivo de texto com um comando do Transcript por linha. Exemplo de `run.do`, na pasta do projeto:

```
# compila, simula e mostra a contagem
vcom -all
vsim counter_tb
add wave *
run 1 us
examine -radix hex count
wave zoom full
```

Para executar, digite no Transcript:

```
do run.do
```

- Cada comando espera o anterior terminar, inclusive compilação e simulação.
- Linhas em branco e linhas começadas por `#` são ignoradas.
- Uma linha terminada em `\` continua na linha seguinte.
- Um roteiro pode chamar outro com `do`.

Comandos úteis em roteiros:

| Comando | Efeito |
|---|---|
| `examine count` | mostra o valor do sinal no cursor ativo, ou no fim da simulação |
| `examine -radix hex -time 100 ns count` | o mesmo, em hexadecimal e no tempo indicado |
| `wave zoom full` / `in` / `out` / `range 0 ns 200 ns` | controla o zoom da onda |
| `echo <texto>` | escreve o texto no Transcript |
| `quit -sim` | encerra a simulação; o projeto fica aberto e a lista de sinais é guardada |

A lista completa de comandos aparece com `help` no Transcript.

## Erros comuns

| Mensagem ou sintoma | Causa | Saída |
|---|---|---|
| `The work library is empty.` ou `The work library is out of date.` no diálogo Start Simulation | o projeto não foi compilado, ou há arquivo alterado | clique em `Compile` no próprio diálogo |
| `** Error: run.do(<linha>): …` | o comando daquela linha falhou; o roteiro continua nas linhas seguintes | corrija a linha indicada e rode `do run.do` de novo |
| O roteiro usa `set`, `if`, `proc` ou laços e dá erro | Tcl não é suportado; só os comandos do `help` | reescreva com um comando por linha |
| `vcom Counter.vhd` ou `vcom ./counter.vhd` dá erro | o nome precisa ser igual ao caminho do arquivo dentro do projeto, com as mesmas maiúsculas | use o nome como aparece na aba **Project** |
| `vsim -t xyz tb` dá erro | unidade de tempo desconhecida | use `fs`, `ps`, `ns`, `us` ou `ms` |
| A lista de sinais da onda some depois do `OK` do Start Simulation | o `vsim` sempre recomeça a lista, mesmo com o mesmo Top | guarde antes com `write format wave wave.do` e traga de volta com `do wave.do` |
| A coluna `Kind` mostra portas de outra entidade | o Top foi trocado sem simular de novo | rode a simulação outra vez |
| O botão `Open VCD` some atrás do `Now:` em janela estreita | a barra de ferramentas não cabe em 1440 pontos de largura | use `File → Open Waveform (VCD)…` (`Ctrl+Shift+O`) ou alargue a janela |
| Um comando digitado durante um roteiro entra no meio dele | o roteiro não trava o Transcript | espere o roteiro terminar |

## Ver também

- [Janela de ondas](janela-de-ondas.md): cursores, grupos, busca e o arquivo `wave.do`.
- [Janela e menus](janela-e-menus.md): todos os atalhos de teclado.

[⬆️ Voltar ao README](../README.md)
