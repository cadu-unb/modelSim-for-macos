# Verificação · Bloco 03 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 39 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 3

Verificado em 2026-12-17, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (testes de integração não foram pulados). `npm run typecheck`, `npm test` e `npm run test:ui` foram rodados nesta verificação; as capturas de `out/ui-shots/` foram regravadas por ela (21:56 a 21:57).

As ressalvas são leves: os cinco critérios de aceite foram confirmados por execução. O que ficou sem prova por execução são três comportamentos do pedido ou do relatório que o exemplo e os roteiros não alcançam (rolagem da lista até a linha achada, cursor travado, deslocamento da janela pelas setas), conferidos só por leitura.

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 24 passed (24)`, `Tests 162 passed (162)`, `test exit=0` |
| 1c | `tests/architecture.test.ts` passa com `src/shared/waveform/search.ts` | OK | `✓ tests/architecture.test.ts (8 tests)`; regra em `tests/architecture.test.ts:43-45`; único import de `search.ts` é `./vcd` (`search.ts:6`) |
| 2a | `tests/shared/search.test.ts` existe; `findEdge` com `rising` ignora bordas de descida | OK | `tests/shared/search.test.ts:24-29` (`findEdge(clk, 5, 1, 'rising')` → 15, pulando a descida em 10); `✓ tests/shared/search.test.ts (13 tests)` |
| 2b | `findEdge` com `dir = -1` devolve a borda anterior | OK | `tests/shared/search.test.ts:30-34` |
| 2c | `findEdge` devolve `null` depois da última mudança | OK | `tests/shared/search.test.ts:35-37` (`findEdge(clk, 20, 1, 'any')` → `null`) |
| 3a | `findValue` em vetor de 4 bits: `16#A`, `1010` e `x"A"` no mesmo instante | OK | `tests/shared/search.test.ts:66-70` (os três → 20) |
| 3b | Valor que nunca ocorre devolve `null` | OK | `tests/shared/search.test.ts:86-90` (`16#F` → `null`) |
| 4a | `Waveform.tsx` abre a barra com Ctrl+F | OK | `Waveform.tsx:373-377,328-332`; roteiro `wave-search`: `"opened":{"modes":["Signal","Value","Edge"],"focused":true}` |
| 4b | `Esc` fecha a barra | OK | `SearchBar.tsx:68` (foco na barra), `Waveform.tsx:383` (foco na onda); roteiro: `"closed":{"focusBack":true}` |
| 4c | `SearchBar.tsx` existe com os três modos | OK | `SearchBar.tsx:15-21,90,106,122`; roteiro: `modes: Signal, Value, Edge` |
| 5a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-search.ui.mjs` (Ctrl+F, Esc, botão Find, nome, bordas any/rising/falling, valor em três formatos, janela deslocada, `Not found`) |
| 5b | `npm run test:ui` passa com todos os roteiros | OK | `ui-test: 10 script(s)` … `ok wave-search {...}` … `ui-test: all 10 passed`, `ui exit=0` |
| 5c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-search.png` regravada nesta execução (21:57:20); aberta: barra em modo Value com `1` e `Not found`, `Cursor 1: 125 ns`, régua de 110 a 140 ns com o cursor no meio, `count` = `00001010` |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 6 | `findEdge(sig, from, dir, tipo)` com `any`, `rising`, `falling`; `rising`/`falling` só para 1 bit | OK | `search.ts:9,35-41`; teste `search.test.ts:42-45` (vetor → `null`) |
| 7 | `findValue` aceita binário, com base e `x"A"`, comparado depois de preenchido à largura | OK | `search.ts:44-58,66-79,87-91`; testes `search.test.ts:49-56,77-81` |
| 8 | As duas devolvem o tempo ou `null` | OK | `search.ts:17-24` (`scan`); testes dos itens 2 e 3 |
| 9 | Botão na barra da onda abre a barra de busca | OK | `Waveform.tsx:419-421`; o roteiro reabre pela `.find` (`wave-search.ui.mjs:74-75`) |
| 10a | Modo Signal: digitar o nome seleciona a linha correspondente | OK | `SearchBar.tsx:47-53,97-100`; roteiro: `"byName":"count"` |
| 10b | Modo Signal: `Enter` vai para a próxima ocorrência | OK | `SearchBar.tsx:101-103`; `waveItems.ts:271-280`; teste `tests/renderer/waveform.test.ts:211-213` (continua depois da linha e dá a volta). A tecla em si não está em roteiro |
| 10c | Modo Signal: a lista rola até a linha achada | NÃO VERIFICÁVEL | o exemplo tem 6 linhas e a lista não rola; sem teste nem roteiro. Por leitura: `Waveform.tsx:353-360` ajusta `scrollTop` de `.wave-scroll` |
| 11 | Modo Value: campo e botões anterior / próximo, sobre o sinal ativo, movendo o cursor ativo | OK | `SearchBar.tsx:56-62,106-121,139-148`; roteiro: `first: 125 ns`, `second: 2.725 us`, `back: 125 ns`, valor `00001010` nos dois |
| 12 | Modo Edge: `any`, `rising`, `falling` e botões anterior / próximo | OK | `SearchBar.tsx:122-138`; roteiro: `edges` = 0 ns, 5 ns (any), 15 ns, 5 ns (rising, próximo e anterior), 10 ns (falling) |
| 13 | Sem resultado: `Not found` e o cursor não se move | OK | `SearchBar.tsx:50,61`; roteiro: `"valueMiss":{"status":"Not found","kept":true}`, `"nameMiss":{"status":"Not found","active":"count"}` |
| 14 | `Esc` fecha a barra | OK | item 4b |
| 15 | Cursor levado para fora da área visível: a janela se desloca mantendo o zoom | OK | `timeAxis.ts:73-76`, `Waveform.tsx:343-350`; teste `waveform.test.ts:235-242`; roteiro com zoom de 64×: `first: 125 ns`, `middle: 125 ns` (centro da janela) |
| 16 | Setas ←/→ usam `findEdge` com `any` | OK | `Waveform.tsx:391-394`; `edgeFrom` não existe mais em `src/` nem em `tests/` (grep vazio); roteiro `wave-cursors` (aperta `→`) continua passando |
| 17 | Escopo: `vcd.ts`, `radix.ts`, `src/main/` e sessão salva intocados por esta fase | OK | `git status --short src/shared src/main examples` → só `?? src/shared/waveform/search.ts`; `git diff session.ts` sem menção a busca; estado da barra só em `useState` (`SearchBar.tsx:39-44`, `Waveform.tsx:105`) |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 18 | Arquivos citados existem e batem com o `git status` | OK | `??`: `search.ts`, `SearchBar.tsx`, `tests/shared/search.test.ts`, `tests/ui/wave-search.ui.mjs`; ` M`: `Waveform.tsx`, `timeAxis.ts`, `waveItems.ts`, `styles.css`, `tests/renderer/waveform.test.ts` |
| 19 | `valueBits` exportada, com os formatos `-3`, `h#A`, `1x0z` além dos pedidos | NÃO PEDIDO | declarado; `search.ts:66-79`; testes `search.test.ts:48-63`. É a mesma lógica de `src/main/ghdl/forceWrapper.ts:123-134` |
| 20 | `edgeFrom` removida de `timeAxis.ts`; saiu o teste dela | OK | `git diff timeAxis.ts` (função removida, `revealTime` no lugar); grep de `edgeFrom` em `src` e `tests` vazio |
| 21 | `findRowByName` em `waveItems.ts` (arquivo a mais, declarado): nome mostrado, circular, pula bits, divisores e grupos | OK | `waveItems.ts:265-280`; teste `waveform.test.ts:207-217` (`'tb'` → -1, `''` → -1) |
| 22a | `gotoTime` cria o primeiro cursor quando não há nenhum | OK | `Waveform.tsx:347-348`; roteiro: sem cursor, o primeiro Next dá `Cursor 1: 0 ns` |
| 22b | `gotoTime` devolve `false` com o cursor ativo travado; a barra mostra `Cursor locked` | NÃO VERIFICÁVEL | sem roteiro (o relatório declara). Por leitura: `Waveform.tsx:346`, `SearchBar.tsx:61` |
| 23 | Mensagens `Select a signal` e `Cursor locked` | NÃO PEDIDO | declarado; `SearchBar.tsx:57,61`; nenhuma das duas foi exercitada |
| 24 | `Shift+Enter` = anterior no modo Value | NÃO PEDIDO | declarado; `SearchBar.tsx:117-119` |
| 25 | Teclas digitadas na barra não chegam aos atalhos da janela de ondas | OK | `SearchBar.tsx:67-73` (`stopPropagation` em toda tecla; Ctrl+F só `preventDefault`) |
| 26 | Estilos `.wave-search` | OK | `styles.css:167-171` |
| 27 | Números da bateria (24 arquivos, 162 testes, 13 testes de busca, 10 roteiros) | OK | iguais aos obtidos nesta verificação |
| 28 | Saída do roteiro `wave-search` no relatório | OK | idêntica, campo a campo, à obtida nesta verificação |
| 29 | Descrição da captura (modo Value, `Not found`, cursor em 125 ns, `count` = `00001010`) | OK | igual à captura regravada |
| 30 | Documentação de código do que é público e novo | OK | cabeçalho e JSDoc em `search.ts:1-5,8,13-16,29-34,43,60-65,81-86`, `SearchBar.tsx:1-6,14,25-34,43,46,55`, `Waveform.tsx:1-2,53,327,333,339-342,352`, `timeAxis.ts:69-72`, `waveItems.ts:265-270`, `wave-search.ui.mjs:1-8`; grep de `TODO\|FIXME` nos dois arquivos novos vazio |
| 31 | Sinal `real` comparado como escrito | OK | `search.ts:88`; teste `search.test.ts:91-94` |
| 32 | Setas ←/→ ganham o deslocamento da janela | NÃO VERIFICÁVEL | o roteiro `wave-cursors` aperta `→` sem zoom, com o destino já visível. Por leitura: as setas passam por `gotoTime` (`Waveform.tsx:394`), o mesmo caminho provado no item 15 |
| 33 | Ctrl+F com a barra já aberta devolve o foco ao campo | OK | `Waveform.tsx:330` (por leitura; não está em roteiro) |

