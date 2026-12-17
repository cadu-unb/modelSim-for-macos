# Bloco 06 · Fase 02: Testes de interface em tela virtual (`npm run test:ui`)

Status: pendente

## Pedido

A interface do app (Electron + React) só é conferida pelo "smoke": `src/main/app/smoke.ts` abre a janela, digita comandos no Transcript (`VHDLSIM_SMOKE_CMDS`, separados por `;`), espera (`VHDLSIM_SMOKE_WAIT`, em ms), avalia uma expressão JavaScript na página (`VHDLSIM_SMOKE_JS`), imprime `smoke js => <valor>`, grava uma captura (`VHDLSIM_SMOKE=<arquivo.png>`) e fecha. Hoje isso é montado à mão em cada fase, abre a janela na tela do usuário (que já teve teclas capturadas pela janela de teste) e não fica guardado como teste.

Criar um executor de **roteiros de interface** que rode em tela virtual e fique no repositório.

Fazer:

1. **Executor** `scripts/ui-test.mjs` (Node puro, sem dependência nova):
   - procura os roteiros em `tests/ui/*.ui.mjs`; cada um exporta por padrão `{ name, cmds?, wait?, js, expect }`: `cmds` é a lista de comandos do Transcript, `js` a expressão avaliada na página (pode ser uma função assíncrona auto-invocada), `expect` uma função que recebe o texto impresso depois de `smoke js => ` e devolve verdadeiro ou falso;
   - para cada roteiro: copia `examples/counter` para uma pasta temporária nova; inicia o Electron (`node_modules/.bin/electron . --no-sandbox`) com as variáveis `VHDLSIM_SMOKE`, `VHDLSIM_PROJECT` (a cópia), `VHDLSIM_SMOKE_CMDS`, `VHDLSIM_SMOKE_WAIT` e `VHDLSIM_SMOKE_JS`; espera sair, com limite de 90 s; lê a linha `smoke js => …`; aplica `expect`; apaga a pasta temporária;
   - **tela virtual**: se o comando `xvfb-run` existir, o Electron é iniciado por `xvfb-run -a`, e nenhuma janela aparece na tela do usuário. Com `VHDLSIM_UI_VISIBLE=1`, roda na tela real. Sem `xvfb-run` e sem essa variável, termina com erro explicando as duas saídas (`sudo apt install xvfb` ou `VHDLSIM_UI_VISIBLE=1`);
   - guarda a captura de cada roteiro em `out/ui-shots/<name>.png` (a pasta `out/` já é ignorada pelo git);
   - aceita nomes de roteiro como argumentos para rodar só alguns;
   - imprime uma linha por roteiro (`ok` ou `FAIL`, nome, valor obtido) e sai com código diferente de zero se algum falhar.
2. **Script** em `package.json`: `"test:ui": "electron-vite build && node scripts/ui-test.mjs"`.
3. **Ajustes em `smoke.ts`**, mantendo as variáveis atuais:
   - o valor impresso em `smoke js =>` passa por `JSON.stringify` quando não é texto, para objetos e listas saírem legíveis;
   - `VHDLSIM_SMOKE_CMDS` vazio (variável definida como texto vazio) significa "não digitar nada e não disparar Run -All"; hoje a ausência de comandos dispara Run -All, e isso continua valendo só quando a variável não está definida.
4. **Auxiliares** em `tests/ui/helpers.mjs`: trechos de JavaScript em texto, para compor a expressão do roteiro: esperar um seletor aparecer, clicar, arrastar o mouse de um ponto a outro de um elemento (sequência `mousedown`, vários `mousemove`, `mouseup`), apertar tecla com modificadores, ler as linhas do Transcript.
5. **Roteiros iniciais**, cobrindo o que os blocos 01 e 02 entregaram:
   - `titlebar`: há 3 botões de janela e 5 títulos de menu; clicar em `File` abre a lista com itens;
   - `run-wave`: Run -All carrega a onda (há linhas de sinal na janela de ondas);
   - `cursor-drag`: depois de simular, arrastar o cursor na área de ondas muda o texto da leitura do cursor na barra da onda;
   - `transcript-bottom`: depois de 40 comandos `echo`-like de texto longo (usar um comando inválido com 600 caracteres, que gera linha longa de erro), a distância entre a rolagem e o fim do Transcript é 0;
   - `compile-shortcut`: Ctrl+B registra `Compile finished` no Transcript.

## Premissas

- Decisão do usuário (D4, 2026-12-17): "A ou B, aquilo que for mais eficiente e trouxer os melhores resultados". Escolhida a opção sem dependência nova: tela virtual com `xvfb` (já instalado em `/usr/bin/xvfb-run`) e roteiros sobre o smoke que já existe. Uma biblioteca como o Playwright pode entrar depois, se os roteiros ficarem difíceis de escrever.
- Os roteiros rodam com eventos disparados pela página, não com mouse físico; isso basta para proteger contra regressão de comportamento.
- `npm test` (vitest) continua sem abrir janela e sem depender destes roteiros; `npm run test:ui` é um comando à parte, porque precisa de build e leva mais tempo.
- A regra de nunca apontar o smoke para `examples/` passa a ser garantida pelo executor (cópia temporária sempre).

## Depende de

- nada

## Escopo

- Pode mexer: `scripts/ui-test.mjs` (novo), `tests/ui/` (novo), `package.json` (só a entrada `test:ui` em `scripts`), `src/main/app/smoke.ts`.
- Não mexer: `package-lock.json`, dependências, `vitest.config.mts` (os arquivos `*.ui.mjs` não podem ser apanhados pelo vitest, cujo padrão é `tests/**/*.test.ts`), código do renderer.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa, com o mesmo número de arquivos de teste de antes (os roteiros não entram no vitest).
- [ ] 2. `npm run test:ui` termina com saída 0 e imprime `ok` para os cinco roteiros: `titlebar`, `run-wave`, `cursor-drag`, `transcript-bottom`, `compile-shortcut`.
- [ ] 3. Durante `npm run test:ui`, o Electron roda sob `xvfb-run` (conferir pelo código do executor e por `ps` durante a execução); `git status --short examples` fica vazio depois.
- [ ] 4. `out/ui-shots/` contém um PNG por roteiro depois da execução.
- [ ] 5. Alterando de propósito o `expect` de um roteiro para falhar, `npm run test:ui` sai com código diferente de zero e imprime `FAIL` com o valor obtido (desfazer a alteração depois).
- [ ] 6. `git diff package.json` mostra só a linha `test:ui`; `package-lock.json` não muda.
