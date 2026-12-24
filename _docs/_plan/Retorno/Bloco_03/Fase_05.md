# Retorno · Bloco 03 · Fase 05

Status: implementada

## O que foi feito

- `src/shared/waveform/search.ts` (novo): funções puras sobre `VcdSignal`.
  - `findEdge(sig, from, dir, kind)`: próxima mudança depois de `from` (ou anterior, `dir = -1`); `kind` em `'any' | 'rising' | 'falling'`. `rising`/`falling` só valem para 1 bit (devolvem `null` em vetores) e não contam o primeiro valor do sinal como transição. `any` mantém o comportamento que as setas já tinham (para em toda mudança, inclusive na primeira).
  - `findValue(sig, from, dir, valor)`: próximo instante em que o sinal passa a valer `valor`; compara sem diferenciar maiúsculas; sinal `real` é comparado como escrito.
  - `valueBits(texto, largura)`: converte o valor digitado nos formatos do `force` (`0101`, `1x0z`, `16#A`, `10#9`, `-3`, `x"A"`, `h#A`) para a cadeia de bits preenchida à largura; `null` quando não é valor ou não cabe.
  - tipo `EdgeKind` e lista `EDGE_KINDS`.
- `src/renderer/src/features/waveform/SearchBar.tsx` (novo): barra com os modos **Signal** (campo de nome; filtra ao digitar, `Enter` vai à próxima ocorrência), **Value** (campo de valor, botões Previous / Next; `Enter` = próximo, `Shift+Enter` = anterior) e **Edge** (escolha `any`/`rising`/`falling`, botões Previous / Next). Mostra `Not found` quando não há resultado; `Esc` fecha. As teclas digitadas dentro da barra não chegam aos atalhos da janela de ondas.
- `src/renderer/src/features/waveform/Waveform.tsx`:
  - Ctrl+F abre a barra (com ela já aberta, devolve o foco ao campo); `Esc` com o foco na onda também fecha; botão **Find** na barra da onda abre e fecha;
  - `gotoTime(t)`: leva o cursor ativo a `t` (cria o primeiro cursor se não houver nenhum), desloca a janela mantendo o zoom se `t` estiver fora dela e devolve `false` quando o cursor está travado;
  - `selectRow(row)`: seleciona a linha e rola a lista só o necessário para mostrá-la;
  - as setas ←/→ usam `findEdge(..., 'any')` e passam por `gotoTime` (ganham o deslocamento da janela).
- `src/renderer/src/features/waveform/timeAxis.ts`: `revealTime(view, t, width)` (mesma vista se `t` já está visível; senão centraliza em `t` com o mesmo zoom). `edgeFrom` foi removida: `findEdge` a substitui e não sobrou quem a chamasse.
- `src/renderer/src/features/waveform/waveItems.ts` (arquivo a mais): `findRowByName(rows, query, from)`, busca circular pelo nome mostrado na lista (última parte do caminho), ignorando linhas de bit, divisores e grupos.
- `src/renderer/src/app/styles.css`: estilos `.wave-search`.
- `tests/shared/search.test.ts` (novo, 13 testes).
- `tests/renderer/waveform.test.ts`: saiu o teste de `edgeFrom`; entraram `revealTime` e `findRowByName`.
- `tests/ui/wave-search.ui.mjs` (novo): roteiro de interface da fase.

Decisões tomadas onde a fase não detalha:

- a busca por nome casa com o nome mostrado na lista (`clk`), não com o caminho inteiro (`/counter_tb/clk`), e dá a volta no fim da lista;
- sem cursor, Value e Edge procuram na simulação inteira e criam o `Cursor 1` no resultado;
- duas mensagens além de `Not found`: `Select a signal` (não há sinal ativo) e `Cursor locked` (o cursor ativo está travado e não se moveu);
- valor inválido ou que não cabe na largura do sinal conta como `Not found`;
- como no `force`, uma cadeia só de `0` e `1` é binária (`10` = dois); decimal se escreve `10#9`;
- o deslocamento da janela centraliza o tempo de destino.

## Documentação de código

- Documentados: `search.ts`, `SearchBar.tsx`, `Waveform.tsx` (o que foi tocado), `timeAxis.ts` (`revealTime`), `waveItems.ts` (`findRowByName`), `tests/ui/wave-search.ui.mjs` (cabeçalho) · exceções: nenhuma.

## Estruturas de dados

