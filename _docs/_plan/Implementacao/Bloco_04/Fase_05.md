# Bloco 04 · Fase 05: Diálogo Start Simulation (biblioteca, unidade, arquitetura e unidade de tempo)

Status: pendente

## Pedido

No ModelSim, **Simulate → Start Simulation…** abre um diálogo onde se escolhe a biblioteca, a unidade de projeto e a resolução de tempo. Aqui a simulação começa direto pelo seletor `Top` da barra de ferramentas: não se vê a biblioteca, não se escolhe a arquitetura quando a entidade tem mais de uma, e nada é dito sobre resolução.

O app usa o GHDL. A biblioteca de trabalho fica em `<projeto>/.vhdlsim/work-<std>/`; as opções comuns do GHDL vêm de `stdArgs(std, wd)` em `src/main/ghdl/toolchain.ts`; a simulação é feita por `simulate` em `src/main/ghdl/simulate.ts`, que elabora com `ghdl -e … -o <top>.sim <unidade>` e executa o resultado.

Conferido em 2026-12-17 com o GHDL 5.0.1 (backend LLVM) instalado:

- `ghdl --dir --std=08 --workdir=<wd>` lista a biblioteca, uma unidade por linha: `entity counter`, `architecture rtl of counter`, `package p`…, depois de duas linhas de cabeçalho começadas por `#`;
- `ghdl -e … <entidade> <arquitetura>` elabora uma arquitetura específica;
- `--time-resolution=<unidade>` é **recusado** (`option --time-resolution not supported by back-end`): com este GHDL a resolução da simulação é sempre 1 fs.

Fazer:

1. **Listar a biblioteca.** Método novo no contrato (`src/shared/contract.ts`, `src/main/ipc/handlers.ts`): `listLibrary(dir, std): Promise<LibraryUnit[]>`, com `LibraryUnit = { kind: 'entity' | 'architecture' | 'package' | 'package body' | 'configuration'; name: string; of?: string }`. Implementado em `src/main/ghdl/library.ts`, que executa `ghdl --dir` e interpreta a saída com uma função pura (`parseLibraryListing(texto)`). Pasta de trabalho inexistente devolve lista vazia.
2. **Arquitetura na simulação.** O método `simulate` do contrato ganha o parâmetro opcional `arch?: string`, repassado ao `ghdl -e` depois do nome da unidade. O nome do executável e do arquivo de ondas passa a incluir a arquitetura quando ela é informada (`<top>-<arch>.sim`), e a chave de reaproveitamento da elaboração (`src/main/ghdl/buildCache.ts`) também. Com comandos `force`, o testbench gerado (`src/main/ghdl/forceWrapper.ts`) instancia `entity work.<top>(<arch>)`.
3. **Diálogo** `StartSimulationDialog.tsx` em `src/renderer/src/features/simulation/`, aberto por **Simulate → Start Simulation…** (item novo em `src/shared/menu.ts`, valor novo em `MenuAction`) e por um botão na barra de ferramentas ao lado do seletor `Top`:
   - **Library**: lista com a biblioteca `work`; ao lado, a pasta dela e o padrão VHDL em uso;
   - **Design unit**: árvore das entidades da biblioteca, cada uma com suas arquiteturas; pacotes aparecem em uma seção separada, sem poder ser escolhidos; a entidade marcada por padrão é o Top atual; com uma só arquitetura, ela já vem escolhida; com várias, vem escolhida a última da lista;
   - **Resolution**: texto fixo `1 fs (fixed by this GHDL build)`, com uma dica explicando que o GHDL instalado não permite outra resolução;
   - **Default time unit**: `fs`, `ps`, `ns`, `us`, `ms`; define a unidade assumida quando o usuário digita um tempo sem unidade no comando `run`, no campo de tempo da barra de ferramentas e nos tempos do comando `force` (hoje é sempre `ns`);
   - se a biblioteca estiver vazia ou desatualizada, o diálogo mostra um aviso e um botão `Compile`, que compila e recarrega a lista;
   - botões `OK` (define Top, arquitetura e unidade padrão, e zera o tempo de simulação, sem executar) e `Cancel`.
