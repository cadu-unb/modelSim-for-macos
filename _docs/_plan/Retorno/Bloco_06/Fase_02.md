# Retorno · Bloco 06 · Fase 02

Status: implementada

## O que foi feito

- `scripts/ui-test.mjs` (novo): executor dos roteiros. Carrega `tests/ui/*.ui.mjs` (ou só os nomes passados como argumento; nome desconhecido sai com código 2), copia `examples/counter` para uma pasta temporária por roteiro, inicia `node_modules/.bin/electron . --no-sandbox` com as variáveis `VHDLSIM_SMOKE…`, espera sair (limite de 90 s; no estouro mata o grupo de processos), lê a linha `smoke js => …`, aplica `expect`, apaga a pasta temporária. Imprime `ok`/`FAIL`, nome e valor; sai com 1 se algum falhar. Capturas em `out/ui-shots/<name>.png`.
  - Tela virtual: com `xvfb-run` no PATH, roda `xvfb-run -a -s "-screen 0 1600x1000x24" electron . --no-sandbox --ozone-platform=x11` e remove `WAYLAND_DISPLAY` do ambiente do filho. `VHDLSIM_UI_VISIBLE=1` usa a tela real. Sem os dois, erro com as duas saídas (código 2).
  - Exige build em `out/main/index.js`; não faz build sozinho (o `npm run test:ui` faz).
- `tests/ui/helpers.mjs` (novo): `script`, `sleep`, `waitUntil`, `waitFor`, `click`, `drag`, `key`, `transcriptLines`. Cada um devolve JavaScript de página em texto.
- `tests/ui/titlebar.ui.mjs`, `run-wave.ui.mjs`, `cursor-drag.ui.mjs`, `transcript-bottom.ui.mjs`, `compile-shortcut.ui.mjs` (novos): os cinco roteiros pedidos.
- `package.json`: entrada `"test:ui": "electron-vite build && node scripts/ui-test.mjs"`.
- `src/main/app/smoke.ts`: o valor de `smoke js =>` passa por `JSON.stringify` quando não é texto; `VHDLSIM_SMOKE_CMDS` definido e vazio não digita nada e não dispara Run -All (variável ausente continua disparando Run -All).

Decisões além do texto literal do pedido (todas dentro do escopo):

- `--ozone-platform=x11` e remoção de `WAYLAND_DISPLAY` sob `xvfb-run`: no WSLg há um display Wayland disponível e o Electron poderia preferi-lo, abrindo a janela na tela real. Não testei o comportamento sem essa opção.
- `-s "-screen 0 1600x1000x24"`: tamanho de tela fixo, para a janela e as capturas não dependerem do padrão do `xvfb-run` instalado.
- Valor que começa com `ERR ` (como o `smoke.ts` imprime uma exceção da expressão) é sempre `FAIL`, sem consultar o `expect`. Motivo visto na primeira execução: o roteiro `compile-shortcut` passava indevidamente, porque a mensagem de erro de tempo esgotado continha o texto procurado.
- `wait` padrão do executor: 500 ms (o padrão do `smoke.ts`, 12000 ms, continua o mesmo para uso manual). Os roteiros esperam por condição na página (`waitFor`/`waitUntil`), não por tempo fixo.
- Roteiro sem `cmds` = Run -All; `cmds: []` = não digita nada (vira `VHDLSIM_SMOKE_CMDS=""`).
- `click` e `key` devolvem expressão começando com `void`: o repositório não usa ponto e vírgula, e uma expressão iniciada por `(` em linha própria era lida como chamada da linha anterior (causou duas falhas na primeira execução).

## Documentação de código

- `scripts/ui-test.mjs`, `tests/ui/helpers.mjs`, os cinco `tests/ui/*.ui.mjs`, `src/main/app/smoke.ts` (cabeçalho atualizado, JSDoc em `printable` e em `attachSmokeTest`) · exceções: `main()` de `scripts/ui-test.mjs` sem docstring (função interna, não exportada; o cabeçalho do arquivo descreve o fluxo).

## Estruturas de dados

