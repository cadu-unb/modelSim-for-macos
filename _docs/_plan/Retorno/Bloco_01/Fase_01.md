# Retorno · Bloco 01 · Fase 01

Status: implementada

## O que foi feito

- `src/main/app/windowSize.ts` (novo): função pura `initialWindowSize(desired, workAreas, minimum)`. Limita largura e altura a 90% (arredondado para baixo) da menor largura e da menor altura entre as áreas de trabalho; não desce abaixo do mínimo quando a tela comporta o mínimo; sem áreas informadas, devolve o tamanho desejado.
- `src/main/app/window.ts`:
  - `frame: false` quando `process.platform !== 'darwin'` e `VHDLSIM_NATIVE_FRAME` não é `1`; `titleBarStyle: 'hiddenInset'` só no macOS (e só sem `VHDLSIM_NATIVE_FRAME=1`);
  - tamanho inicial vem de `initialWindowSize` com `screen.getAllDisplays().map((d) => d.workAreaSize)`, desejado 1500×940, mínimo 900×600;
  - eventos `maximize` / `unmaximize` da janela emitem `EVENTS.windowState` (`true` / `false`);
  - funções novas `windowInfo()` e `appCommand(cmd)`, usadas pelos handlers.
- `src/shared/contract.ts`: tipos `AppCommand` e `WindowInfo`; métodos `windowInfo` e `appCommand` em `Api` e em `METHODS`; `onWindowState` em `Api`; `InvokeMethod` exclui `onWindowState`; `EVENTS.windowState`.
- `src/main/ipc/handlers.ts`: handlers `windowInfo` e `appCommand` em `createHandlers` (só repassam para `app/window`).
- `src/preload/index.ts`: expõe `onWindowState`, do mesmo jeito que `onLog`.
- `src/renderer/src/app/TitleBar.tsx` (novo): texto `VHDL Sim` + nome da pasta do projeto; com `customFrame`, três botões `win-btn` (minimizar, maximizar/restaurar, fechar) que chamam `api.appCommand`; duplo clique na barra alterna maximizar; o botão do meio troca ícone e `title` conforme `onWindowState`.
- `src/renderer/src/app/App.tsx`: busca `api.windowInfo()` uma vez, põe a classe `platform-<platform>` em `.app`, acrescenta a linha de 30 px na grade e renderiza `<TitleBar>` acima da barra de ferramentas.
- `src/renderer/src/app/styles.css`: estilos de `.titlebar` (região de arrasto) e `.win-btn` (sem arrasto); `.toolbar` passa a ter `padding: 0 12px` e o recuo de 84 px vale só em `.platform-darwin`; `.left` e `.resizer.x` descem uma linha na grade (`3 / 6`).
- `tests/main/windowSize.test.ts` (novo): 5 casos para `initialWindowSize`.

Não tocados: `menu.ts`, `smoke.ts`, `package.json`, `package-lock.json`, `src/main/ghdl/`, `src/main/project/`, `src/renderer/src/features/`. O seletor `.bottom form input` e `sendMenu` / `api.onMenu` continuam como estavam (o smoke usou os dois).

## Documentação de código

- Documentados: `windowSize.ts` (cabeçalho + JSDoc de `initialWindowSize`), `window.ts` (JSDoc de `windowInfo` e `appCommand`, comentário do porquê de `VHDLSIM_NATIVE_FRAME` e de `hiddenInset`), `contract.ts` (JSDoc de `AppCommand`, de `WindowInfo.customFrame` e de `onWindowState`), `TitleBar.tsx` (cabeçalho, props e JSDoc do componente), `styles.css` (comentário do recuo do macOS).
- Exceções: `createWindow` e `mainWindow` em `window.ts` continuam sem JSDoc, como já estavam (não são novos); os handlers novos seguem o padrão do arquivo, sem comentário por linha.

## Estruturas de dados

- Estrutura: `WindowInfo` (`src/shared/contract.ts`) · Chaves: `platform`, `customFrame`, `maximized` · Valores controlados: `platform` ∈ `'darwin' | 'linux' | 'win32'` (qualquer plataforma que não seja macOS nem Windows é informada como `'linux'`) · Origem única de: plataforma e tipo de moldura da janela, calculados em `src/main/app/window.ts`.
- Estrutura: `AppCommand` (`src/shared/contract.ts`) · Valores controlados: `'minimize' | 'toggle-maximize' | 'close'`.
- Estrutura: `EVENTS` (`src/shared/contract.ts`) · Chave nova: `windowState` (canal `'windowState'`, carga `boolean` = maximizada).
- Estrutura: `Size` (`src/main/app/windowSize.ts`) · Chaves: `width`, `height` (pixels); mesma forma de `Display.workAreaSize` do Electron.
- Nada gravado em disco; nenhum formato de arquivo novo.