4. **Estado.** A arquitetura escolhida e a unidade padrão ficam guardadas por projeto e por Top no arquivo de sessão (`src/renderer/src/features/simulation/session.ts`), em campos novos opcionais; sessões antigas continuam válidas. A barra de status mostra `Top: <entidade>(<arquitetura>)` quando há arquitetura escolhida.
5. **Comando.** `vsim [-t <unidade>] [work.]<entidade>[(<arquitetura>)]` em `src/renderer/src/features/transcript/commands.ts`: `-t` define a unidade padrão; `-t` com um valor que não seja unidade válida é erro. Atualizar `help.ts` e a tabela de comandos do `README.md`. O `README.md` ganha, em "Limitações", a linha: a resolução da simulação é fixa em 1 fs.
6. A unidade padrão é aplicada nas funções que interpretam tempo (`parseTime` em `src/shared/waveform/time.ts` e `parseForce` em `src/shared/simulation/force.ts`), por um parâmetro opcional com valor padrão `ns`, para o comportamento atual não mudar quando nada é escolhido.

## Premissas

- Pedido do usuário (resposta à D3, 2026-12-17): "na hora de iniciar uma simulação, a gente não escolhe se é o work, se é algum outro pacote. A gente não tem uma janela onde a gente diz também a resolução da simulação. Eu senti falta disso em relação ao ModelSim."
- A resolução não pode ser mudada com o GHDL instalado (teste acima). O diálogo mostra isso com clareza em vez de oferecer uma opção que não funciona, e oferece o que é possível: a unidade padrão dos tempos digitados.
- Só existe a biblioteca `work`. Compilar arquivos em outras bibliotecas (`library minha_lib;`) fica fora deste plano; a lista de bibliotecas do diálogo já é uma lista para isso caber depois.
- `OK` não executa a simulação, como no ModelSim: o usuário usa `Run` em seguida.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface).
- Bloco 02 · Fase 03 (`buildCache.ts`), já concluída.
- Se o Bloco 04 · Fase 01 já foi feito, a árvore de unidades reaproveita o componente da aba Library.

## Escopo

- Pode mexer: `src/shared/` (`contract.ts`, `menu.ts`, `waveform/time.ts`, `simulation/force.ts`), `src/main/ghdl/` (`library.ts` novo, `simulate.ts`, `buildCache.ts`, `forceWrapper.ts`), `src/main/ipc/handlers.ts`, `src/renderer/src/features/simulation/`, `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/`, `README.md` (tabela de comandos e limitações), `tests/`, `tests/ui/`.
- Não mexer: `src/main/ghdl/compile.ts` (exceto se a compilação precisar avisar a lista da biblioteca), janela de ondas, formato do VCD.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa com o GHDL instalado.
- [ ] 2. Há teste de `parseLibraryListing` com a saída `# Library work`, `# Directory: w/`, `entity counter`, `architecture rtl of counter`, `package p`: devolve as três unidades, com `of: 'counter'` na arquitetura. Há teste de integração (pulado sem GHDL) mostrando que `listLibrary` de `examples/counter` compilado devolve `counter`, `counter_tb` e suas arquiteturas.
- [ ] 3. Há teste de integração (pulado sem GHDL) com uma entidade de duas arquiteturas que produzem saídas diferentes: `simulate` com `arch` de cada uma gera ondas diferentes, e trocar de arquitetura elabora de novo.
- [ ] 4. Há testes de `parseCommand` para `vsim -t ps work.counter_tb(sim)` (entidade `counter_tb`, arquitetura `sim`, unidade `ps`) e para `vsim -t xyz tb` (erro); e de `parseTime('100', 'ps')` devolvendo 100 ps em femtossegundos, com `parseTime('100')` continuando a valer 100 ns.
- [ ] 5. Roteiro `start-simulation` em `tests/ui/`: abrir o diálogo pelo menu mostra `work`, a entidade `counter_tb` com a arquitetura `sim`, e o texto `1 fs (fixed by this GHDL build)`; confirmar com unidade `us` e digitar `run 2` avança a simulação até 2 us.
- [ ] 6. `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura do diálogo; `help.ts` e o `README.md` citam `vsim -t` e a resolução fixa.