## Falhas e lacunas

- Nenhuma falha.
- "Filtra pelo nome" (pedido, item 2, modo Signal): a lista de sinais não é filtrada; digitar seleciona a primeira linha cujo nome contém o texto e `Enter` passa à seguinte (`SearchBar.tsx:47-53`). O relatório descreve como "filtra ao digitar". Lido aqui como busca incremental, que atende "seleciona a linha correspondente"; se a intenção era esconder as linhas que não casam, isso não foi feito.
- Diferença para o `force` nos formatos aceitos: o `force` tira aspas em volta do valor antes de ler (`forceWrapper.ts:106`), a busca não (`search.ts:67`). `"1010"` ou `'1'` digitados com aspas dão `Not found`. Os formatos que o pedido lista (`0101`, `16#A`, `10#9`, `x"A"`) funcionam.
- Pendências declaradas pelo relatório e confirmadas: `parseNumber` duplicada em `search.ts:44-58` e `forceWrapper.ts:138-152` (a de `search.ts` ainda recusa base menor que 2 ou maior que 16, a outra não); manual de uso sem a barra de busca.
- Lacuna de cobertura automática (não de comportamento): nenhum roteiro aperta `Enter` no modo Signal, `Shift+Enter` no modo Value, `Esc` com o foco na onda, nem usa a busca com cursor travado ou sem sinal ativo.
- As mudanças das Fases 01 a 05 estão juntas no mesmo diff não commitado; a separação entre elas foi feita pelos relatórios de retorno, não pelo git. `README.md` aparece modificado (2 linhas) e não é citado por este relatório; as linhas não tratam de busca.

## Não verificado

- Rolagem da lista até a linha achada pelo nome (item 10c): o exemplo não tem linhas suficientes para rolar; só por leitura.
- Busca com o cursor ativo travado e mensagem `Cursor locked` (item 22b), e mensagem `Select a signal` (item 23): sem roteiro; só por leitura.
- Deslocamento da janela pelas setas ←/→ (item 32): só por leitura; o mesmo `gotoTime` foi provado pela busca por valor.
