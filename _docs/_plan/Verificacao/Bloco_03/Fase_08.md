# Verificação · Bloco 03 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 28 · FALHA 1 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Verificado em 2026-12-24, em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), Node do nvm, GHDL presente (testes de integração não foram pulados). `npm run typecheck`, `npm test` e `npm run test:ui` foram rodados nesta verificação; as capturas de `out/ui-shots/` foram regravadas por ela (08:14 a 08:15). Nenhum processo do Electron ou do `xvfb` ficou aberto; `examples/` sem alteração.

Os cinco critérios de aceite foram confirmados. A única FALHA é uma afirmação imprecisa do relatório (item 26), fora dos critérios de aceite e sem efeito no comportamento; por isso o veredito não é REPROVADO. Ficaram sem prova por execução: a gravação do arquivo pelo diálogo nativo, o fundo escuro e divisores/grupos dentro da imagem.

## Critérios de aceite

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `typecheck exit=0` |
| 1b | `npm test` passa | OK | `Test Files 26 passed (26)`, `Tests 190 passed (190)`, `test exit=0`; `✓ tests/renderer/exportImage.test.ts (5 tests)` |
| 2 | Teste da função pura: três linhas e um cursor → três entradas com nome, valor no cursor e posição vertical crescente | OK | `tests/renderer/exportImage.test.ts:25-35` (`toHaveLength(3)`; nomes `clk, count, late`; valores `0, A, Z` em t=12; `top` = `0, ROW_H, 2·ROW_H` e `toBeLessThan`); função em `exportImage.ts:40-49`, sem DOM |
| 3a | `savePngDialog` em `Api`, em `METHODS` e em `createHandlers` | OK | `src/shared/contract.ts:99`, `:145`; `src/main/ipc/handlers.ts:67` |
| 3b | O handler grava a partir do base64 | OK (leitura) | `handlers.ts:71` (`writeFile(path, Buffer.from(dataBase64, 'base64'))`); não executado, ver item 20 |
| 3c | O handler não aceita caminho vindo do renderer | OK | `handlers.ts:69-71`: `path` vem só de `dialogs.choosePngFileToSave`; `defaultName` vai apenas para `defaultPath` de `showSaveDialog` (`dialogs.ts:57-60`); cancelado devolve `null` (`handlers.ts:70`) |
| 4a | `menu.ts` tem `Export Wave Image…` no menu File | OK | `src/shared/menu.ts:46`; roteiro `titlebar` → `"fileItems":10` (eram 9 na Fase 07) |
| 4b | `Waveform.tsx` tem o botão correspondente | OK | `Waveform.tsx:476` (`className="export"`, `disabled={!data}`); roteiro: `"buttonText":"Image"` |
| 5a | Roteiro novo em `tests/ui/` exercita o comportamento principal | OK | `tests/ui/wave-export.ui.mjs` (não rastreado no git): menu → diálogo → Cancel; botão → Light → Export…; PNG lido em `toDataURL` e conferido por pixels |
| 5b | `npm run test:ui` passa com todos os roteiros | OK | `ui-test: 13 script(s), virtual screen (/usr/bin/xvfb-run)` … `ok wave-export {"menuDisabled":false,…,"exportsAfterCancel":0,…,"exports":1,"isPng":true,"width":1934,"height":344,"expectedWidth":1934,…,"whiteShare":0.803…,"darkInNames":896,"darkInValues":629,"darkInRuler":306,"greenInWaves":10097,"greenInList":0,"errors":[]}` … `ui-test: all 13 passed`, `ui exit=0` |
| 5c | Relatório traz a captura gerada pelo roteiro | OK | `out/ui-shots/wave-export.png` regravada nesta execução (08:15:31, 117419 bytes); aberta: imagem exportada com moldura laranja, cabeçalho `Signal` / `Value @Cursor 1`, seis sinais (`clk`, `rst`, `en`, `count [7:0]` com caixa `+`, `tc`, `done`) e valores, régua `0 ns` a `3 us`, traços verdes sobre branco, cursor com etiqueta `Cursor 1: 1.9 us`. Bate com a descrição do relatório |

