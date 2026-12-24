# VHDL Sim no WSL (Ubuntu)

Editor, compilador e visualizador de formas de onda para **VHDL**, no estilo do ModelSim. Você escreve o VHDL, compila, simula o testbench e analisa as ondas. A simulação é feita pelo [GHDL](https://github.com/ghdl/ghdl); a interface é própria (Electron, React e editor Monaco).

Este repositório é um **fork** do [VHDL Sim para macOS](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), adaptado para rodar no **Ubuntu dentro do WSL2**, no Windows.

## Créditos

O VHDL Sim foi criado por **Samuel Mendes Monteiro** ([@samuel-mendes-monteiro](https://github.com/samuel-mendes-monteiro)). O aplicativo inteiro é trabalho dele: a interface, o visualizador de ondas, a integração com o GHDL, o comando `force`, os testes e a documentação de arquitetura. O projeto nasceu para as disciplinas de sistemas digitais, como alternativa ao ModelSim em Macs com Apple Silicon.

- Repositório original: <https://github.com/samuel-mendes-monteiro/modelSim-for-macos>
- Quem usa macOS deve usar o original, que tem instalador e instruções próprias.

O repositório original não declara uma licença. Os direitos sobre o código original são do autor; este fork não muda isso.

## O que este fork faz e por quê

O original é distribuído e documentado só para macOS. Este fork existe para usar o mesmo aplicativo em um computador com Windows, pelo WSL, sem depender de um Mac.

O que muda aqui:

- instruções de instalação e uso para o Ubuntu no WSL;
- ajustes que forem necessários para o app funcionar bem no Linux;
- registro do que for alterado em relação ao original.

Estado atual:

- o código do aplicativo ainda é o mesmo do original;
- no Ubuntu 26.04 (WSL2), com Node 26 e GHDL 5.0.1, a instalação, os testes (70, incluindo a integração com o GHDL) e a checagem de tipos passam;
- o app roda em modo de desenvolvimento (`npm run dev`); não há instalador para Linux.

## Instalação no WSL (Ubuntu)

Requisitos: Windows 11 com WSL2 e uma distribuição Ubuntu. A janela do app é exibida pelo WSLg, que já vem com o WSL no Windows 11.

Rode os comandos **no terminal do Ubuntu**, um bloco por vez.

**1. Node.js** (pelo [nvm](https://github.com/nvm-sh/nvm)):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```

Feche e abra o terminal, depois:

```bash
nvm install --lts
which npm
```

O `which npm` deve mostrar um caminho dentro de `~/.nvm`. Se mostrar `/mnt/c/...`, o terminal está usando o npm do Windows, e a instalação do app vai falhar.

**2. GHDL com backend LLVM:**

```bash
sudo apt update && sudo apt install -y ghdl-llvm
ghdl --version
```

A saída deve citar `llvm code generator`. O pacote com backend `mcode` não serve: o app gera um executável da simulação, e o `mcode` não faz isso.

**3. O aplicativo:**

```bash
git clone https://github.com/cadu-unb/modelSim-for-macos.git
cd modelSim-for-macos
npm ci
npx install-electron
npm run dev
```

O `npx install-electron` baixa o binário do Electron. Sem ele, o `npm run dev` para com o erro `Electron uninstall`.

O app procura o `ghdl` no `PATH`, em `/usr/bin`, `/usr/local/bin` e `~/.local/ghdl/bin`, ou no caminho da variável de ambiente `GHDL`. A barra inferior mostra a versão encontrada.

## Primeiro projeto

1. **File → New Project…** (Ctrl+Shift+N): escolha uma pasta. O app cria um design e um testbench de exemplo. Se você já tem arquivos `.vhd`, use **Open Project Folder** (Ctrl+O).
2. Edite os arquivos. **Ctrl+S** salva.
3. **Compile** (Ctrl+B). Os erros aparecem no **Transcript**; clique na linha do erro para ir ao código.
4. No seletor **Top**, escolha o testbench. O app sugere a entidade de topo, marcada com "(top)".
5. Digite o tempo (ex.: `1 us`) e clique em **Run** (F9), ou **Run -All** (Shift+F9) se o testbench termina sozinho.
6. Nas ondas: clique posiciona o cursor ativo, Shift+clique um segundo cursor, e a diferença entre eles aparece na faixa de cursores, abaixo da onda.

A pasta [examples/counter](examples/counter) tem um contador com testbench para testar.

## Projeto de demonstração

Para ver o app funcionando sem escrever nada, abra o somador de 4 bits de [examples/adder4](examples/adder4):

```bash
npm run demo
```

O app abre já com o projeto carregado. Aperte **Shift+F9** (Run -All) e, no painel **Objects**, clique em **Add to Wave**: as ondas mostram `a + b + cin` em `s` e `cout`, para as 512 combinações de entrada.

| Arquivo | Papel |
|---|---|
| `full_adder.vhd` | somador completo de 1 bit, o bloco base |
| `adder4.vhd` | somador de 4 bits: quatro `full_adder` em cascata, o carry de um entra no seguinte |
| `adder4_tb.vhd` | testbench: componente separado, só com saídas, que gera os estímulos `a`, `b` e `cin` |
| `top.vhd` | o Top: só chama e conecta o testbench (`tb`) e o DUT, o dispositivo em teste (`dut`) |

Para ver o mesmo circuito no vibesim: **File → Export to vibesim (.vsim)…**, entidade `adder4`.

O `npm run demo` abre a própria pasta `examples/adder4`: o que você editar e salvar ali muda os arquivos do exemplo.

## Recursos

- **Projeto:** abre qualquer pasta com `.vhd`/`.vhdl`, incluindo subpastas, e separa os arquivos em *Design*, *Testbenches* e *Packages*. O botão direito no arquivo permite renomear, duplicar, definir como Top e mover para a lixeira.
- **Editor:** destaque de sintaxe VHDL, autocompletar, trechos prontos e erros sublinhados.
- **Compilação:** a ordem dos arquivos é resolvida automaticamente. VHDL-2008 (padrão) ou VHDL-93.
- **Simulação:** Run, Run -All, Break (Ctrl+.) e Restart (Ctrl+R).
- **Force:** botão direito no sinal ou comando `force`, para simular um bloco sem testbench.
- **Ondas:** entradas, saídas e sinais internos (painel **Objects**); zoom com Ctrl+scroll, `I`/`O` e `F` (ajustar); setas ←/→ pulam para a próxima borda; base binária, hexadecimal, unsigned ou signed por sinal; vetores expansíveis bit a bit.
- **Sessão salva:** sinais da onda, bases e forces ficam guardados por projeto e por Top.
- **Arquivos `.vcd`:** abre ondas geradas por outra ferramenta (Ctrl+Shift+O).
- **Exportar para o vibesim:** **File → Export to vibesim (.vsim)…** (ou o comando `export vsim`) grava uma entidade do projeto como circuito `.vsim`, que o vibesim abre. O diálogo pede a entidade e o modo de exportação, e diz sob cada modo como fica o resultado e o que ele aceita. São dois modos: **Faithful** (fiel, `-faithful`) lê o seu VHDL como está e espelha o código, com os mesmos nomes de sinal e um bloco por entidade; **Synthesized** (sintetizado, `-synth`) pede ao GHDL para sintetizar o projeto e aceita qualquer VHDL sintetizável (`case`, `generate`, processos), mantendo portas e entidades, mas com nomes gerados nos sinais internos (`n7`, `n8`…). O arquivo gravado começa com um comentário dizendo o modo e a entidade.

### Comandos do Transcript

| Comando | O que faz |
|---|---|
| `vcom` | compila só o que mudou desde a última compilação (o arquivo alterado e os que vêm depois dele na ordem) |
| `vcom -all` | compila todos os arquivos do zero |
| `vcom counter.vhd` | compila um arquivo (nome relativo à pasta do projeto) |
| `vsim <entidade>`, `vsim -t us work.counter_tb(sim)` | escolhe o Top e, se indicada, a arquitetura dele. `-t <unidade>` (`fs`, `ps`, `ns`, `us`, `ms`) define a unidade dos tempos digitados sem unidade em `run`, no campo de tempo da barra de ferramentas e em `force`; outro valor é erro. No menu: **Simulate → Start Simulation…** |
| `run 100 ns` / `run 1 us` | avança a simulação |
| `run -all` | roda até o testbench parar (limite de 60 s) |
| `restart` | volta para 0 ns (mantém a onda e os forces) |
| `quit -sim` | encerra a simulação: limpa a onda carregada e volta o tempo para 0, com o projeto aberto e a lista de sinais guardada |
| `break` | interrompe a simulação |
| `add wave *`, `add wave /tb/uut/*` | adiciona sinais à onda |
| `add wave -radix hex -color cyan /tb/uut/*` | adiciona os sinais já com a base e a cor indicadas (quem já estava na onda também muda). Cores: `green`, `yellow`, `cyan`, `magenta`, `orange`, `blue`, `red`, `white` |
| `add wave -divider "Clock e reset"` | adiciona um divisor (linha com rótulo) à onda |
| `add wave -group Controle clk rst` | reúne os sinais que casam com os padrões em um grupo que abre e fecha (cria o grupo ou acrescenta ao de mesmo nome) |
| `delete wave *` | limpa a onda |
| `write format wave wave.do` | grava a lista da onda (sinais, divisores e grupos, com base, cor e altura) em um arquivo de formato do ModelSim; caminho relativo parte da pasta do projeto. No menu: **File → Save Wave Format…** |
| `do run.do` | executa um roteiro: um comando desta tabela por linha, um depois do outro (cada um espera o anterior terminar). Linhas em branco e comentários (`#`) são ignorados; erro em uma linha aparece como `** Error: run.do(<linha>): …` e o roteiro continua. Tcl (variáveis, `if`, `proc`, laços) não é suportado. Um arquivo de formato de onda também é um roteiro: `do wave.do` acrescenta os sinais dele à lista da onda. Caminho relativo parte da pasta do projeto |
| `examine count`, `examine -radix hex -time 100 ns /tb/count` | mostra o valor dos sinais: no tempo indicado, ou no cursor ativo da onda, ou no fim da simulação |
| `wave zoom full` / `in` / `out` / `range 0 ns 200 ns` | controla o zoom da janela de ondas |
| `echo <texto>` | escreve o texto no Transcript |
| `radix bin` / `oct` / `hex` / `unsigned` / `signed` / `ascii` | muda a base de todos os sinais |
| `force <sinal> <valor> ...` | força uma entrada do Top |
| `force` | lista os forces ativos |
| `noforce <sinal>` / `noforce *` | remove forces |
| `export vsim`, `export vsim -faithful \| -synth counter out/counter.vsim` | exporta uma entidade para um arquivo `.vsim` do vibesim. `-faithful` espelha o código como está escrito; `-synth` exporta o que o GHDL sintetiza (compila antes, se algo mudou). Sem `-<modo>`, usa o último modo usado; sem entidade, a que o testbench do Top instancia (ou o próprio Top, se ele tiver portas); sem arquivo, abre o diálogo de salvar; com arquivo (caminho relativo parte da pasta do projeto), grava direto. O que o modo não aceita aparece no Transcript como `arquivo:linha:1: …`, e nada é gravado. No menu: **File → Export to vibesim (.vsim)…** |
| `std 08` / `std 93c` | padrão VHDL |
| `theme dark` / `theme light` / `theme system` | escolhe o tema de cores da interface: escuro (o padrão), claro ou o do sistema operacional; outro valor é erro. No menu: **View → Theme: Dark / Light / System** |
| `clear`, `help` | limpa o Transcript / mostra a ajuda |

Exemplo de `force`, simulando um contador sem testbench:

```
force clock 0 0, 1 50 -repeat 100
force reset 1
run 250 ns
force reset 0
run 1 us
```

Tempos sem unidade são em **ns** e contam a partir do tempo atual. Valores: `0`, `1`, `Z` para bits; vetores em binário (`0101`), com base (`16#A`) ou `x"A"`.

## Limitações

- Só VHDL: não há Verilog nem SystemVerilog.
- A resolução da simulação é fixa em 1 fs: o GHDL usado não aceita outra (`--time-resolution`). O `vsim -t` e o diálogo Start Simulation mudam só a unidade padrão dos tempos digitados.
- `force` só nas **entradas do Top**; `-cancel` e `-deposit` não são suportados.
- Não há breakpoints, execução passo a passo, scripts `.do`/Tcl nem as janelas Dataflow, List, Memory e Schematic.
- Só arquivos de onda `.vcd` (não `.ghw`).
- O `run` re-simula do zero até o novo tempo total. O resultado é o mesmo, mas fica mais lento em simulações longas.
- `run -all` com um clock que nunca para só termina no limite de segurança (60 s ou 200 MB de ondas). Para o testbench parar sozinho, use `std.env.stop;` (VHDL-2008).
- O GHDL é mais rígido que o ModelSim em alguns códigos.
- A exportação para o vibesim no modo fiel (Faithful, `-faithful`) só aceita lógica concorrente, instâncias de outras entidades, registradores escritos em molde fixo, soma, subtração e comparações. VHDL comportamental (`case`, `generate`, processos combinacionais) é recusado, com arquivo e linha no Transcript e a sugestão de usar o modo sintetizado. O modo sintetizado (Synthesized, `-synth`) precisa do GHDL instalado e do projeto compilando, e não aceita latches, alta impedância, memórias nem o que o GHDL não sintetiza.

Simular um projeto executa um programa gerado a partir do VHDL dele. Abra apenas projetos em que você confia.

## Desenvolvimento

```bash
npm run dev        # abre o app em modo de desenvolvimento
npm test           # testes (parser VCD, bases numéricas, force, integração com o GHDL)
npm run typecheck  # checagem de tipos
```

O código é dividido em camadas, com regras de dependência verificadas por teste:

```
src/shared/     código puro: contrato, VHDL, ondas, force
src/main/       processo principal: janela, menus, IPC, arquivos, GHDL
src/preload/    ponte segura (window.api)
src/renderer/   interface React: app/ (casca) e features/ (projeto, editor, transcript, simulação, ondas)
tests/          testes por camada e regras de arquitetura
```

Antes de mexer no código, leia [docs/arquitetura.md](docs/arquitetura.md) (também em [PDF](docs/arquitetura.pdf)), escrito pelo autor original.

Os arquivos de compilação e a sessão de cada projeto ficam em `<projeto>/.vhdlsim/` e podem ser apagados a qualquer momento.

O instalador (`npm run dist`) e o `npm run docs` foram feitos para macOS e não foram testados no Linux.
