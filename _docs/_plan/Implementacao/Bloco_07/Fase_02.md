# Bloco 07 · Fase 02: Arrastar painéis para encaixar e maximizar com duplo clique

Status: pendente

## Pedido

A Fase 01 deste bloco criou o arranjo de painéis: modelo em `src/renderer/src/ui/layout.ts` (regiões `left`, `right`, `bottom`; painéis `project`, `objects`, `transcript`; funções `movePanel`, `togglePanel`, `resizeRegion`, `resetLayout`), cabeçalho padronizado em `src/renderer/src/ui/Panel.tsx` com menu `Move to …`, e a casca em `src/renderer/src/app/App.tsx`. Mover um painel exige abrir o menu do cabeçalho. Acrescentar o gesto direto.

Fazer:

1. **Arrastar para encaixar.** Arrastar o cabeçalho de um painel mostra três áreas de destino sobre a janela (faixas à esquerda, à direita e embaixo), destacadas quando o ponteiro está sobre elas. Soltar sobre uma área move o painel para aquela região (`movePanel`). Soltar fora das áreas ou apertar `Esc` cancela. Um arrasto de menos de 6 pontos de tela não inicia o gesto, para não atrapalhar o clique.
2. **Ordem dentro da região.** Soltar sobre a metade de cima (ou esquerda, na região de baixo) de um painel que já está na região põe o painel arrastado antes dele; sobre a outra metade, depois. Acrescentar `reorderPanel(layout, painel, região, posição)` ao modelo.
3. **Maximizar.** Duplo clique no cabeçalho de um painel, ou na barra de abas do centro, faz aquela área ocupar toda a janela abaixo da barra de ferramentas; outro duplo clique, ou `Esc`, restaura. O estado de maximizado não é gravado: ao reabrir o app, vale o arranjo normal.
4. **Teclado.** Itens novos no menu View (`src/shared/menu.ts`): `Maximize Active Panel` com o atalho `CmdOrCtrl+Shift+M`, que age sobre o painel que tem o foco (ou o centro, se o foco estiver no editor ou na onda).

## Premissas

- Áreas de destino fixas (três faixas), em vez de encaixe livre em qualquer borda de qualquer painel: combina com o modelo de três regiões e é previsível.
- O gesto usa eventos de ponteiro comuns (`pointerdown`, `pointermove`, `pointerup`), não a API de arrastar e soltar do navegador, para poder ser exercitado pelos roteiros de interface.
- Painéis não viram janelas separadas do sistema nesta fase.

## Depende de

- Bloco 07 · Fase 01.
- Bloco 06 · Fase 02 (roteiros de interface).

## Escopo

- Pode mexer: `src/renderer/src/ui/` (`layout.ts`, `Panel.tsx`, componente novo das áreas de destino), `src/renderer/src/app/`, `src/shared/menu.ts`, `src/shared/contract.ts`, `tests/`, `tests/ui/`.
- Não mexer: `src/main/`, conteúdo dos painéis (`features/`), sessão salva.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `tests/renderer/layout.test.ts` cobre `reorderPanel`: põe o painel na posição pedida e mantém os demais na ordem.
- [ ] 3. Roteiro `layout-drag` em `tests/ui/`: arrastar o cabeçalho de `project` até a faixa da direita move o painel para a região direita; um arrasto de 3 pontos não move nada.
- [ ] 4. Roteiro `layout-maximize` em `tests/ui/`: duplo clique no cabeçalho do Transcript faz o painel ocupar a largura da janela e esconder os outros; `Esc` restaura o arranjo anterior.
- [ ] 5. `npm run test:ui` passa com todos os roteiros, e o relatório de retorno traz a captura das áreas de destino durante um arrasto.
