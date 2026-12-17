# Bloco 03 · Fase 04: Vários cursores, com nome e trava

Status: pendente

## Pedido

A janela de ondas tem dois cursores fixos, C1 e C2 (`cursors: [number | null, number | null]` em `src/renderer/src/features/waveform/Waveform.tsx`; se o Bloco 02 · Fase 02 já foi feito, eles estão no armazenamento `waveView.ts`). No ModelSim o usuário cria quantos cursores quiser, dá nome, trava no lugar e lê a diferença de tempo entre cursores vizinhos.

Fazer:

1. **Modelo.** Lista de cursores `{ id, name, t, locked }` e o `id` do cursor ativo, com funções puras em `src/renderer/src/features/waveform/cursors.ts`: `addCursor(lista, t)` (nome padrão `Cursor N`), `removeCursor`, `renameCursor`, `moveCursor` (não move se `locked`), `toggleLock`, `deltas(lista)` (diferenças entre cursores vizinhos em ordem de tempo).
2. **Interação.**
   - clique no canvas ou na régua: move o cursor ativo (com o encaixe na borda que já existe); se não houver cursor, cria o primeiro;
   - Shift+clique: move o segundo cursor, criando-o se não existir (mantém o gesto atual de medir com dois cursores);
   - clique sobre a linha de um cursor: torna-o ativo e permite arrastá-lo;
   - teclas ←/→: levam o cursor ativo à borda anterior ou seguinte do sinal ativo.
3. **Painel de cursores.** Uma faixa abaixo da área de ondas com uma linha por cursor: nome (duplo clique renomeia), tempo, cadeado (clique alterna a trava) e botão de remover; um botão `+` cria um cursor no centro da janela visível. Entre linhas de cursores vizinhos no tempo, mostrar a diferença e a frequência equivalente.
4. **Barra da onda.** A leitura fixa `C1 / C2 / Δ` dá lugar ao tempo do cursor ativo; o botão de zoom entre cursores usa o cursor ativo e o vizinho mais próximo.
5. **Coluna de valores.** `Value @C1` passa a mostrar o valor no cursor ativo; o cabeçalho mostra o nome desse cursor.
6. **Desenho.** `draw.ts` pinta todos os cursores: o ativo em amarelo cheio, os outros em ciano, os travados com linha tracejada; a etiqueta na régua mostra o nome e o tempo.
7. **Sessão.** Os cursores são salvos em `<projeto>/.vhdlsim/session-<top>.json` (campo novo `cursors` em `src/renderer/src/features/simulation/session.ts`); arquivos sem o campo continuam válidos. Cursores além do fim de uma simulação nova são mantidos, mas desenhados só se couberem.

## Premissas

- O gesto Shift+clique continua medindo com um segundo cursor, para quem já usa o app.
- O valor mostrado na coluna é sempre o do cursor ativo, como no ModelSim.
- Sem limite de quantidade de cursores; o painel rola se passar da altura.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 03 · Fase 02 (linha ativa da seleção, usada para pular para bordas).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/waveform/` (`cursors.ts` novo, `Waveform.tsx`, `draw.ts`, `SignalList.tsx`, `waveView.ts` se existir), `src/renderer/src/features/simulation/` (`session.ts`, `useSession.ts`), `src/renderer/src/app/styles.css`, `tests/renderer/`.
- Não mexer: `src/shared/`, `src/main/`, comandos do Transcript.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Existe `tests/renderer/cursors.test.ts` cobrindo: `addCursor` dá nomes `Cursor 1`, `Cursor 2`; `moveCursor` não altera um cursor travado; `deltas` devolve as diferenças entre vizinhos em ordem de tempo, qualquer que seja a ordem de criação.
- [ ] 3. Há teste mostrando que uma sessão com dois cursores (um travado) é gravada e lida de volta sem perda, e que uma sessão sem o campo `cursors` é aceita.
- [ ] 4. Em `Waveform.tsx` não existe mais o par fixo de cursores (`[number | null, number | null]`).
- [ ] 5. `draw.ts` recebe a lista de cursores e o `id` do ativo.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
