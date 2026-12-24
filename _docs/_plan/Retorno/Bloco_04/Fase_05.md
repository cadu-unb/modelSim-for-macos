# Retorno · Bloco 04 · Fase 05

Status: implementada

## O que foi feito

- `src/shared/contract.ts`: tipo `LibraryUnit`; método `listLibrary(dir, std)` (em `Api` e em `METHODS`); `simulate` ganhou o parâmetro opcional `arch`; `MenuAction` ganhou `'start-simulation'`.
- `src/shared/menu.ts`: item **Simulate → Start Simulation…** (primeiro do menu, seguido de um separador).
- `src/shared/waveform/time.ts`: `TIME_UNITS` (`fs`, `ps`, `ns`, `us`, `ms`), tipo `TimeUnit`, `DEFAULT_TIME_UNIT` (`ns`), `isTimeUnit`; `parseTime(s, defaultUnit = 'ns')`.
- `src/shared/simulation/force.ts`: `parseForce(args, now, defaultUnit = 'ns')`.
- `src/main/ghdl/library.ts` (novo): `parseLibraryListing(texto)` (pura) e `listLibrary(projectDir, std)`, que roda `ghdl --dir --std=<std> --workdir=<wd>`. Sem GHDL, sem pasta de trabalho ou com erro do GHDL: lista vazia. As unidades do testbench gerado para `force` (`vhdlsim_force`) são retiradas da lista.
- `src/main/ghdl/simulate.ts`: parâmetro `arch` (último, depois de `forceWrapperSrc`); repassado ao `ghdl -e` depois da unidade; executável e VCD passam a ser `<top>-<arch>.sim` / `<top>-<arch>.vcd`; a linha do Transcript vira `vsim work.<top>(<arch>)`. Com `force`, a unidade elaborada é o testbench gerado e a arquitetura vai dentro dele.
- `src/main/ghdl/buildCache.ts`: `elaborationKey(wd, unit, wrapperSrc?, arch?)` inclui a arquitetura.
- `src/main/ghdl/forceWrapper.ts`: `forceWrapper(src, top, forces, arch?)` instancia `entity work.<top>(<arch>)`.
- `src/main/ipc/handlers.ts`: handler `listLibrary`; `simulate` repassa `arch` ao testbench de force e à simulação.
- `src/renderer/src/features/simulation/StartSimulationDialog.tsx` (novo): o diálogo (Library, Design unit, Resolution, Default time unit, aviso com botão `Compile`, `OK`/`Cancel`).
- `src/renderer/src/features/simulation/session.ts`: campos opcionais `arch` e `timeUnit` em `Session`; tipo `SimOptions`; `parseSession` só devolve os dois quando o arquivo tem valor válido (sessões antigas continuam válidas, `SESSION_VERSION` não mudou).
- `src/renderer/src/features/simulation/useSession.ts`: estados `arch` e `timeUnit`, carregados e gravados com a sessão; `setSimOptions(top, opções)`.
- `src/renderer/src/features/simulation/useSimulation.ts`: recebe `arch` e `timeUnit`; `run` passa `arch` a `api.simulate` e usa a unidade padrão no campo de tempo; `force` usa a unidade padrão; expõe `needsCompile`.
- `src/renderer/src/features/transcript/commands.ts`: `vsim [-t <unidade>] [work.]<entidade>[(<arquitetura>)]`; `parseCommand(raw, defaultUnit = 'ns')` aplica a unidade padrão ao tempo de `run`.
- `src/renderer/src/features/transcript/help.ts`: `vsim -t`, arquitetura, resolução fixa em 1 fs, unidade padrão em `run` e `force`.
- `src/renderer/src/app/App.tsx`: abre o diálogo pelo menu e pela barra de ferramentas; o `OK` vira o comando `vsim -t <unidade> work.<entidade>(<arquitetura>)`, que segue o mesmo caminho de um comando digitado; `vsim` aplica arquitetura e unidade.
- `src/renderer/src/app/Toolbar.tsx`: botão `Simulate…` ao lado do seletor `Top`.
- `src/renderer/src/app/StatusBar.tsx`: `Top: <entidade>(<arquitetura>)` quando há arquitetura escolhida.
- `src/renderer/src/app/styles.css`: estilos do diálogo; o indicador `Now:` da barra de ferramentas fica fixo à direita e inteiro (ver Pendências).
- `README.md`: linha do `vsim` na tabela de comandos; linha da resolução fixa em "Limitações".
- Testes: `tests/main/library.test.ts` (novo), `tests/shared/time.test.ts` (novo), `tests/ui/start-simulation.ui.mjs` (novo); acréscimos em `tests/main/ghdl.test.ts`, `tests/renderer/commands.test.ts`, `tests/renderer/simulation.test.ts`, `tests/shared/force.test.ts`, `tests/shared/menu.test.ts`.

