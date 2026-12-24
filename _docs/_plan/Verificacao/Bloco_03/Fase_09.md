# Verificação · Bloco 03 · Fase 09

Veredito: APROVADO COM RESSALVAS
Contagem: OK 22 · FALHA 1 · NÃO VERIFICÁVEL 4 · NÃO PEDIDO 0

Verificado em 2026-12-24, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente. `npm run typecheck`, `npm test`, `npm run test:ui` e três execuções de `VHDLSIM_PERF=1 node scripts/ui-test.mjs wave-dense` foram rodados nesta verificação; `out/ui-shots/wave-dense.png` foi regravada por ela (08:28:57). Nenhum processo do Electron ou do `xvfb` ficou aberto; `examples/` e `scripts/` sem alteração.

Os cinco critérios de aceite foram confirmados. A única FALHA é em um item do pedido fora do checklist (item 10: "bits visíveis"), declarada pelo próprio relatório nas pendências; por isso o veredito não é REPROVADO. Ficaram sem prova por execução: os números "antes", a medição do cenário pesado, a igualdade visual ponto a ponto e a pintura de bits de vetor expandido pelo getter novo.

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa, incluindo `tests/architecture.test.ts` | OK | `Test Files 27 passed (27)`, `Tests 196 passed (196)`, `test exit=0`; `✓ tests/architecture.test.ts (8 tests)` |
| 2a | `spans.test.ts`: 3 mudanças espaçadas → 3 trechos estáveis com os valores certos | OK | `tests/shared/spans.test.ts:8-15` (`0`, `1`, `x`); `✓ returns one stable span per change…` |
| 2b | Mudanças mais próximas que 2 pontos viram um trecho `dense` | OK | `spans.test.ts:25-34` (`{ x0: 100, x1: 102, v: '1', dense: true }`); `✓ collapses changes closer than 2 screen points…` |
| 2c | O último trecho termina em `end` | OK | `spans.test.ts:13` (`x1: 300` = `end`) e `:17-23` (`end` 300 antes do fim da faixa → `x1: 150` com escala 2) |
| 3 | 1.000.000 de mudanças, faixa de 1.000 pontos: no máximo 2.000 trechos, em menos de 200 ms | OK | `spans.test.ts:49-59` (`toBeLessThanOrEqual(2000)`, `ms < 200`, escala 1000 sobre 1.000.000 = 1.000 pontos); `✓ is bounded by the width… 70ms` |
| 4a | `draw.ts` sem laço que avança índice por índice dentro de um bloco denso | OK | `draw.ts:194-204`: o ramo `dense` só pinta e segue; o único `while` do arquivo é o do rótulo (`:275`); `changeIndexAt` não é mais importado. Em `HEAD` havia `while (j + 1 < ch.length && toX(ch[j + 1].t) - x0 < 3) j++` (linha 146) |
| 4b | A pintura de cada linha usa `visibleSpans` | OK | `draw.ts:6` (import), `:194` (`visibleSpans(ch, t0, t1, view.scale, endTime)`), `:195` (laço sobre `spans`), para 1 bit (`:205`) e vetor (`:241`) |
| 5a | `npm run test:ui` passa | OK | `ui-test: 14 script(s), virtual screen (/usr/bin/xvfb-run)` … `ui-test: all 14 passed`, `ui exit=0` |
| 5b | Roteiro novo `wave-dense`: `examples/counter`, `run 2 ms`, `F`, confere linhas e captura gravada | OK | `tests/ui/wave-dense.ui.mjs:20` (`run 2 ms`), `:27` (`F`), `:53-54` (linhas > 0, captura existe, é recente e não vazia); `ok wave-dense {"rows":6,"width":621,"colors":821,"cursor":"Cursor 1: 2.447 us","perf":null}` |
| 5c | Relatório traz a captura | OK | `out/ui-shots/wave-dense.png` regravada nesta execução (126122 bytes); aberta: seis sinais, `clk` e `count` em blocos verdes, régua `0 ns` a `3 us`, cursor `Cursor 1: 2.447 us` |
| 5d | Relatório traz `draw avg` / `max` antes e depois | OK (presença) | tabela "Medição" do relatório. "Depois" reproduzido: `draw avg 0.5 ms · max 1.7 ms`, `0.4 · 1.7`, `0.4 · 1.7` (3 execuções com `VHDLSIM_PERF=1`). "Antes": ver item 20 |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 6 | `visibleSpans(changes, t0, t1, scale, end)` é função pura em `src/shared/waveform/spans.ts` | OK | `spans.ts:49`; só importa o tipo `Change` (`:5`); sem DOM nem estado |
| 7 | Avança por busca binária, não mudança por mudança | OK | `spans.ts:28-38` (`lastWhere`), usada em `:56` (valor vigente em `t0`) e `:63` (fim do bloco denso); o laço `:57` anda um trecho por volta |
| 8 | No máximo 2 trechos por ponto de tela | OK | `spans.ts:61-66`: o bloco engole tudo a menos de 3 pontos do início, então dois trechos seguidos cobrem ao menos 3 pontos; teste do item 3 |
| 9 | Mesmo resultado visual: níveis, bordas, cores de `X`/`Z`/`U`, hexágono, rótulo, bloco semitransparente | OK (leitura) | `draw.ts:198-285`; regras iguais às de `HEAD` (margem de 2 pontos, denso abaixo de 2, alcance de 3). Igualdade ponto a ponto: ver item 21 |
| 10 | Montagem dos bits só para vetores expandidos **e visíveis** | FALHA (parcial) | "expandidos": OK (`waveItems.ts:255-257`). "visíveis": não vale com cursor ativo, porque `SignalList.tsx:65-68` chama `rowValueText` para todas as linhas, e esta lê `changes` (`waveItems.ts:312`). Declarado nas pendências do relatório |
| 11 | `bitSignal` mantém o resultado guardado | OK | `waveItems.ts:202`, `:210-212`, `:229` (cache por sinal e bit); getter troca-se pela lista em `:225` |
| 12 | Linha `perf: drag … draw avg … ms · max … ms` continua saindo com `VHDLSIM_PERF=1` | OK | `Waveform.tsx:349`; saída do item 5d |
| 13 | Sem cache de imagens nem pintura em worker | OK | busca por `Worker`/`OffscreenCanvas` em `draw.ts` e `spans.ts`: nada |
| 14 | "Não mexer": formato de `VcdData`, `src/main/`, sessão salva, aparência | OK | `git diff -- src/shared/waveform/vcd.ts` vazio; em `src/main/` só `dialogs.ts` e `handlers.ts` (Fase 08); `COLORS` e fontes de `draw.ts` sem mudança nesta fase |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 15 | `Span` denso também traz `v` (diferença declarada em relação ao pedido) | OK | `spans.ts:13-18`, `:64`; usado em `draw.ts:235` para a cor da borda |
| 16 | Busca binária local (`lastWhere`) em vez de `changeIndexAt` | OK | `spans.ts:28`; `changeIndexAt` recebe `VcdSignal`, a assinatura pedida recebe `changes` |
| 17 | `vcd.ts` não foi alterado; `Change` já era exportado | OK | diff vazio; `vcd.ts:3` |
| 18 | `spans.test.ts` com 6 testes | OK | `✓ tests/shared/spans.test.ts (6 tests)` |
| 19 | Documentação de código nos itens novos | OK | `spans.ts:1-4`, `:7-12`, `:20-27`, `:40-48`; `draw.ts:193`; `waveItems.ts:204-208`; `wave-dense.ui.mjs:1-7`. Sem TODO/FIXME |
| 20 | Números "antes" (0.4 · 2.1 no cenário do checklist; 3.0 · 6.4 no pesado) | NÃO VERIFICÁVEL | exigiria reconstruir o código anterior; a verificação é só leitura |
| 21 | Cenário pesado "depois" (avg 0.9 ms · max 2.2 a 2.4 ms) | NÃO VERIFICÁVEL | a cópia e o script foram apagados. Só a captura `out/ui-shots/wave-dense-heavy.png` (08:25:04) existe: mostra `run 3 ms`, VCD de 15389724 bytes e `draw avg 1.2 ms · max 3.2 ms`, que bate com a "quarta execução" do relatório |
| 22 | Captura do cenário pesado igual à do "antes" | NÃO VERIFICÁVEL | a captura do "antes" não existe no disco; o relatório admite que a comparação foi a olho |
| 23 | Bits de vetor expandido pintam certo com o getter | NÃO VERIFICÁVEL | nenhum teste lê `changes` de um bit (`tests/renderer/waveform.test.ts:32`, `:119` só conferem chaves) e nenhum roteiro expande um vetor depois desta fase; só leitura de `waveItems.ts:218-227` |
| 24 | Os outros 13 roteiros passaram sem mudança | OK | saída do item 5a |
| 25 | Nenhum processo ficou aberto | OK | `pgrep -af 'electron|Xvfb|xvfb'` depois das execuções → vazio |
| 26 | Regras de camadas mantidas (`shared` puro) | OK | `✓ tests/architecture.test.ts (8 tests)` |

