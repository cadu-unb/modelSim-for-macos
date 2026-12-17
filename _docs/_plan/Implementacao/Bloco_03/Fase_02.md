# Bloco 03 · Fase 02: Seleção múltipla na lista de sinais

Status: pendente

## Pedido

Na janela de ondas só uma linha pode ser selecionada (`selected: number | null` em `src/renderer/src/features/waveform/Waveform.tsx`). No ModelSim seleciona-se vários sinais para remover, mover, mudar a base ou agrupar de uma vez.

Fazer:

1. **Seleção.** Trocar a seleção única por um conjunto de linhas mais uma linha âncora:
   - clique: seleciona só aquela linha;
   - Ctrl+clique: inclui ou retira a linha;
   - Shift+clique: seleciona o intervalo da âncora até a linha;
   - Ctrl+A com o foco na onda: seleciona tudo;
   - setas ↑/↓ movem a seleção de uma linha; Shift+↑/↓ estendem o intervalo.
   A regra de seleção fica em funções puras em `src/renderer/src/features/waveform/selection.ts` (`click`, `toggle`, `range`, `all`), testáveis sem React.
2. **Ações sobre a seleção.**
   - `Delete` / `Backspace`: remove todos os itens selecionados;
   - arrastar: move todos os selecionados juntos, mantendo a ordem entre eles;
   - menu de contexto: a troca de base (`Binary`, `Hex`, `Unsigned`, `Signed`) e `Remove` valem para todos os selecionados; o título do menu mostra quantos são.
3. **Linha ativa.** As funções que precisam de um único sinal (pular para a próxima borda com ←/→, encaixe do cursor na borda, expandir vetor com `Enter`) usam a linha âncora.
4. **Desenho.** Todas as linhas selecionadas ficam destacadas na lista e no canvas (`draw.ts` recebe o conjunto em vez de um índice).
5. Linhas de bit de um vetor expandido: selecionar uma delas age sobre o vetor inteiro nas ações de remover e mover, como hoje.

## Premissas

- A seleção é estado de tela e não entra na sessão salva.
- `Force…` e `NoForce` continuam valendo para um único sinal (a linha âncora), porque o diálogo de force pede um valor por sinal.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 03 · Fase 01 (lista com tipos; divisores também podem ser selecionados, movidos e removidos).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/waveform/` (`selection.ts` novo, `Waveform.tsx`, `SignalList.tsx`, `WaveContextMenu.tsx`, `draw.ts`, `waveItems.ts` para mover e remover vários), `src/renderer/src/app/styles.css`, `tests/renderer/`.
- Não mexer: `src/shared/`, `src/main/`, formato da sessão, comandos do Transcript.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Existe `tests/renderer/selection.test.ts` cobrindo: clique simples substitui a seleção; Ctrl+clique inclui e depois retira a mesma linha; Shift+clique seleciona o intervalo a partir da âncora nos dois sentidos.
- [ ] 3. Há teste em `tests/renderer/` mostrando que mover três itens não vizinhos para uma posição mantém a ordem relativa entre eles, e que remover vários itens de uma vez devolve a lista sem eles.
- [ ] 4. Em `Waveform.tsx` não existe mais o estado `selected` do tipo `number | null`; `drawWaves` recebe o conjunto de linhas selecionadas.
- [ ] 5. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
