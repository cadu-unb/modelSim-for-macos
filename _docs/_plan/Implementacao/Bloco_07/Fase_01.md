# Bloco 07 · Fase 01: Painéis que mudam de lugar, somem e voltam

Status: pendente

## Pedido

A disposição da janela é fixa (`src/renderer/src/app/App.tsx`): painel de arquivos à esquerda, abas de editor e onda no centro, Transcript embaixo; o painel Objects fica preso dentro da janela de ondas (`src/renderer/src/features/waveform/Waveform.tsx` desenha `ObjectsPanel`). O usuário pediu mais flexibilidade no arranjo das janelas.

Criar um arranjo configurável, guardado entre uma abertura e outra do app.

Fazer:

1. **Modelo** (código puro) em `src/renderer/src/ui/layout.ts`:
   - regiões: `left`, `right`, `bottom`; o centro é fixo e contém as abas de editor e a onda;
   - painéis móveis: `project` (arquivos), `objects`, `transcript`; cada um tem região, visibilidade e ordem dentro da região;
   - tamanhos: largura de `left` e de `right`, altura de `bottom`;
   - funções: `movePanel(layout, painel, região)`, `togglePanel(layout, painel)`, `resizeRegion(layout, região, tamanho)` (com mínimo de 140 px e máximo de 70% da janela), `resetLayout()`;
   - arranjo padrão: `project` em `left`, `objects` em `right`, `transcript` em `bottom`, todos visíveis;
   - leitura e gravação em `localStorage` (chave `vhdlsim.layout.v1`); valor ausente ou inválido cai no padrão.
2. **Painel Objects fora da onda.** `ObjectsPanel` passa a ser um painel do app, desenhado por `App.tsx` na região definida pelo arranjo, recebendo os dados da simulação e a ação de acrescentar sinais à onda. O botão `Objects` da barra da onda passa a mostrar ou esconder esse painel.
3. **Casca.** `App.tsx` desenha as regiões a partir do arranjo. Região sem painel visível não ocupa espaço. Dois painéis na mesma região lateral ficam um acima do outro, com divisória arrastável; na região de baixo ficam lado a lado. As divisórias entre regiões continuam arrastáveis (hoje `useSplitters.ts`).
4. **Cabeçalho de painel** padronizado (componente em `src/renderer/src/ui/Panel.tsx`): título, e um botão de menu com `Move to Left`, `Move to Right`, `Move to Bottom`, `Hide`.
5. **Menu View** (`src/shared/menu.ts` e valores de `MenuAction` em `src/shared/contract.ts`): `Project`, `Objects` e `Transcript` como itens que mostram ou escondem o painel, com marca quando visível, e `Reset Layout`.
6. O foco do campo de comando do Transcript, a seleção de arquivo e a onda carregada não se perdem ao mover um painel.

## Premissas

- Decisão do usuário (D3, 2026-12-17): "eu acho que você está caminhando na direção certa, poderia haver mais flexibilidade no arranjo das janelas". Não haverá etapa de maquete; o arranjo flexível entra como bloco próprio.
- Regiões fixas com painéis móveis, em vez de janelas flutuantes livres: cobre mover, esconder e redimensionar com um modelo simples de guardar e testar. Arrastar o painel com o mouse é a Fase 02 deste bloco.
- O centro (editor e onda) não é móvel: é a área de trabalho principal.
- O arranjo fica em `localStorage` porque é preferência da máquina, não do projeto.
- O seletor `.bottom form input`, usado pelo smoke para digitar comandos, precisa continuar encontrando o campo do Transcript em qualquer região: manter a classe `bottom` no contêiner do painel Transcript, ou ajustar o seletor em `src/main/app/smoke.ts`.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface, `npm run test:ui`).
- Bloco 01 · Fase 02 (modelo de menu em `src/shared/menu.ts`), já concluída.

## Escopo

- Pode mexer: `src/renderer/src/ui/` (`layout.ts`, `Panel.tsx` novos), `src/renderer/src/app/`, `src/renderer/src/features/waveform/` (`Waveform.tsx`, `ObjectsPanel.tsx`), `src/renderer/src/features/project/ProjectPanel.tsx`, `src/renderer/src/features/transcript/Transcript.tsx`, `src/shared/menu.ts`, `src/shared/contract.ts`, `src/main/app/smoke.ts` (só o seletor, se preciso), `tests/`, `tests/ui/`.
- Não mexer: `src/main/ghdl/`, sessão salva do projeto, lógica de simulação.
- Regra de camadas: `features/` não importa de `app/`; componentes comuns ficam em `src/renderer/src/ui/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `tests/renderer/layout.test.ts` cobre: `movePanel` muda a região e põe o painel no fim da ordem; `togglePanel` alterna a visibilidade; `resizeRegion` respeita mínimo e máximo; texto inválido em `localStorage` resulta no arranjo padrão.
- [ ] 3. `Waveform.tsx` não desenha mais `ObjectsPanel`; `App.tsx` desenha os painéis a partir do arranjo.
- [ ] 4. Roteiro `layout-move` em `tests/ui/`: mover `transcript` para a direita pelo menu do cabeçalho faz o painel aparecer na região direita, e um comando digitado depois (`help`) ainda aparece no Transcript.
- [ ] 5. Roteiro `layout-persist` em `tests/ui/`: esconder `objects` pelo menu View, e conferir que `localStorage` guarda o painel como oculto e que `Reset Layout` o traz de volta.
- [ ] 6. `npm run test:ui` passa com todos os roteiros, e o relatório de retorno traz as capturas de `layout-move` e do arranjo padrão.