## Itens do pedido (além do checklist)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 12 | Composição com três colunas (nomes, valores, ondas sob a régua) na largura e ordem da tela; Objects e barras fora | OK | `exportImage.ts:211-384`; roteiro: `width` 1934 = `expectedWidth` (2 × (nomes + 1 + valores + 5 + ondas)), `height` 344 = 2 × (28 + 6 × 24); captura |
| 13 | Cálculo do que desenhar é função pura, separada da que desenha | OK | `imageRows` (`exportImage.ts:40`) × `composeWaveImage` (`:211`), que a consome em `:284` |
| 14 | Fundo claro: branco com traços escuros | OK | `exportImage.ts:128-182`; roteiro: 80 % de pixels brancos, verdes só na área de ondas; captura |
| 15 | Fundo escuro igual ao da tela | NÃO VERIFICÁVEL | o roteiro só exporta o claro; por leitura, `THEMES.dark` usa `COLORS` de `draw.ts` e `DARK_LIST` (`exportImage.ts:105-126`, `:185`), cujos valores batem com `styles.css:174`, `:187`, `:190`, `:282` |
| 16 | Divisores, cabeçalhos de grupo (e marca `F`, linha alta, rolagem) aparecem na imagem como na tela | NÃO VERIFICÁVEL | pintura só lida (`exportImage.ts:287-322`, `:360-369`); textos e posições cobertos por `exportImage.test.ts:45-65`, pixels não. O projeto de exemplo do roteiro não tem divisor nem grupo |
| 17 | Cursores aparecem como na tela | OK | pintados pelo mesmo `drawWaves` (`exportImage.ts:229-245`); captura mostra a linha e a etiqueta do cursor |
| 18 | Diálogo nativo de salvar com filtro `*.png`; nome sugerido `<top>-wave.png` na pasta do projeto | OK (leitura) | `dialogs.ts:57-60` (`fileFilter(['png'])`); `App.tsx:339-340` |
| 19 | Diálogo pequeno pergunta o fundo e, ao confirmar, segue para salvar | OK | `ExportImageDialog.tsx:16-50`; `App.tsx:327-345`, `:597`; roteiro: duas opções, padrão `dark`, `closedOnExport: true`, `exports: 1` |
| 20 | Arquivo gravado no disco e linha `Wave image saved: <caminho>` no Transcript | NÃO VERIFICÁVEL | dependem do diálogo nativo, que os roteiros não alcançam; não há teste do handler (`tests/main/handlers.test.ts` não cita `savePngDialog`). Só leitura: `handlers.ts:67-73`, `App.tsx:341` |
| 21 | PNG em 2 × a resolução da tela | OK | `Waveform.tsx:282`; roteiro: largura = 2 × a da tela |
| 22 | Exporta o trecho visível (zoom e deslocamento atuais) | OK | `Waveform.tsx:265-274` (`view`, `scrollTop`, `size`, larguras do momento) |
| 23 | "Não mexer": `src/main/ghdl/`, `src/shared/waveform/`, sessão salva | OK | `git diff --stat -- src/main/ghdl` vazio; em `src/shared/waveform/` só `radix.ts` (Fase 06) e `search.ts` (Fase 05); `session.ts` sem nada de exportação (busca por `export-wave-image`/`savePng`/`exportImage` não o cita) |
| 24 | Ação de menu ligada e desabilitada sem simulação | OK | `App.tsx:437`, `:456`; `contract.ts:29`; roteiro: `menuDisabled: false` com simulação |

## Afirmações do relatório

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 25 | `drawWaves` aceita `palette` e `pixelRatio` opcionais | OK | `draw.ts:85-88`, `:115-116`, `:190` |
| 26 | `rowName` e `rowValueText` são "usadas pela lista da tela e pela imagem (um texto só para os dois)" | FALHA | vale só para `rowValueText` (`SignalList.tsx:68`). `rowName` (`waveItems.ts:286`) é usado apenas por `exportImage.ts:46`; a lista monta o nome por conta própria (`SignalList.tsx:139`, `:164`, `:111`, `:135`). Resultado igual hoje, mas são duas fontes do mesmo texto |
| 27 | `ExportImageDialog.tsx` novo, com dois fundos, **Cancel** e **Export…** | OK | arquivo lido; `IMAGE_BACKGROUNDS` vem de `exportImage.ts:18`; arquivo vizinho em `src/renderer/src/app/`, listado no relatório |
| 28 | `styles.css` ganhou `.modal-choices` | OK | `styles.css:261-262` |
| 29 | `exportImage.test.ts` com 5 casos | OK | `✓ tests/renderer/exportImage.test.ts (5 tests)` |
| 30 | `tests/shared/menu.test.ts` alterado (uma linha), fora de "Pode mexer" | NÃO PEDIDO | `git diff -- tests/shared/menu.test.ts`: `'export-wave-image': true` no `Record<MenuAction, true>`; necessário para o typecheck; declarado no relatório |
| 31 | Documentação de código nos itens novos | OK | cabeçalho e JSDoc em `exportImage.ts:1-7`, `:14-75`, `:197-211`, `:386`; `ExportImageDialog.tsx:1`, `:6`; `contract.ts:93-98`; `dialogs.ts:56`; `handlers.ts:68`; `App.tsx:326`, `:334`; `Waveform.tsx:3`, `:259`; `waveItems.ts:285`, `:292-296`; cabeçalho de `wave-export.ui.mjs:1-9`. Sem TODO/FIXME nos arquivos novos |
| 32 | Nenhum processo ficou aberto | OK | `pgrep -af 'electron|xvfb'` depois do `test:ui` → vazio |
| 33 | Regras de camadas mantidas (`app` importa `features`, não o contrário) | OK | `✓ tests/architecture.test.ts (8 tests)` |

## Falhas e lacunas
- Nenhuma FALHA em critério de aceite.
- **Item 26 (afirmação do relatório):** `rowName` não é usado por `SignalList.tsx`; o nome da linha tem duas implementações (`waveItems.ts:286-290` e `SignalList.tsx:139`/`:164`). Mudar uma sem a outra deixa a imagem diferente da tela. Corrigir o relatório ou fazer a lista usar `rowName`.
- `SignalList.tsx` foi alterado para usar `rowValueText` e não aparece como arquivo próprio na lista do relatório (só citado de passagem em `waveItems.ts`). Está dentro de "Pode mexer".
- `tests/shared/menu.test.ts` fora do escopo (item 30): o planejador deve confirmar ou ajustar o escopo (mesma situação da Fase 07).
- Cores duplicadas (declarado): `DARK_LIST` em `exportImage.ts:105-126` repete valores de `styles.css`; sem fonte única.
- Sem teste unitário do handler `savePngDialog` (declarado).
- Manual de uso (`_docs/`) ainda não cita o item de menu nem o botão; fica para a `documentador-manual` no fim do bloco.

## Não verificado
- **Gravação do PNG e linha no Transcript** (item 20): diálogo nativo de salvar não é alcançável em tela virtual. Falta exportar à mão, escolher um caminho, abrir o arquivo e ver `Wave image saved: <caminho>`.
- **Fundo escuro** (item 15): só leitura do código.
- **Divisores, grupos, `F` de force, linha alta e lista rolada dentro da imagem** (item 16): só leitura e o teste de `imageRows`; nenhuma conferência de pixels.
- Tamanho da mensagem de IPC com janela muito grande (declarado como não medido).
