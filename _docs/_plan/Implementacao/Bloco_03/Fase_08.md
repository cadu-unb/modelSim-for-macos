# Bloco 03 · Fase 08: Exportar a onda como imagem

Status: pendente

## Pedido

O ModelSim exporta a janela de ondas como imagem (**File → Export → Image**), útil para relatórios de disciplina. Acrescentar a exportação em PNG do que está visível na janela de ondas.

A onda é pintada em dois elementos `canvas` (régua e sinais) por `src/renderer/src/features/waveform/draw.ts`; os nomes e valores dos sinais são HTML (`SignalList.tsx`), ao lado.

Fazer:

1. **Composição** em `src/renderer/src/features/waveform/exportImage.ts`: função que monta um `canvas` fora da tela com três colunas, na mesma largura e ordem vistas na janela: nomes dos sinais, valores no cursor ativo, e a área de ondas com a régua em cima. Usa as mesmas cores, fontes e alturas de linha da tela. Divisores, cabeçalhos de grupo e cursores aparecem como na tela. O painel Objects e as barras de ferramentas não entram.
2. A parte que calcula o que desenhar (lista de linhas com nome, valor e posição vertical) é uma função pura separada da que desenha, para poder ser testada.
3. **Opção de fundo**: escuro (como na tela) ou claro (fundo branco, traços escuros), este pensado para impressão.
4. **Saída.** Método novo no contrato (`src/shared/contract.ts`, `src/main/ipc/handlers.ts`, `src/main/ipc/dialogs.ts`): `savePngDialog(defaultName, dataBase64): Promise<string | null>`, com diálogo nativo de salvar, filtro `*.png`, que grava o arquivo e devolve o caminho. Nome sugerido: `<top>-wave.png`, na pasta do projeto.
5. **Interface.** Botão na barra da onda e item **File → Export Wave Image…** (em `src/shared/menu.ts` e nos valores de `MenuAction`). Ao acionar, um diálogo pequeno pergunta o fundo (escuro ou claro) e, ao confirmar, abre o diálogo de salvar. O caminho gravado aparece no Transcript.

## Premissas

- Exporta o trecho visível (zoom e deslocamento atuais), como o ModelSim; para outro trecho o usuário ajusta o zoom antes.
- PNG na resolução da tela multiplicada por 2, para ficar nítido em documentos.
- A imagem é montada no renderer e só os bytes vão para o main, que grava o arquivo: o renderer não tem acesso direto ao disco.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 01 · Fase 02 (modelo de menu em `src/shared/menu.ts`).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/waveform/` (`exportImage.ts` novo, `Waveform.tsx`, `draw.ts` só para reaproveitar funções de desenho), `src/shared/contract.ts`, `src/shared/menu.ts`, `src/main/ipc/` (`handlers.ts`, `dialogs.ts`), `src/renderer/src/app/App.tsx`, `src/renderer/src/app/styles.css`, `tests/renderer/`.
- Não mexer: `src/main/ghdl/`, `src/shared/waveform/`, sessão salva.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Há teste em `tests/renderer/` para a função pura de composição: dadas três linhas e um cursor, devolve três entradas com nome, valor no cursor e posição vertical crescente.
- [ ] 3. `savePngDialog` aparece em `Api`, em `METHODS` e em `createHandlers`; o handler grava o arquivo a partir do conteúdo em base64 e não aceita caminho vindo do renderer (o caminho vem só do diálogo nativo).
- [ ] 4. `src/shared/menu.ts` tem o item `Export Wave Image…` no menu File, e `Waveform.tsx` tem o botão correspondente.
- [ ] 5. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
