# Bloco 02 · Fase 05: Transcript em lote e sem pintar o que não aparece

Status: pendente

## Pedido

O Transcript guarda até 5000 linhas (`MAX_LINES` em `src/renderer/src/features/transcript/useTranscript.ts`). Cada linha recebida chama `setLines`, e o componente `Transcript.tsx` percorre todas as linhas de novo. Quando o GHDL ou o testbench escrevem muitas linhas seguidas (por exemplo um `report` dentro de um laço), isso gera uma renderização por linha.

Fazer:

1. **Lote.** Em `useTranscript.ts`, `log` passa a acumular as linhas em uma fila e a aplicá-las com um único `setLines` por quadro (`requestAnimationFrame`). A ordem das linhas é preservada. `clear` também esvazia a fila.
2. **Função pura.** Extrair a regra de acréscimo para uma função testável no mesmo arquivo ou em arquivo vizinho: `appendLines(prev, batch, max)` devolve as últimas `max` linhas de `prev` seguidas de `batch`.
3. **Pintura.** Em `src/renderer/src/app/styles.css`, a regra `.tl` ganha `content-visibility: auto` e `contain-intrinsic-size` com a altura de uma linha, para o navegador não calcular layout nem pintar as linhas fora da área visível.
4. **Rolagem.** O comportamento atual continua: se o usuário está no fim, o Transcript acompanha as linhas novas; se rolou para cima, fica onde está.

## Premissas

- `content-visibility` em vez de lista virtualizada: as linhas quebram texto e têm altura variável, o que complica uma lista virtual; a propriedade CSS resolve a pintura sem mudar a estrutura.
- Um quadro de atraso (cerca de 16 ms) na exibição de uma linha não é perceptível.
- O limite de 5000 linhas continua.

## Depende de

- nada

## Escopo

- Pode mexer: `src/renderer/src/features/transcript/` (`useTranscript.ts`, `Transcript.tsx`), a regra `.tl` em `src/renderer/src/app/styles.css`, `tests/renderer/`.
- Não mexer: `commands.ts`, `help.ts`, `src/main/`, `src/shared/`, o formato das linhas (`kind`, `text`), a classe `.tl` e o seletor `.bottom form input`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Existe teste de `appendLines` cobrindo: ordem preservada; resultado limitado a `max` linhas mais o lote; lote vazio devolve a lista sem mudança de conteúdo.
- [ ] 3. Em `useTranscript.ts`, a função `log` não chama `setLines` diretamente; a chamada acontece dentro de um retorno de `requestAnimationFrame`, uma vez por quadro.
- [ ] 4. A regra `.tl` em `styles.css` contém `content-visibility: auto`.