- Estrutura: `EdgeKind` (`search.ts`) · Valores controlados: `any`, `rising`, `falling`, declarados em `EDGE_KINDS` (a lista do `<select>` vem dela).
- Estrutura: `SearchMode` (`SearchBar.tsx`) · Valores controlados: `signal`, `value`, `edge`, declarados em `MODES`.
- Nada novo é gravado em sessão: o estado da barra (modo, texto, mensagem) é só de tela e some ao fechar.

## Bateria de testes

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` saída 0 e `npm test` passa (incluindo `architecture.test.ts`) | passou | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 24 passed (24)`, `Tests 162 passed (162)`, `test exit=0` |
| 2 | `tests/shared/search.test.ts` cobre `findEdge`: `rising` ignora descidas; `dir = -1` devolve a anterior; `null` depois da última | passou | `npm test` → verde; casos `rising ignores the falling edges`, `dir = -1 gives the previous edge`, `gives null after the last change and before the first` |
| 3 | o mesmo arquivo cobre `findValue`: `16#A`, `1010` e `x"A"` no mesmo instante em vetor de 4 bits; valor que nunca ocorre devolve `null` | passou | `npm test` → verde; casos `finds the same instant for 16#A, 1010 and x"A" in a 4-bit vector`, `gives null for a value that never occurs or is not valid` |
| 4 | `Waveform.tsx` abre a barra com Ctrl+F e fecha com `Esc`; `SearchBar.tsx` existe com os três modos | passou | roteiro `wave-search` → `"opened":{"modes":["Signal","Value","Edge"],"focused":true},"closed":{"focusBack":true}` |
| 5 | roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura de tela | passou | `npm run test:ui` → `ui-test: 10 script(s), virtual screen (/usr/bin/xvfb-run)` … `ui-test: all 10 passed`, `ui exit=0` |

Saída do roteiro novo:

```
ok   wave-search  {"opened":{"modes":["Signal","Value","Edge"],"focused":true},"closed":{"focusBack":true},"byName":"count","nameMiss":{"status":"Not found","active":"count"},"edges":["Cursor 1: 0 ns","Cursor 1: 5 ns","Cursor 1: 15 ns","Cursor 1: 5 ns","Cursor 1: 10 ns"],"first":"Cursor 1: 125 ns","firstValue":"00001010","middle":"125 ns","second":"Cursor 1: 2.725 us","secondValue":"00001010","back":"Cursor 1: 125 ns","valueMiss":{"status":"Not found","kept":true}}
```

O que ele confere: Ctrl+F abre com o foco no campo e `Esc` fecha devolvendo o foco à onda; o botão Find reabre; nome inexistente dá `Not found` sem trocar a linha ativa; bordas `any` (0, 5 ns), `rising` (15 ns, volta a 5 ns) e `falling` (10 ns) em `clk`; com zoom de 64×, `16#A` em `count` leva o cursor a 125 ns e a janela é centralizada ali (`middle` = tempo de um cursor criado no centro da janela); `1010` acha a ocorrência seguinte (2.725 us) e `x"A"` volta à primeira; `1` em `rst` dá `Not found` e o cursor fica onde estava.

Captura de tela: `out/ui-shots/wave-search.png` (gerada por esse roteiro; mostra a barra em modo Value com `Not found`, a janela com zoom centrada no cursor em 125 ns e `count` = `00001010`). `out/` é ignorado pelo git; a imagem é refeita a cada `npm run test:ui -- wave-search`.

Fumaça: a aplicação sobe e simula nos 10 roteiros; os 9 anteriores continuam passando (`wave-cursors` exercita ←/→ pelo caminho novo: `"end":[{"name":"Start","time":"635 ns",…`).

## Pendências / dúvidas

- A leitura dos formatos numéricos (`parseNumber`) ficou repetida em `src/shared/waveform/search.ts` e em `src/main/ghdl/forceWrapper.ts`: `src/main/` está em "Não mexer" e `shared` não pode importar de `main`. Uma fase futura pode fazer o `forceWrapper` usar a versão de `shared`.
- O manual de uso (`_docs/`) não cita a barra de busca, o Ctrl+F nem o deslocamento da janela nas setas: fica para a `documentador-manual` no fim do bloco.
- `F` sozinho continua sendo "Zoom full" e Ctrl+F abre a busca; não há conflito, mas os dois atalhos ficam na mesma tecla.
- Ctrl+F só age com o foco dentro da janela de ondas, como a fase pede; não entrou no menu da aplicação.
- Não testado na interface: sinal `real` em `findValue` (o exemplo não tem; coberto só pelo teste unitário) e as mensagens `Select a signal` e `Cursor locked` (sem roteiro).
