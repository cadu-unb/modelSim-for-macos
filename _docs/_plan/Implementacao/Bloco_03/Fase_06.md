# Bloco 03 · Fase 06: Cor, altura e mais bases por sinal

Status: pendente

## Pedido

No ModelSim cada sinal da onda tem propriedades de exibição: cor do traço, altura da linha e base numérica (binário, octal, decimal, sem sinal, hexadecimal, ASCII). Aqui todos os sinais são verdes, têm 24 px de altura (`ROW_H` em `src/renderer/src/features/waveform/draw.ts`) e as bases são quatro: `bin`, `hex`, `unsigned`, `signed` (`src/shared/waveform/radix.ts`).

Fazer:

1. **Bases novas** em `src/shared/waveform/radix.ts`: `oct` (octal) e `ascii` (cada 8 bits vira um caractere; bytes fora de 32 a 126 aparecem como `.`; largura que não é múltipla de 8 é preenchida com zeros à esquerda). `formatValue` trata os dois; valores com bits indefinidos (`U`, `X`, `Z`…) seguem a mesma regra usada hoje para `hex`.
2. **Modelo.** Itens de sinal (`kind: 'signal'` em `src/renderer/src/features/waveform/waveItems.ts`) ganham dois campos opcionais: `color` (uma chave de uma paleta fixa) e `height` (`'normal' | 'tall'`, 24 e 48 px). Ausentes, valem verde e `normal`. A sessão salva (`src/renderer/src/features/simulation/session.ts`) aceita arquivos sem esses campos.
3. **Paleta** em `src/renderer/src/features/waveform/theme.ts` (criar o arquivo se não existir): oito cores com nome (`green`, `yellow`, `cyan`, `magenta`, `orange`, `blue`, `red`, `white`), legíveis sobre fundo preto. As cores de valores indefinidos (`X` vermelho, `Z` amarelo, `U` laranja) não mudam e prevalecem sobre a cor escolhida.
4. **Desenho.** A tabela de posições `rowLayout` / `rowAt` de `waveItems.ts` (criada na Fase 01 deste bloco) passa a devolver 48 px para sinais com altura `tall`; como `draw.ts`, `SignalList.tsx` e `Waveform.tsx` já usam a tabela, a altura variável vale nos três. Em resumo, `draw.ts` deixa de supor altura fixa: a posição vertical de cada linha vem da soma das alturas anteriores. A lista de sinais (`SignalList.tsx`) usa as mesmas alturas, para continuar alinhada com o canvas. A conversão de coordenada do mouse em linha (`Waveform.tsx`) usa a mesma tabela de posições.
5. **Menu de contexto** (`WaveContextMenu.tsx`): submenu `Radix` com as seis bases, submenu `Color` com a paleta, e `Height` com `Normal` / `Tall`. Com vários sinais selecionados, vale para todos.
6. **Comandos.** `radix` aceita também `oct`, `octal` e `ascii` (`src/renderer/src/features/transcript/commands.ts`); `add wave` aceita `-radix <base>` e `-color <nome>` antes dos padrões. Atualizar `help.ts` e a tabela de comandos do `README.md`.

## Premissas

- Paleta fixa em vez de seletor de cor livre: garante contraste sobre o fundo preto e dispensa componente novo.
- Duas alturas bastam para destacar um sinal; exibição analógica fica fora deste plano.
- `decimal` continua sendo sinônimo de `signed` e `dec` de `unsigned`, como já está em `commands.ts`.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 03 · Fase 02 (ações sobre vários sinais selecionados).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/shared/waveform/radix.ts`, `src/renderer/src/features/waveform/` (`waveItems.ts`, `draw.ts`, `theme.ts`, `SignalList.tsx`, `Waveform.tsx`, `WaveContextMenu.tsx`), `src/renderer/src/features/simulation/session.ts`, `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/App.tsx`, `src/renderer/src/app/styles.css`, `README.md` (só a tabela de comandos), `tests/shared/`, `tests/renderer/`.
- Não mexer: `src/shared/waveform/vcd.ts`, `src/main/`, contrato de IPC.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `tests/shared/radix.test.ts` cobre: `formatValue('11111111', 'oct')` devolve `377`; `formatValue('0100100001101001', 'ascii')` devolve `Hi`; um byte `00000001` em `ascii` devolve `.`.
- [ ] 3. Há teste mostrando que uma sessão com `color` e `height` em um sinal é gravada e lida sem perda, e que uma sessão sem esses campos é aceita.
- [ ] 4. Há teste mostrando que `parseCommand('add wave -radix hex -color cyan /tb/*')` devolve o padrão `/tb/*` com base `hex` e cor `cyan`.
- [ ] 5. Há teste mostrando que `rowLayout` devolve altura 48 para um sinal `tall` e desloca as linhas seguintes em 24 px a mais.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