- Estrutura: roteiro de interface (export padrão de `tests/ui/<name>.ui.mjs`) · Chaves: `name` (texto, id único, também nome da captura), `cmds` (lista de textos, opcional), `wait` (número, ms, opcional), `js` (texto), `expect` (função texto → booleano) · Valores controlados: `cmds` ausente = Run -All, `[]` = nada · Origem única de: formato documentado no cabeçalho de `scripts/ui-test.mjs`.
- Variáveis de ambiente: `VHDLSIM_UI_VISIBLE` (`1` = tela real; nova, lida só pelo executor). As `VHDLSIM_SMOKE…` existentes mantêm nome e sentido; a origem continua o cabeçalho de `smoke.ts`.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | typecheck 0 e `npm test` passa, mesmo número de arquivos | passou | `npm run typecheck` → `exit=0`; `npm test` → `Test Files 21 passed (21)`, `Tests 117 passed (117)`; `find tests -name '*.test.ts' \| wc -l` → `21` (os `*.ui.mjs` não entram). O número "de antes" não foi medido antes das mudanças; a igualdade vem de o padrão do vitest (`tests/**/*.test.ts`) não ter sido tocado. |
| 2 | `npm run test:ui` sai 0 com `ok` nos cinco | passou | `npm run test:ui` → `ok compile-shortcut # Compile finished: 2 file(s), Errors: 0, Warnings: 0` · `ok cursor-drag {"before":"C1: —","middle":"C1: 1.268 us","after":"C1: 2.536 us"}` · `ok run-wave {"signals":6}` · `ok titlebar {"buttons":3,"titles":["File","Compile","Simulate","View","Help"],"fileItems":7}` · `ok transcript-bottom {"distance":0,"longLines":80,"scrollable":true}` · `ui-test: all 5 passed` · `exit=0` |
| 3 | Electron sob `xvfb-run`; `examples` limpo | passou | `ps -eo args` durante a execução → `/bin/sh /usr/bin/xvfb-run -a -s -screen 0 1600x1000x24 …/node_modules/.bin/electron . --no-sandbox --ozone-platform=x11` e `Xvfb :99 -screen 0 1600x1000x24 …`; `git status --short examples` → vazio. Não conferi visualmente a tela do usuário. |
| 4 | um PNG por roteiro em `out/ui-shots/` | passou | `ls out/ui-shots` → `compile-shortcut.png cursor-drag.png run-wave.png titlebar.png transcript-bottom.png` |
| 5 | `expect` alterado para falhar → código ≠ 0 e `FAIL` com o valor | passou | `r.buttons === 3` trocado por `=== 4` em `titlebar.ui.mjs`; `node scripts/ui-test.mjs titlebar` → `FAIL titlebar {"buttons":3,…,"fileItems":7}` · `exit=1`. Alteração desfeita; nova execução → `ok titlebar …` · `exit=0` |
| 6 | `git diff package.json` só com `test:ui`; lock intacto | passou | `git diff --stat package.json package-lock.json` → `package.json \| 1 +`; diff mostra só a linha `test:ui` |

Fumaça extra:

- Nome inexistente: `node scripts/ui-test.mjs nope` → `Unknown script(s): nope. Available: …` · `exit=2`.
- Sem `xvfb-run` no PATH (PATH reduzido à pasta do node): → `xvfb-run not found … (sudo apt install xvfb) or … VHDLSIM_UI_VISIBLE=1` · `exit=2`.
- Depois das execuções: nenhum processo `Xvfb`/`electron` sobrando; nenhuma pasta `vhdlsim-ui-*` em `/tmp`.
- **Não testado:** `VHDLSIM_UI_VISIBLE=1` (abriria a janela na tela do usuário); o limite de 90 s (nenhum roteiro travou).

## Pendências / dúvidas

- `.claude/skills/orquestrador/projeto.md` ainda descreve o smoke manual pelo WSLg e não cita `npm run test:ui`; fora do escopo desta fase.
- Não verifiquei se o app grava a pasta temporária do roteiro como "último projeto" nas preferências do usuário (`userData/settings.json`); se gravar, a próxima abertura normal do app apontaria para uma pasta apagada. Fora do escopo (código de `settings.ts`).
- Cada roteiro custa pelo menos ~3 s fixos do `smoke.ts` (2,5 s antes dos comandos, 0,5 s depois do `js`); `transcript-bottom` leva ~20 s por causa dos 400 ms por comando. Não alterei esses tempos porque valem também para o uso manual.
- `VHDLSIM_SMOKE_CMDS` usa `;` como separador, então um roteiro não pode ter comando com `;`.
