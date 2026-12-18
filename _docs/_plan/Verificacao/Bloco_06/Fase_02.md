# Verificação · Bloco 06 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 22 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Verificação feita em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto, com `npm` do nvm (`~/.nvm/versions/node/v26.15.0/bin/npm`) e `xvfb-run` em `/usr/bin/xvfb-run`. Os seis critérios de aceite foram confirmados; as ressalvas são leves (dois pontos que só dariam para conferir na tela real e decisões além do texto do pedido).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `TYPECHECK_EXIT=0` |
| 2 | Critério 1: `npm test` passa com o mesmo número de arquivos de teste | OK | `Test Files 21 passed (21)`, `Tests 117 passed (117)`, `TEST_EXIT=0`; `find tests -name '*.test.ts' \| wc -l` → `21`; a verificação da Fase 01 registrou os mesmos 21; `vitest.config.mts` sem mudança (`include: ['tests/**/*.test.ts']`) |
| 3 | Critério 2: `npm run test:ui` sai 0 com `ok` nos cinco roteiros | OK | `ok compile-shortcut # Compile finished: 2 file(s), Errors: 0, Warnings: 0` · `ok cursor-drag {"before":"C1: —","middle":"C1: 1.268 us","after":"C1: 2.536 us"}` · `ok run-wave {"signals":6}` · `ok titlebar {"buttons":3,"titles":["File","Compile","Simulate","View","Help"],"fileItems":7}` · `ok transcript-bottom {"distance":0,"longLines":80,"scrollable":true}` · `ui-test: all 5 passed` · `UI_EXIT=0` |
| 4 | Critério 3: o Electron roda sob `xvfb-run` (código e `ps`) | OK | `scripts/ui-test.mjs:68-75` (comando vira `xvfb-run -a -s … electron`); `ps` a cada 2 s durante a execução: `/bin/sh /usr/bin/xvfb-run -a -s -screen 0 1600x1000x24 …/node_modules/.bin/electron . --no-sandbox --ozone-platform=x11` e `Xvfb :99 -screen 0 1600x1000x24 …`; o executor imprime `virtual screen (/usr/bin/xvfb-run)` |
| 5 | Critério 3: `git status --short examples` vazio depois | OK | saída vazia, depois da execução completa e depois dos testes de falha |
| 6 | Critério 4: um PNG por roteiro em `out/ui-shots/` | OK | cinco arquivos (`compile-shortcut`, `cursor-drag`, `run-wave`, `titlebar`, `transcript-bottom`), todos mais novos que o início da execução; `file` → `PNG image data, 1440 x 900`; `cursor-drag.png` e `transcript-bottom.png` abertos e coerentes com os valores (cursor em 2.536 us; Transcript no fim com as linhas longas) |
| 7 | Critério 5: `expect` alterado para falhar → código ≠ 0 e `FAIL` com o valor | OK | em cópia fora do repositório (`r.buttons === 3` → `=== 4`): `FAIL titlebar {"buttons":3,"titles":[…],"fileItems":7}` · `ui-test: 1 of 1 failed` · `EXIT=1`. O repositório não foi alterado (regra de só leitura); `git status --short tests/ui` continua só `?? tests/ui/` |
| 8 | Critério 6: `git diff package.json` só com a linha `test:ui`; `package-lock.json` não muda | OK | diff de uma linha: `+    "test:ui": "electron-vite build && node scripts/ui-test.mjs",`; `git status --short` não lista `package-lock.json` |
| 9 | Pedido 1: executor procura `tests/ui/*.ui.mjs` e usa `{ name, cmds?, wait?, js, expect }` | OK | `scripts/ui-test.mjs:43-45` (filtro `.ui.mjs`, `import` do export padrão); formato no cabeçalho `:8-13` |
| 10 | Pedido 1: cópia de `examples/counter` em pasta temporária nova, apagada no fim | OK | `scripts/ui-test.mjs:105-107` e `:123` (`finally`); depois das execuções `ls /tmp \| grep vhdlsim-ui` → vazio; a captura mostra o projeto `vhdlsim-ui-Sl84w5` |
| 11 | Pedido 1: Electron iniciado com as cinco variáveis `VHDLSIM_SMOKE…` e `. --no-sandbox` | OK | `scripts/ui-test.mjs:60-66` |
| 12 | Pedido 1: limite de 90 s | OK | roteiro de teste com `js` que nunca resolve (cópia fora do repositório): `FAIL hang (timeout after 90 s)` · `EXIT=1` · 90 s medidos; nenhum `Xvfb`/`electron` sobrando depois (`scripts/ui-test.mjs:84-91` mata o grupo) |
| 13 | Pedido 1: sem `xvfb-run` e sem `VHDLSIM_UI_VISIBLE`, erro com as duas saídas | OK | PATH reduzido à pasta do node → `ui-test: xvfb-run not found … (sudo apt install xvfb) or … VHDLSIM_UI_VISIBLE=1.` · `EXIT=2` (`scripts/ui-test.mjs:131-136`) |
| 14 | Pedido 1: aceita nomes de roteiro como argumentos | OK | `node scripts/ui-test.mjs titlebar` → `ui-test: 1 script(s)…`; nome inexistente → `Unknown script(s): nope. Available: …` · `EXIT=2` |
| 15 | Pedido 3: valor de `smoke js =>` passa por `JSON.stringify` quando não é texto | OK | `src/main/app/smoke.ts:18` (`printable`) e `:44`; objetos saem como JSON nas linhas do item 3, texto sai cru em `compile-shortcut` |
| 16 | Pedido 3: `VHDLSIM_SMOKE_CMDS` vazio não digita nada nem dispara Run -All; ausente continua disparando | OK | `src/main/app/smoke.ts:28-32` (`cmds === undefined` → `sendMenu('run-all')`); `run-wave` (sem `cmds`) carrega 6 sinais; `compile-shortcut` (`cmds: []`) não devolveu `already compiled before the shortcut`; `transcript-bottom.png` mostra `Now: 0 ns` e arquivos com estado `?` (nada rodou sozinho) |
| 17 | Pedido 4: auxiliares em `tests/ui/helpers.mjs` (esperar seletor, clicar, arrastar com `mousedown`/`mousemove`/`mouseup`, tecla com modificadores, linhas do Transcript) | OK | `waitFor` `:45`, `click` `:50`, `drag` `:64-84`, `key` `:90-105`, `transcriptLines` `:108`; todos usados pelos roteiros que passaram |
| 18 | Pedido 5: os cinco roteiros conferem o que foi pedido | OK | `titlebar.ui.mjs:19` (3 botões, 5 títulos, `File`, itens > 0); `run-wave.ui.mjs:10`; `cursor-drag.ui.mjs:20` (leitura muda duas vezes); `transcript-bottom.ui.mjs:7-8,22` (40 comandos de 600 caracteres, distância 0, 80 linhas longas, rolável); `compile-shortcut.ui.mjs:11-13,15` (Ctrl+B, com guarda contra compilação anterior ao atalho) |
| 19 | Retorno: valor que começa com `ERR ` é sempre `FAIL` | OK | roteiro de teste que lança `Error('Compile finished')` com `expect` que aceitaria o texto: `FAIL errs ERR Error: Compile finished` · `EXIT=1` (`scripts/ui-test.mjs:114`) |
| 20 | Escopo: só `scripts/ui-test.mjs`, `tests/ui/`, `package.json` e `smoke.ts`; "Não mexer" intacto | OK | `git status --short`: em relação à Fase 01, entram só `M package.json`, `M src/main/app/smoke.ts`, `?? scripts/ui-test.mjs`, `?? tests/ui/`; `package-lock.json` e `vitest.config.mts` sem mudança; `git diff smoke.ts` não toca o renderer |
| 21 | Documentação de código do que foi tocado | OK | cabeçalho de módulo em `scripts/ui-test.mjs:1-14`, `tests/ui/helpers.mjs:1-13`, nos cinco roteiros e em `smoke.ts:1-10`; JSDoc em `findInPath`, `loadScripts`, `runElectron`, `runScript`, em todos os exportados de `helpers.mjs`, em `printable` e `attachSmokeTest`; em inglês, sem ponto e vírgula. Exceção declarada: `main()` sem docstring |
| 22 | Retorno: nada sobra depois das execuções | OK | `pgrep -af 'Xvfb\|electron'` → vazio; `/tmp` sem `vhdlsim-ui-*`; `~/.config/VHDL Sim/settings.json` não existe depois de oito execuções (a pasta temporária não foi gravada como último projeto) |
| 23 | `VHDLSIM_UI_VISIBLE=1` roda na tela real | NÃO VERIFICÁVEL | só leitura de `scripts/ui-test.mjs:129-130,139`; rodar abriria a janela na tela do usuário (armadilha do perfil). O relatório também declara que não testou |
| 24 | Nenhuma janela aparece na tela do usuário durante a execução | NÃO VERIFICÁVEL | não há como olhar a tela daqui; a prova é indireta (item 4: processo sob `Xvfb`, `--ozone-platform=x11`, `WAYLAND_DISPLAY` removido). O critério 3 pede só código e `ps`, que estão OK |
| 25 | `--ozone-platform=x11`, remoção de `WAYLAND_DISPLAY` e `-s "-screen 0 1600x1000x24"` sob `xvfb-run` | NÃO PEDIDO | `scripts/ui-test.mjs:71-73`; declarado no relatório, com motivo (WSLg oferece Wayland); o próprio relatório diz que não testou sem a opção |
| 26 | Regras extras do executor: `ERR ` nunca passa, `wait` padrão de 500 ms, código 2 para erro de uso, limpeza das variáveis `VHDLSIM_SMOKE…` herdadas do terminal | NÃO PEDIDO | `scripts/ui-test.mjs:114`, `:28`, `:152`, `:31,59`; as três primeiras estão no relatório; a limpeza das variáveis herdadas (inclui `VHDLSIM_SMOKE_CLICKS`) não é citada, mas é coerente com o pedido 3 (variável ausente = Run -All) |

