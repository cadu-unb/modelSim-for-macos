# Bloco 01 · Fase 01: Janela sem moldura nativa fora do macOS e barra de título própria

Status: pendente

## Pedido

O app (Electron + React + TypeScript) foi feito para macOS e hoje roda no Ubuntu sob WSL. Em `src/main/app/window.ts` a janela usa `titleBarStyle: 'hiddenInset'`, que só existe no macOS; no Linux aparece a moldura padrão do sistema, e a barra de ferramentas reserva 84 px vazios à esquerda (`.toolbar { padding: 0 12px 0 84px }` em `src/renderer/src/app/styles.css`) para os botões do Mac.

Fazer:

1. **Janela.** Em `window.ts`: no macOS, manter `titleBarStyle: 'hiddenInset'`. Nas outras plataformas, criar a janela com `frame: false`. Se a variável de ambiente `VHDLSIM_NATIVE_FRAME=1` estiver definida, manter a moldura nativa em qualquer plataforma (saída de emergência).
2. **Contrato** (`src/shared/contract.ts`), seguindo o padrão já usado (método em `Api`, em `METHODS` e em `createHandlers` de `src/main/ipc/handlers.ts`):
   - `windowInfo(): Promise<WindowInfo>` com `WindowInfo = { platform: 'darwin' | 'linux' | 'win32'; customFrame: boolean; maximized: boolean }`. `customFrame` é `true` quando a janela foi criada com `frame: false`.
   - `appCommand(cmd: AppCommand): Promise<void>` com `AppCommand = 'minimize' | 'toggle-maximize' | 'close'`.
   - evento novo `EVENTS.windowState` e `onWindowState(cb: (maximized: boolean) => void): () => void`, emitido pelo main nos eventos `maximize` e `unmaximize` da janela. `InvokeMethod` precisa excluir também `onWindowState`; o preload expõe o novo evento como faz com `onLog`.
3. **Barra de título** nova em `src/renderer/src/app/TitleBar.tsx`, uma linha acima da barra de ferramentas (a grade de `.app` em `App.tsx` ganha uma linha):
   - texto `VHDL Sim` seguido do nome da pasta do projeto aberto, quando houver;
   - a barra inteira é região de arrasto (`-webkit-app-region: drag`); os botões não;
   - quando `customFrame` é `true`: três botões à direita (minimizar, maximizar/restaurar, fechar) com as classes `win-btn`, que chamam `api.appCommand`; duplo clique na barra alterna maximizar;
   - o botão de maximizar reflete o estado recebido por `onWindowState`.
4. **Recuo do Mac.** O recuo de 84 px passa a valer só no macOS: `App.tsx` põe a classe `platform-<platform>` no elemento `.app` e o CSS aplica o recuo apenas em `.platform-darwin`.
5. **Tamanho inicial.** A janela abre com 1500×940 fixos, maior que uma tela de 1366×768. Calcular o tamanho inicial em uma função pura `initialWindowSize(desejado, areasDeTrabalho, minimo)` (em `src/main/app/windowSize.ts`): limita largura e altura a 90% da menor área de trabalho entre os monitores ligados (`screen.getAllDisplays()`), sem ficar abaixo do mínimo da janela (900×600) quando a tela comportar.

## Premissas

- Janela sem moldura só fora do macOS: no Mac a aparência atual (`hiddenInset`) já é a esperada pelo autor original e este fork mira o WSL.
- `VHDLSIM_NATIVE_FRAME=1` existe porque o redimensionamento pelas bordas de janelas sem moldura no WSLg não foi testado; se falhar, o usuário volta à moldura nativa sem mexer no código.
- A barra de menus própria **não** entra nesta fase (é a Fase 02). O menu nativo continua como está.
- Sem dependência nova: botões e ícones em HTML/CSS/SVG inline.
- O limite de 90% da menor tela repete a correção feita no fork do vibesim (branch `wsl2-fixes`, commit "Clamp initial window size to the smallest connected display"), onde a mesma janela fixa de 1500 px ficava com bordas e controles fora da tela no WSLg.
- Problema conhecido do WSLg, não tratado aqui: ao arrastar a janela para um segundo monitor de resolução diferente, as coordenadas do mouse podem ficar deslocadas.

## Depende de

- nada

## Escopo

- Pode mexer: `src/main/app/window.ts`, `src/main/app/windowSize.ts` (novo), `src/main/ipc/handlers.ts`, `src/shared/contract.ts`, `src/preload/index.ts`, `src/renderer/src/app/` (`App.tsx`, `TitleBar.tsx` novo, `styles.css`), `tests/`.
- Não mexer: `src/main/ghdl/`, `src/main/project/`, `src/renderer/src/features/`, `src/main/app/menu.ts`, `src/main/app/smoke.ts`, `package.json`, `package-lock.json`.
- Manter: o seletor `.bottom form input` e o envio de menu (`sendMenu` / `api.onMenu`), usados pelo smoke test.

## Como conferir a interface (smoke)

No terminal do Ubuntu, na raiz do repositório:

```bash
npm run build
VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_WAIT=1500 \
VHDLSIM_SMOKE_JS='<expressão>' npx electron . --no-sandbox
```

O app abre, avalia a expressão na página, imprime `smoke js => <valor>` no terminal, grava o PNG e fecha.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa (incluindo `tests/architecture.test.ts`).
- [ ] 2. Em `src/main/app/window.ts`, a janela recebe `frame: false` quando `process.platform !== 'darwin'` e `VHDLSIM_NATIVE_FRAME` não é `1`; `titleBarStyle: 'hiddenInset'` só é passado no macOS.
- [ ] 3. `windowInfo` e `appCommand` aparecem em `Api`, em `METHODS` (`src/shared/contract.ts`) e em `createHandlers` (`src/main/ipc/handlers.ts`); `EVENTS` tem `windowState`.
- [ ] 4. No Linux, o smoke com a expressão `document.querySelectorAll('.titlebar .win-btn').length + '|' + getComputedStyle(document.querySelector('.toolbar')).paddingLeft` imprime `smoke js => 3|` seguido de um valor diferente de `84px`.
- [ ] 5. Com `VHDLSIM_NATIVE_FRAME=1` no mesmo comando, a mesma expressão imprime um resultado que começa com `0|`.
- [ ] 6. Há teste em `tests/main/` para `initialWindowSize`: com áreas de trabalho de 1366×728 e 1920×1040 e tamanho desejado de 1500×940, devolve largura menor ou igual a 1229 e altura menor ou igual a 655; com uma única área de 2560×1400, devolve 1500×940.
