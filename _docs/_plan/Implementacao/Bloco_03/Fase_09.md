# Bloco 03 · Fase 09: Pintura rápida de ondas grandes

Status: pendente

## Pedido

A janela de ondas é pintada por `drawWaves` em `src/renderer/src/features/waveform/draw.ts`. Para cada linha visível, o laço percorre **todas as mudanças de valor** do sinal dentro do trecho de tempo visível (`sig.changes`, lista de `{ t, v }` em ordem de tempo, de `src/shared/waveform/vcd.ts`). Trechos mais estreitos que um ponto da tela já são desenhados como um bloco cheio, mas o laço ainda visita cada mudança para chegar ao fim do bloco. Com um arquivo de ondas de 78 MB e a vista afastada, cada pintura leva cerca de 30 ms (medido no Bloco 02 · Fase 01), e arrastar o cursor ou dar zoom fica aos trancos.

Fazer a pintura depender da largura da tela, não do número de mudanças.

Fazer:

1. **Função pura** em `src/shared/waveform/spans.ts`: `visibleSpans(changes, t0, t1, scale, end)` devolve a lista de trechos a desenhar na faixa de tempo `[t0, t1]`, com `scale` em unidades de tempo por ponto da tela. Cada trecho é `{ x0, x1, v }` (valor estável) ou `{ x0, x1, dense: true }` (várias mudanças dentro de menos de 2 pontos de tela). A função avança por **busca binária** até o primeiro índice cujo tempo passa do fim do bloco denso (a função `changeIndexAt` de `vcd.ts` já faz busca binária por tempo), em vez de visitar mudança por mudança. O número de trechos devolvidos é limitado pela largura: no máximo 2 por ponto de tela.
2. **`draw.ts`** passa a pintar a partir de `visibleSpans`, para sinais de 1 bit e para vetores, com o mesmo resultado visual de hoje: níveis alto e baixo, bordas, cores de `X` / `Z` / `U`, forma hexagonal e rótulo dos vetores, bloco semitransparente nos trechos densos.
3. **Bits de vetor expandido.** `bitSignal` em `src/renderer/src/features/waveform/waveItems.ts` monta, na primeira vez, a lista de mudanças de cada bit percorrendo o vetor inteiro; o resultado já fica guardado. Manter assim, e garantir que a montagem só acontece para bits de vetores realmente expandidos e visíveis.
4. **Medição.** Com `VHDLSIM_PERF=1`, a linha `perf: drag … draw avg … ms · max … ms` continua saindo e passa a refletir a pintura nova.

## Premissas

- A pintura por trechos limitada pela largura é a técnica usada por visualizadores de onda; não muda o que o usuário vê, só o custo.
- A busca binária aproveita que `changes` está em ordem de tempo.
- Não se cria cache de imagens nem pintura em worker nesta fase: primeiro o ganho simples.

## Depende de

- Bloco 03 · Fase 01 (tabela de posições das linhas, usada por `draw.ts`).

## Escopo

- Pode mexer: `src/shared/waveform/` (`spans.ts` novo; `vcd.ts` só para exportar o que já existe), `src/renderer/src/features/waveform/` (`draw.ts`, `waveItems.ts`), `tests/shared/`, `tests/ui/`.
- Não mexer: formato de `VcdData`, `src/main/`, sessão salva, aparência (cores, fontes).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa (incluindo `tests/architecture.test.ts`).
- [ ] 2. `tests/shared/spans.test.ts` cobre: um sinal com 3 mudanças espaçadas devolve 3 trechos estáveis com os valores certos; mudanças mais próximas que 2 pontos de tela viram um trecho `dense`; o último trecho termina em `end`.
- [ ] 3. O mesmo arquivo cobre o limite: para um sinal com 1.000.000 de mudanças igualmente espaçadas e uma faixa de 1.000 pontos de tela que cobre tudo, `visibleSpans` devolve no máximo 2.000 trechos e o teste termina em menos de 200 ms.
- [ ] 4. `draw.ts` não tem mais um laço que avança índice por índice dentro de um bloco denso; a pintura de cada linha usa `visibleSpans`.
- [ ] 5. `npm run test:ui` passa, incluindo um roteiro novo `wave-dense` que simula `examples/counter` com `run 2 ms`, afasta a vista ao máximo (`F`) e confere que a janela de ondas tem linhas e que a captura foi gravada; o relatório de retorno traz essa captura e os números `draw avg` / `max` antes e depois, medidos com `VHDLSIM_PERF=1`.
