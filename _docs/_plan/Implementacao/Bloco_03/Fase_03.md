# Bloco 03 · Fase 03: Grupos de sinais

Status: pendente

## Pedido

No ModelSim, sinais da janela de ondas podem ser reunidos em um **grupo** com nome, que abre e fecha (`add wave -group "Control" /tb/clk /tb/rst`). Acrescentar grupos à lista da onda.

A lista da onda é `WaveItem[]` em `src/renderer/src/features/waveform/waveItems.ts`. Depois da Fase 01 deste bloco, `WaveItem` é uma união com `kind: 'signal'` e `kind: 'divider'`, salva na sessão (`src/renderer/src/features/simulation/session.ts`, versão 3). A Fase 02 trouxe seleção múltipla.

Fazer:

1. **Modelo.** Novo tipo de item: `{ kind: 'group', id, name, collapsed, items }`, onde `items` contém só sinais e divisores (um nível; grupo dentro de grupo não é permitido).
2. **Linhas.** `buildRows` gera uma linha de cabeçalho para o grupo e, se não estiver fechado, as linhas dos itens internos com recuo. Cada linha passa a saber em que grupo está.
3. **Funções puras** em `waveItems.ts`: `groupItems(items, selecionados, nome)` (cria o grupo na posição do primeiro selecionado), `ungroup(items, id)` (devolve os itens ao nível principal, no lugar do grupo), `toggleGroup(items, id)`, `renameGroup(items, id, nome)`. `itemsForData`, `addSignals`, `setRadixAll`, `moveItem` e `removeItem` passam a percorrer os grupos.
4. **Sessão.** O formato continua na versão 3; o tipo `group` é só mais um valor de `kind`. Sessões sem grupos continuam válidas.
5. **Interface.**
   - cabeçalho do grupo com seta para abrir e fechar, nome e quantidade de sinais; clique na seta ou `Enter` alterna;
   - menu de contexto com vários itens selecionados: `Group…` (pede o nome com o `PromptDialog` existente);
   - menu de contexto no cabeçalho: `Rename…`, `Ungroup`, `Remove Group` (remove o grupo e os sinais dele);
   - arrastar um sinal para dentro ou para fora de um grupo aberto o move de nível; arrastar o cabeçalho move o grupo inteiro;
   - no canvas, o cabeçalho é uma faixa sem forma de onda.
6. **Comando.** `add wave -group <nome> <padrão> [<padrão> ...]` em `src/renderer/src/features/transcript/commands.ts`: cria o grupo, ou acrescenta ao grupo de mesmo nome, com os sinais que casam com os padrões (mesma regra de `matchSignals`). Atualizar `help.ts` e a tabela de comandos do `README.md`.

## Premissas

- Um nível de grupo: cobre o uso comum e mantém simples as regras de arrastar e de salvar. Grupos aninhados podem vir depois sem mudar o formato.
- Remover o grupo remove os sinais dele; para manter os sinais existe `Ungroup`.
- Grupo fechado não mostra uma forma de onda resumida.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 03 · Fase 02 (seleção múltipla).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/waveform/` (`waveItems.ts`, `SignalList.tsx`, `draw.ts`, `Waveform.tsx`, `WaveContextMenu.tsx`), `src/renderer/src/features/simulation/session.ts`, `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/App.tsx`, `src/renderer/src/app/styles.css`, `README.md` (só a tabela de comandos), `tests/renderer/`.
- Não mexer: `src/shared/`, `src/main/`, contrato de IPC.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Há testes mostrando que: `groupItems` cria o grupo na posição do primeiro selecionado com os itens na ordem original; `ungroup` devolve os itens ao lugar do grupo; `buildRows` omite os itens de um grupo fechado.
- [ ] 3. Há teste mostrando que `itemsForData` mantém o grupo e retira dele só os sinais que não existem mais nos dados novos.
- [ ] 4. Há teste mostrando que uma sessão com um grupo é gravada por `serializeSession` e lida de volta por `parseSession` sem perda.
- [ ] 5. Há teste mostrando que `parseCommand('add wave -group Control clk rst')` devolve o grupo `Control` com os padrões `clk` e `rst`; `help.ts` e o `README.md` citam `add wave -group`.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