## Bateria de testes (um item por linha do checklist)

Todos os comandos rodaram dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 14 passed (14)`, `Tests 75 passed (75)`, incluindo `tests/architecture.test.ts (7 tests)` |
| 2 | `frame: false` fora do macOS sem `VHDLSIM_NATIVE_FRAME=1`; `hiddenInset` só no macOS | passou (leitura do código + efeito observado nos itens 4 e 5) | `src/main/app/window.ts`: `customFrame = !isMac && !nativeFrame`; `...(isMac && !nativeFrame ? { titleBarStyle: 'hiddenInset' } : {})`, `...(customFrame ? { frame: false } : {})`. O ramo do macOS não foi executado (sem Mac aqui) |
| 3 | `windowInfo` e `appCommand` em `Api`, `METHODS` e `createHandlers`; `EVENTS.windowState` | passou | leitura de `src/shared/contract.ts` e `src/main/ipc/handlers.ts`; o `typecheck` do item 1 cobra `METHODS` e `Handlers` completos; no smoke, clicar no botão de maximizar deu `Maximize 1500x940 -> Restore 2560x1048 -> Maximize 1500x940` (ida e volta de `appCommand` + `onWindowState`) |
| 4 | smoke no Linux imprime `3\|` + valor diferente de `84px` | passou | `npm run build` → `✓ built`, exit 0 · smoke com a expressão do checklist → `smoke js => 3\|12px` |
| 5 | com `VHDLSIM_NATIVE_FRAME=1`, resultado começa com `0\|` | passou | mesmo comando com `VHDLSIM_NATIVE_FRAME=1` → `smoke js => 0\|12px` |
| 6 | teste de `initialWindowSize` em `tests/main/` | passou | `npm test` → `✓ tests/main/windowSize.test.ts (5 tests)`; o caso 1366×728 + 1920×1040 confere largura ≤ 1229 e altura ≤ 655; o caso 2560×1400 confere 1500×940 |

Fumaça extra (mesmo smoke, outra expressão): `app platform-linux ; VHDL Simcounter ; 30px ; 1500x940 ; true ; 940` (classe da plataforma, texto da barra com a pasta `counter`, altura da barra, tamanho da janela, `.bottom form input` presente, barra de status terminando em 940 px, ou seja, a grade não estourou). Captura de tela conferida a olho: barra de título com os três botões à direita, barra de ferramentas sem o vão à esquerda. Nenhum processo do Electron ficou aberto (`pgrep` vazio).

## Não testado

- **macOS** (`hiddenInset`, recuo de 84 px em `.platform-darwin`): não há Mac neste ambiente.
- **Arrastar a janela pela barra e duplo clique na barra**: dependem de mouse real sobre uma região de arrasto; o smoke não cobre. O sistema pode consumir o duplo clique numa região de arrasto antes de ele chegar à página.
- **Redimensionar pelas bordas** da janela sem moldura no WSLg: não testado (a própria fase registra isso como premissa).
- **Botões minimizar e fechar**: só o de maximizar foi exercitado.
- **Limite de tamanho em tela pequena, no app rodando**: o monitor daqui tem 2560 px de largura, então a janela abriu em 1500×940; o corte só foi provado pelo teste unitário.

## Pendências / dúvidas

- Decisão tomada sem estar no pedido: no macOS com `VHDLSIM_NATIVE_FRAME=1`, `hiddenInset` não é passado (a moldura nativa completa aparece), mas a classe `platform-darwin` continua aplicando o recuo de 84 px. É um caso de borda da saída de emergência; se incomodar, o planejador decide.
- Decisão tomada sem estar no pedido: o recuo de 84 px em `.platform-darwin` foi aplicado também à `.titlebar`, porque no macOS os botões do sistema ficam no canto superior esquerdo, agora ocupado pela barra de título. Não testado em Mac.
- Fora do escopo, só observado: na primeira execução do smoke apareceu `Error occurred in handler for 'readFile': ENOENT ... examples/counter/.vhdlsim/session-counter_tb.json` (leitura da sessão antes de ela existir). Não aparece nas execuções seguintes. O erro sai do handler `readFile`; quem chama não foi investigado (provavelmente a leitura da sessão em `src/renderer/src/features/`, que esta fase não pode mexer).
- Manual de uso: a fase muda algo que o usuário vê (barra de título e botões da janela, variável `VHDLSIM_NATIVE_FRAME`). Fica para a `documentador-manual`.
- `docs/arquitetura.md` não foi atualizado (fora de "Pode mexer").