## Falhas e lacunas

- Nenhuma falha em critério de aceite.
- O executor roda o Electron com a pasta de dados real do usuário (`--user-data-dir=/home/cadu-ubuntu/.config/VHDL Sim`, visto no `ps`); arquivos do Chromium nessa pasta (`Preferences`, `Session Storage`) são regravados a cada execução. As preferências do app (`settings.json`) não foram criadas. O pedido não exigia pasta de dados isolada.
- Pendência do relatório que continua aberta (fora do escopo desta fase): `.claude/skills/orquestrador/projeto.md` ainda descreve só o smoke manual pelo WSLg e não cita `npm run test:ui`.
- O Electron imprime o aviso `'console-message' arguments are deprecated` (`src/main/app/smoke.ts:25`); a linha é anterior a esta fase e não afeta o resultado.
- O relatório diz que o número de arquivos de teste "de antes" não foi medido; a verificação da Fase 01 tinha registrado 21, igual ao de agora.

## Não verificado

- `VHDLSIM_UI_VISIBLE=1` (item 23) e a confirmação visual de que nada aparece na tela do usuário (item 24). Motivo: exigem a tela real; nenhum critério de aceite depende deles.
- O critério 5 foi conferido em uma cópia do executor e dos roteiros fora do repositório (`out/`, `node_modules/`, `examples/` e `package.json` ligados por atalho), porque o verificador não edita o projeto. O executor copiado é idêntico ao do repositório; só o `expect` de `titlebar` foi trocado na cópia.