## Falhas e lacunas
- Nenhuma FALHA em critério de aceite.
- **Item 10 (pedido, fora do checklist):** com um cursor ativo, os bits de um vetor expandido são montados mesmo rolados para fora da tela, por causa da coluna de valores (`SignalList.tsx:65-68` → `waveItems.ts:312`). `SignalList.tsx` está fora do escopo da fase; o planejador decide se aceita ou abre fase para limitar a coluna de valores às linhas visíveis.
- **O cenário do critério 5 não é onda grande** (declarado): o testbench de `examples/counter` termina em 2965 ns, então `run 2 ms` gera um VCD de 21642 bytes e os números antes/depois são iguais (0.4 ms). O roteiro `wave-dense` passa, mas não protege contra regressão de desempenho. O ganho da fase (3.0 → 0.9 ms) só aparece na medição manual, que não foi reproduzida.
- `wave-dense` não confere a linha `perf:` (com `npm run test:ui` ela vem `null`); o número só sai com `VHDLSIM_PERF=1` à mão.
- `bitSignal` com getter sem teste próprio (declarado; `tests/renderer/` fora do escopo). Atenção para quem mantiver: espalhar o objeto (`{ ...bit }`) dispara o getter; hoje só `waveItems.ts:215` espalha um sinal, e é o vetor original.

## Não verificado
- **Números "antes"** (item 20) e **medição do cenário pesado** (item 21): faltaria um exemplo versionado que não se encerra, medido com o build anterior e com o atual.
- **Igualdade visual** (itens 9 e 22): só leitura das regras e a captura do "depois"; nenhuma comparação de pixels.
- **Bits de vetor expandido** (item 23): falta expandir `count` em um roteiro ou testar `bitSignal(...).changes` em `tests/renderer/`.
