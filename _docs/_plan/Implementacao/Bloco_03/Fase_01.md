# Bloco 03 · Fase 01: Divisores na onda e lista de itens com tipos

Status: pendente

## Pedido

No ModelSim, a janela de ondas aceita **divisores**: linhas com um rótulo que separam grupos de sinais (`add wave -divider "Clock"`). Aqui a lista da onda só tem sinais. O modelo está em `src/renderer/src/features/waveform/waveItems.ts` (`WaveItem = { key, radix, expanded? }`) e é salvo por projeto em `<projeto>/.vhdlsim/session-<top>.json` por `src/renderer/src/features/simulation/session.ts` (`SESSION_VERSION = 2`).

Fazer:

1. **Modelo.** `WaveItem` vira uma união com o campo `kind`:
   - `{ kind: 'signal', key, radix, expanded? }` (o que existe hoje);
   - `{ kind: 'divider', id, label }` (`id` é um texto único gerado ao criar).
   As funções de `waveItems.ts` passam a tratar os dois tipos: `buildRows` gera uma linha para o divisor (sem sinal); `itemsForData` mantém os divisores quando chegam dados novos; `moveItem` e `removeItem` funcionam com divisores; `setRadix`, `setRadixAll` e `toggleExpand` ignoram divisores; `addSignals` não duplica sinais e não mexe em divisores.
2. **Sessão.** `SESSION_VERSION` passa a 3. `parseSession` aceita arquivos da versão 2, convertendo cada item sem `kind` em `kind: 'signal'`. Versões anteriores à 2 continuam sendo ignoradas para a lista de ondas, como hoje.
3. **Desenho.** Na lista (`SignalList.tsx`), o divisor aparece como uma faixa com o rótulo centralizado, ocupando as colunas de nome e valor. No canvas (`draw.ts`), a linha do divisor é uma faixa de fundo mais claro, sem forma de onda.
4. **Comandos.** Em `src/renderer/src/features/transcript/commands.ts`: `add wave -divider <rótulo>` (o rótulo pode ter espaços e vir entre aspas ou chaves) gera um comando novo `{ kind: 'add-divider', label }`, executado em `src/renderer/src/app/App.tsx`. Atualizar o texto de ajuda em `help.ts` e a tabela de comandos do `README.md`.
5. **Menu de contexto** (`WaveContextMenu.tsx`): em um sinal, novo item `Insert Divider…` (pede o rótulo com o `PromptDialog` já existente e insere acima da linha). Em um divisor, o menu mostra só `Rename…` e `Remove`.
6. Arrastar para reordenar e a tecla `Delete` funcionam com divisores.

## Premissas

- O campo `kind` prepara o modelo para os grupos (Fase 03 deste bloco) sem outra mudança de formato.
- Arquivos de sessão da versão 2 são convertidos, não descartados: o usuário não perde a lista de sinais salva.
- Divisores não têm valor nem base numérica.

## Depende de

- nada (se o Bloco 02 · Fase 02 já foi feito, a pintura segue o mecanismo de lá).

## Escopo

- Pode mexer: `src/renderer/src/features/waveform/` (`waveItems.ts`, `SignalList.tsx`, `draw.ts`, `Waveform.tsx`, `WaveContextMenu.tsx`), `src/renderer/src/features/simulation/session.ts`, `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/App.tsx`, `src/renderer/src/app/styles.css`, `README.md` (só a tabela de comandos), `tests/renderer/`.
- Não mexer: `src/shared/`, `src/main/`, contrato de IPC.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Há testes em `tests/renderer/` mostrando que: `buildRows` devolve uma linha sem sinal para um divisor; `itemsForData` mantém os divisores quando os dados mudam; `setRadixAll` não altera divisores.
- [ ] 3. Há teste mostrando que `parseSession` converte uma sessão da versão 2 (itens sem `kind`) em itens `kind: 'signal'` e aceita a versão 3 com um divisor.
- [ ] 4. Há teste mostrando que `parseCommand('add wave -divider "Clock and reset"')` devolve `{ kind: 'add-divider', label: 'Clock and reset' }`.
- [ ] 5. `help.ts` e a tabela de comandos do `README.md` citam `add wave -divider`.
