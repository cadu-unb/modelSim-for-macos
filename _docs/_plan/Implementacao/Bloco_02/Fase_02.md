# Bloco 02 · Fase 02: Onda sem re-renderizar o React a cada movimento

Status: pendente

## Pedido

Em `src/renderer/src/features/waveform/Waveform.tsx`, a posição dos cursores (`cursors`), o zoom e deslocamento horizontal (`view`) e a rolagem vertical (`scrollTop`) são estado do React (`useState`). Cada movimento do mouse ao arrastar um cursor, cada passo da roda e cada rolagem chamam `setState`, o que re-renderiza o componente inteiro (barra, painel Objects, lista de sinais) antes de repintar o canvas.

Tirar essas três coisas do estado do componente:

1. Criar `src/renderer/src/features/waveform/waveView.ts`: um armazenamento pequeno, sem React, com `get()`, `set(parcial)` e `subscribe(fn)`, guardando `{ view, cursors, scrollTop }`. As funções puras que já existem em `timeAxis.ts` (`zoomView`, `fitView`, `viewBetween`, `snapToEdge`, `edgeFrom`) continuam sendo usadas.
2. Em `Waveform.tsx`, os manipuladores de mouse, roda, rolagem e teclado passam a chamar o armazenamento. A pintura (`drawWaves`) é agendada por `requestAnimationFrame` a partir de `subscribe`, no máximo uma vez por quadro.
3. O que precisa mostrar esses valores em texto assina o armazenamento por conta própria (por exemplo com `useSyncExternalStore`), em componentes pequenos:
   - leitura de C1, C2, Δ e frequência na barra da onda;
   - coluna "Value @C1" de `SignalList.tsx`.
   Assim, mover o cursor atualiza só esses trechos.
4. A seleção de linha, o menu de contexto e a lista de sinais continuam como estado normal.
5. Comportamento preservado: clique posiciona C1; Shift+clique ou botão direito posiciona C2; arrastar move C1 com encaixe na borda; Ctrl+roda dá zoom no ponto do mouse; Shift+roda ou roda horizontal desloca; teclas `I`, `O`, `F`, setas, `Delete`, `Enter`; ajuste automático quando uma simulação muda a duração; cursores além do novo fim são removidos.

## Premissas

- Armazenamento próprio em vez de biblioteca de estado: são três campos, e o projeto não tem dependência de estado.
- A coluna de valores acompanha o cursor em tempo real, como hoje; só deixa de arrastar o resto da árvore junto.
- Se a medição da Fase 01 estiver ligada (`VHDLSIM_PERF=1`), a linha `perf: drag …` deve mostrar renders do componente `Waveform` iguais a 0 durante o arrasto.

## Depende de

- Bloco 02 · Fase 01 (contador de renders usado na conferência).

## Escopo

- Pode mexer: `src/renderer/src/features/waveform/` (`waveView.ts` novo, `Waveform.tsx`, `SignalList.tsx`, `draw.ts` se precisar de ajuste na assinatura), `tests/renderer/`.
- Não mexer: `src/shared/`, `src/main/`, `waveItems.ts` (modelo da lista de sinais), formato da sessão salva, aparência.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa, incluindo os testes já existentes em `tests/renderer/waveform.test.ts`.
- [ ] 2. Existe `tests/renderer/waveView.test.ts` cobrindo: `set` notifica os assinantes; assinante removido não é mais chamado; definir um cursor não altera `view`.
- [ ] 3. Em `Waveform.tsx` não existe mais `useState` para `view`, `cursors` nem `scrollTop`.
- [ ] 4. Em `Waveform.tsx`, o manipulador de `mousemove` do arrasto do cursor não chama nenhum `set…` de `useState`; ele só atualiza o armazenamento de `waveView.ts`.
- [ ] 5. `drawWaves` é chamado a partir de um `requestAnimationFrame` agendado no `subscribe` do armazenamento, com proteção para não agendar duas vezes no mesmo quadro.
