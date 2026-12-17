# Bloco 03 · Fase 05: Buscar por valor, por borda e por nome

Status: pendente

## Pedido

O ModelSim tem busca na janela de ondas: ir para a próxima transição de um sinal, ir para o próximo instante em que o sinal assume um valor, e localizar um sinal pelo nome. Aqui só existem as setas ←/→ para a borda anterior ou seguinte.

Os dados da onda são `VcdSignal` (`src/shared/waveform/vcd.ts`): cada sinal tem `changes: { t, v }[]` em ordem de tempo, com `v` em binário. A conversão de valores para texto está em `src/shared/waveform/radix.ts` (`formatValue`).

Fazer:

1. **Funções puras** em `src/shared/waveform/search.ts`:
   - `findEdge(sig, from, dir, tipo)`: próxima mudança depois de `from` (ou anterior, com `dir = -1`), com `tipo` em `'any' | 'rising' | 'falling'`; `rising` e `falling` só valem para sinais de 1 bit;
   - `findValue(sig, from, dir, valor)`: próximo instante em que o sinal passa a valer `valor`. O valor digitado aceita os mesmos formatos do comando `force`: binário (`0101`), com base (`16#A`, `10#9`), `x"A"`; para vetores, é comparado depois de preenchido à largura do sinal;
   - as duas devolvem o tempo ou `null`.
2. **Barra de busca** na janela de ondas, aberta com Ctrl+F (foco na onda) ou por um botão na barra da onda:
   - modo **Signal**: filtra pelo nome e seleciona a linha correspondente na lista, rolando até ela; `Enter` vai para a próxima ocorrência;
   - modo **Value**: campo para o valor e botões anterior / próximo, agindo sobre o sinal ativo e movendo o cursor ativo;
   - modo **Edge**: escolha `any`, `rising` ou `falling` e botões anterior / próximo;
   - quando não há resultado, a barra mostra `Not found` e o cursor não se move;
   - `Esc` fecha a barra.
3. Quando o cursor é levado a um tempo fora da área visível, a janela se desloca para mostrá-lo, mantendo o zoom.
4. As setas ←/→ passam a usar `findEdge` com `any`.

## Premissas

- A busca age sobre um sinal por vez (o sinal ativo), como no ModelSim.
- "Cursor ativo" e "sinal ativo" são os definidos nas fases 02 e 04 deste bloco; se a Fase 04 ainda não tiver sido feita, o cursor ativo é o C1.
- As funções ficam em `src/shared/` porque são puras e serão reutilizadas pelo comando `examine` do Bloco 04.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 03 · Fase 02.

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/shared/waveform/search.ts` (novo), `src/renderer/src/features/waveform/` (`Waveform.tsx`, `SearchBar.tsx` novo, `timeAxis.ts` para o deslocamento), `src/renderer/src/app/styles.css`, `tests/shared/`, `tests/renderer/`.
- Não mexer: `src/shared/waveform/vcd.ts`, `src/shared/waveform/radix.ts` (só usar), `src/main/`, sessão salva.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa (incluindo `tests/architecture.test.ts`, que proíbe `src/shared` de importar React, Electron ou Node).
- [ ] 2. Existe `tests/shared/search.test.ts` cobrindo: `findEdge` com `rising` ignora bordas de descida; `findEdge` com `dir = -1` devolve a borda anterior; devolve `null` depois da última mudança.
- [ ] 3. O mesmo arquivo cobre `findValue`: em um vetor de 4 bits, `16#A`, `1010` e `x"A"` encontram o mesmo instante; valor que nunca ocorre devolve `null`.
- [ ] 4. `Waveform.tsx` abre a barra de busca com Ctrl+F e a fecha com `Esc`; o componente `SearchBar.tsx` existe com os três modos.
- [ ] 5. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