Decisões tomadas dentro do pedido:

- O `OK` do diálogo executa um comando `vsim` em vez de ter um caminho próprio: uma só implementação para o diálogo e para o Transcript, e a escolha fica registrada no Transcript.
- `vsim <entidade>` sem `-t` e sem arquitetura não mexe nesses dois valores: vale o que a sessão daquele Top tem.
- Ao abrir o diálogo, a entidade marcada é o Top atual, com a arquitetura já escolhida para ele se houver; sem escolha anterior vale a regra do pedido (uma só: ela; várias: a última da lista).
- A unidade padrão vale para `run`, para o campo de tempo da barra e para `force`, como o pedido lista. Os tempos de `examine -time` e de `wave zoom range` continuam em ns quando sem unidade.

## Documentação de código (se `etapas.documentar_codigo`)

- Documentados: `src/main/ghdl/library.ts`, `StartSimulationDialog.tsx` (cabeçalho, props, componente), `contract.ts` (`LibraryUnit`, `simulate`, `listLibrary`), `time.ts`, `force.ts` (`parseForce`), `simulate.ts`, `buildCache.ts` (`elaborationKey`), `forceWrapper.ts`, `session.ts`, `useSession.ts` (`setSimOptions`), `useSimulation.ts` (`needsCompile`, deps novas), `commands.ts` (`vsimCommand`, `parseCommand`), `Toolbar.tsx` e `StatusBar.tsx` (props novas), `tests/ui/start-simulation.ui.mjs` (cabeçalho) · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)

- Estrutura: `LibraryUnit` (`src/shared/contract.ts`) · Chaves: `kind`, `name`, `of?` · Valores controlados: `kind` ∈ `entity | architecture | package | package body | configuration`; nomes em minúsculas · Origem única de: o que está compilado na biblioteca `work` (saída de `ghdl --dir`); não é gravada em lugar nenhum.
- Estrutura: arquivo de sessão `<projeto>/.vhdlsim/session-<top>.json` (`Session` em `session.ts`) · Chaves novas, opcionais: `arch` (string, nome da arquitetura; ausente = a que o GHDL escolhe), `timeUnit` (unidade dos tempos digitados sem unidade; ausente = `ns`) · Valores controlados: `timeUnit` ∈ `TIME_UNITS` = `fs | ps | ns | us | ms` (declarado em `src/shared/waveform/time.ts`, usado pelo diálogo, pelo `vsim -t` e pela leitura da sessão) · Origem única de: arquitetura e unidade padrão escolhidas para aquele projeto e Top. `v` continua 3.
- Estrutura: comando `vsim` (`Command` em `commands.ts`) · Chaves: `kind`, `entity`, `arch?`, `timeUnit?`.
- Arquivos gerados: com arquitetura, `<top>-<arch>.sim` e `<top>-<arch>.vcd` em `.vhdlsim/work-<std>/`; sem arquitetura, os nomes de antes.

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), GHDL 5.0.1 instalado.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa com o GHDL | passou | `npm run typecheck` → `typecheck exit 0` · `npm test` → `Test Files 30 passed (30)`, `Tests 236 passed (236)` |
| 2 | Teste de `parseLibraryListing` e teste de integração de `listLibrary` | passou | `npm test` → `tests/main/library.test.ts`: "reads one unit per line and skips the header" (a saída do checklist devolve as três unidades, com `of: 'counter'`) e "lists the entities of the compiled example with their architectures" (`counter`, `rtl of counter`, `counter_tb`, `sim of counter_tb`), ambos verdes |
| 3 | Integração: entidade com duas arquiteturas, ondas diferentes, trocar elabora de novo | passou | `npm test` → `tests/main/ghdl.test.ts`, bloco "architecture choice (GHDL integration)": "simulates the architecture asked for, each one with its own waves" (`q` = 0 em `pass`, 1 em `inv`), "elaborates again when the architecture changes, not when only the stop time does", "instantiates the chosen architecture in the force testbench", os três verdes |
| 4 | `parseCommand` de `vsim -t ps work.counter_tb(sim)` e `vsim -t xyz tb`; `parseTime('100', 'ps')` e `parseTime('100')` | passou | `npm test` → `tests/renderer/commands.test.ts` "parses vsim with a time unit and an architecture" · `tests/shared/time.test.ts` (`parseTime('100', 'ps')` = 100 000 fs; `parseTime('100')` = 100 000 000 fs), verdes |
| 5 | Roteiro `start-simulation` | passou | `npm run test:ui` → `ok   start-simulation`: menu abre o diálogo; lista `work`; `entity:counter, architecture:rtl, entity+sel:counter_tb, architecture+sel:sim`; texto `1 fs (fixed by this GHDL build)`; após OK com `us`: `> vsim -t us work.counter_tb(sim)`, barra de status `Top: counter_tb(sim)`, `Now: 0 ns`; após `run 2`: `Now: 2 us` |
| 6 | `npm run test:ui` com todos os roteiros; captura do diálogo; `help.ts` e `README.md` citam `vsim -t` e a resolução fixa | passou | `npm run test:ui` → `ui-test: all 19 passed` · captura: [`out/ui-shots/start-simulation.png`](../../../../out/ui-shots/start-simulation.png) (gerada pelo roteiro; `out/` não é versionada) · `help.ts` linhas do `vsim [-t <unit>]…` e "fixed at 1 fs by GHDL"; `README.md`: linha do `vsim` na tabela e primeira linha nova de "Limitações" |

