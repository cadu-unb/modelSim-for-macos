# Bloco 04 · Fase 02: Painel Objects com valores e tipo de cada sinal

Status: pendente

## Pedido

No ModelSim, o painel **Objects** lista os sinais da instância selecionada com nome, valor atual, tipo (sinal, porta de entrada, porta de saída) e permite arrastá-los para a janela de ondas. Aqui o painel (`src/renderer/src/features/waveform/ObjectsPanel.tsx`) mostra só nome e largura, e acrescenta sinais apenas por duplo clique.

Depois da Fase 01 deste bloco, o painel mostra os sinais da "instância atual", escolhida na aba `sim`.

Fazer:

1. **Colunas**: `Name`, `Value`, `Kind`.
   - `Value`: valor do sinal no cursor ativo da onda (ou no fim da simulação, se não houver cursor), formatado com `formatValue` de `src/shared/waveform/radix.ts` na base padrão da largura (`defaultRadix`). Atualiza quando o cursor ativo muda.
   - `Kind`: `In`, `Out`, `InOut` ou `Signal`. A direção vem da declaração de portas da entidade no código VHDL. Criar em `src/shared/vhdl/scan.ts` a função `scanPorts(src, entidade)` que devolve `{ name, mode }[]` (modo omitido vale `in`). O painel recebe um mapa `nome da porta → modo` para a entidade da instância atual; quando a entidade não é encontrada nos arquivos do projeto, todos os sinais aparecem como `Signal`.
2. **Entidade da instância.** O VCD dá o nome da instância, não o da entidade. Para o nível de topo, a entidade é o Top selecionado. Para instâncias internas, procurar no código do pai a instanciação com aquele rótulo (`<rótulo> : entity work.<entidade>` ou `<rótulo> : <componente>`); criar `scanInstances(src)` em `scan.ts` devolvendo `{ label, entity }[]`. Sem correspondência, `Signal` para todos.
3. **Seleção e ações.** Seleção múltipla no painel (clique, Ctrl+clique, Shift+clique). `Add all` passa a ser `Add to Wave`, que acrescenta os selecionados (ou todos, sem seleção). Duplo clique acrescenta um sinal.
4. **Arrastar.** Arrastar um ou vários sinais do painel e soltar sobre a lista de sinais da onda acrescenta-os na posição em que foram soltos.
5. **Ordenação.** Clique no cabeçalho de `Name` ou `Kind` ordena por aquela coluna; segundo clique inverte.

## Premissas

- A direção das portas vem do código-fonte porque o arquivo VCD não a registra.
- O cursor ativo é o definido no Bloco 03 · Fase 04; se aquela fase ainda não foi feita, é o cursor C1.
- Para ler o código do pai, o renderer usa os textos dos arquivos do projeto; se for preciso ler arquivos, usar `api.readFile`, que já existe.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 04 · Fase 01 (instância atual).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/shared/vhdl/scan.ts`, `src/renderer/src/features/waveform/` (`ObjectsPanel.tsx`, `Waveform.tsx`, `SignalList.tsx`, `scopes.ts`), `src/renderer/src/app/` (`App.tsx`, `styles.css`), `tests/shared/`, `tests/renderer/`.
- Não mexer: `src/main/`, contrato de IPC, `src/shared/waveform/vcd.ts`, sessão salva.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `tests/shared/vhdl.test.ts` cobre `scanPorts`: para `port (clk, rst : in std_logic; q : out std_logic_vector(3 downto 0); d : std_logic)` devolve `clk` e `rst` como `in`, `q` como `out` e `d` como `in`.
- [ ] 3. O mesmo arquivo cobre `scanInstances`: reconhece `dut : entity work.counter port map (...)` e `u1 : counter port map (...)`.
- [ ] 4. `ObjectsPanel.tsx` desenha as colunas `Name`, `Value` e `Kind`, e os itens têm o atributo `draggable`.
- [ ] 5. Há teste em `tests/renderer/` mostrando que inserir sinais na lista da onda em uma posição dada (função de `waveItems.ts`) os coloca naquela posição sem duplicar os que já existem.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