Fumaça: a aplicação sobe e os 19 roteiros rodam sobre cópia temporária de `examples/counter`; `git status examples` sem alterações. Nenhum processo ficou aberto (cada roteiro encerra o próprio Electron).

O que a captura mostra: o diálogo aberto pelo botão `Simulate…` depois da simulação, com `work` e a pasta `…/.vhdlsim/work-08` / `VHDL-2008`, a árvore `counter › rtl` e `counter_tb › sim` (os dois últimos marcados), `Resolution 1 fs (fixed by this GHDL build)`, `Default time unit: us`, botões `Cancel` e `OK`; ao fundo, `Now: 2 us` e `Top: counter_tb(sim)`.

## Pendências / dúvidas

- **Reaproveitar o componente da aba Library não foi possível dentro do escopo.** `LibraryPanel.tsx` fica em `src/renderer/src/features/project/` (fora de "Pode mexer"), desenha a árvore a partir da varredura dos arquivos e não tem seleção de arquitetura. O diálogo reaproveita as classes de estilo dele (`lib-root`, `lib-item`, `badge`), mas a árvore é própria. Unificar exige mexer em `features/project`.
- **Barra de ferramentas sem espaço a 1440 px de largura.** Antes desta fase ela já estava no limite (o `Now:` aparecia espremido em três linhas). Com o botão `Simulate…`, o `Now:` passou a ficar fixo à direita, inteiro, e cobre o que não cabe: nessa largura o botão `Open VCD` fica escondido atrás dele (continua no menu File e no atalho). Em janelas mais largas nada muda. Reorganizar a barra é decisão de layout.
- **`vsim` no mesmo Top limpa a lista da onda** (comportamento que já existia em `selectTop`). Como o `OK` do diálogo é um `vsim`, confirmar o diálogo sem trocar de Top também volta a lista da onda para o padrão na próxima execução. Não alterei por ser comportamento anterior à fase.
- O roteiro `start-simulation` aceita os dois avisos iniciais ("empty" ou "out of date"): a cópia de `examples/counter` traz uma pasta `.vhdlsim` deixada por uma execução antiga do app nesta máquina (ignorada pelo git), então aqui o aviso visto foi "out of date"; o caso "empty" está coberto pelo teste de `listLibrary` sem compilação, não pelo roteiro.
- `-t` aceita só a unidade (`ps`), não o formato do ModelSim com multiplicador (`10ps`), como o pedido define.
- Manual de uso (`_docs/`) e `docs/arquitetura.md` não citam o diálogo nem o método `listLibrary`: fora do escopo desta fase.
