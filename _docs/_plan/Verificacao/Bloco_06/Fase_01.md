# Verificação · Bloco 06 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 22 · FALHA 0 · NÃO VERIFICÁVEL 4 · NÃO PEDIDO 2

Verificação feita em contexto isolado (sem a conversa de quem implementou). Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto, com `npm` do nvm (`~/.nvm/versions/node/v26.15.0/bin/npm`) e GHDL em `/usr/bin/ghdl`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` termina com saída 0 | OK | `tsc --noEmit -p tsconfig.json` → `TYPECHECK_EXIT=0` |
| 2 | Critério 1: `npm test` passa | OK | `Test Files 21 passed (21)`, `Tests 117 passed (117)`, `TEST_EXIT=0`; integração com GHDL rodou (`ghdl.test.ts (8)`, `force.test.ts (5)`, `templates.test.ts (2)`), não foi pulada |
| 3 | Critério 1: `WindowInfo.perf` obrigatório | OK | `src/shared/contract.ts:49` `perf: boolean`; preenchido em `src/main/app/window.ts:58`; handler só repassa (`src/main/ipc/handlers.ts:109`) |
| 4 | Critério 2: `Close Window` tem `CmdOrCtrl+W` | OK | `src/shared/menu.ts:45`; teste `closes the window with CmdOrCtrl+W` em `tests/shared/menu.test.ts` (14 testes passam) |
| 5 | Critério 2: teste de função pura mostrando que `repeat: true` não dispara nada | OK | `entryToRun` em `src/shared/menu.ts:128-130`; teste `gives nothing while the key is held down…` percorre todos os atalhos do `MENU` com `repeat: true` e espera `undefined` |
| 6 | Critério 3: `readFileIfExists` em `Api`, `METHODS` e `createHandlers` | OK | `src/shared/contract.ts:90`, `:130`; `src/main/ipc/handlers.ts:67` |
| 7 | Critério 3: teste em `tests/main/` (null para inexistente, texto para existente) | OK | `tests/main/handlers.test.ts (3 tests)` passa; cobre também "outro erro continua erro" (ler uma pasta rejeita) |
| 8 | Critério 3: `useSession.ts` não chama mais `api.readFile` | OK | `grep readFile useSession.ts` → só a linha 23, `.readFileIfExists(…)`; `null` tratado na linha seguinte |
| 9 | Critério 4: teste sem GHDL de limpar o registro em `buildCache.ts` | OK | `tests/main/buildCache.test.ts (6 tests)` passa; teste `forgets the elaboration of a work directory…` (outra pasta continua marcada) |
| 10 | Critério 4: `simulate.ts` limpa antes de elaborar e marca só depois do sucesso | OK | `src/main/ghdl/simulate.ts:63` `clearElaborated(wd)` antes de `-a` (67) e `-e` (74); os dois `return { ok: false }` (71, 78) vêm antes de `markElaborated` (80) |
| 11 | Critério 5: regra de `ui/` em `tests/architecture.test.ts` e passa | OK | regra `ui does not depend on the app shell or on features` no arquivo; `tests/architecture.test.ts (8 tests)` passa |
| 12 | Critério 5: `reset`, `resetRun`, `restart` avançam o contador de carga | OK | `useSimulation.ts:58` `cancelLoad = () => void loadSeq.current++`; chamado em `:72`, `:83`, `:217`; `loadVcd` confere `seq !== loadSeq.current` depois de cada `await` (`:137`, `:140`) |
| 13 | Critério 6: `docs/arquitetura.md` cita os seis nomes | OK | `grep -c -F`: `src/renderer/src/ui/` 1, `src/shared/menu.ts` 1, `waveView.ts` 2, `vcd.worker.ts` 1, `buildCache.ts` 2, `VHDLSIM_PERF` 1 |
| 14 | Critério 6: aviso no topo de que o PDF está desatualizado | OK | `docs/arquitetura.md:9` `> **Aviso:** o PDF (docs/arquitetura.pdf) está desatualizado em relação a este texto…` |
| 15 | Pedido 2: ouvinte global do `App.tsx` ignora `repeat` | OK | `src/renderer/src/app/App.tsx:338-344`: engole o evento se é atalho (`entryForKey`) e só executa `entryToRun` (nulo com `repeat`) |
| 16 | Pedido 6: função de comandos de janela recebe só os três valores, sem `else` que fecha | OK | `src/main/app/window.ts:62-75`: `WindowCommand = Extract<AppCommand, 'minimize' \| 'toggle-maximize' \| 'close'>` e `switch` com três `case` |
| 17 | Retorno: `main/app/menu.ts` não foi tocado e o `default` estreita o tipo | OK | `git status` não lista o arquivo; `src/main/app/menu.ts:32-33` `default: return appCommand(cmd)` e o typecheck sai 0 |
| 18 | Retorno: handler `readFileIfExists` devolve `null` só para `ENOENT` | OK | `src/main/ipc/handlers.ts:67-75` (`code === 'ENOENT'` → `null`; senão `throw e`) |
| 19 | Retorno: `npm run build` passa | OK | `✓ built in 2.09s`, `BUILD_EXIT=0` |
| 20 | Retorno: conteúdo novo do documento de arquitetura bate com o código | OK | arquivos citados existem (`windowSize.ts`, `services/perf.ts`, `TitleBar.tsx`, `MenuBar.tsx`, `vcd.worker.ts`, `waveView.ts`); `parseVcdAsync`, `bumpCompile`, `onWindowState`, `PERF_ENV`, `VHDLSIM_NATIVE_FRAME` conferidos por `grep` em `src/` |
| 21 | Escopo: nada fora de "Pode mexer"; "Não mexer" intacto | OK | `git status --short`: 13 arquivos modificados + `tests/main/handlers.test.ts`, todos dentro do escopo; `styles.css`, `features/waveform/`, `features/transcript/`, `docs/arquitetura.pdf`, `package.json` sem mudança |
| 22 | Documentação de código do que foi tocado | OK | JSDoc em `entryForKey`, `entryToRun`, `KeyStroke.repeat` (`menu.ts`), `readFileIfExists` (`contract.ts:89`), `WindowCommand`, `windowInfo`, `appCommand` (`window.ts`), `clearElaborated` (`buildCache.ts`), `loadSeq`/`cancelLoad` (`useSimulation.ts`); comentários de porquê em `simulate.ts:62`, `handlers.ts:71`, `useSession.ts`, `App.tsx`; em inglês, como manda o perfil |
| 23 | Pedido 1 em tela: Ctrl+W fecha a janela fora do macOS | NÃO VERIFICÁVEL | app não foi aberto; só a função pura (`entryToRun` de Ctrl+W → `command: 'close'`) e o caminho `runAppCommand` → `appCommand('close')` foram lidos |
| 24 | Pedido 2 em tela: segurar um atalho não repete a ação | NÃO VERIFICÁVEL | idem; prova só pelo teste de `entryToRun` e pela leitura do `App.tsx` |
| 25 | Pedido 3 em tela: terminal sem `Error occurred in handler for 'readFile': ENOENT` ao abrir projeto sem sessão | NÃO VERIFICÁVEL | idem; prova só pelo teste do handler e por `useSession.ts:23` |
| 26 | Pedido 4 em tela: onda não reaparece depois de `reset`/`resetRun`/`restart` durante uma carga | NÃO VERIFICÁVEL | não há teste do hook (os testes do renderer cobrem só lógica pura); prova só pela leitura do contador |
| 27 | `App.tsx` engole (`preventDefault` + `stopPropagation`) também as repetições de um atalho | NÃO PEDIDO | o pedido dizia "ignora eventos com `repeat`"; o relatório declara a decisão e o motivo; o efeito pedido (não repetir a ação) é o mesmo |
| 28 | Documento de arquitetura: mudanças além da lista do pedido | NÃO PEDIDO | Figura 3 (`parseVcd` → `parseVcdAsync`), receita 9.3 refeita, glossário (`Worker`), tabela de testes, nota de `readFileIfExists` na seção 4; todas declaradas no relatório e coerentes com o código |

## Falhas e lacunas

- Nenhuma falha em critério de aceite.
- A regra nova de `ui/` só foi vista passando; não há prova pelo lado negativo (o próprio relatório registra isso). A expressão usa o mesmo `reachesLayer` da regra de `features`, e os dois arquivos de `ui/` hoje só importam `react`.
- `docs/arquitetura.md:7` ainda diz "gere o PDF de novo, no mesmo commit", logo acima do aviso de que o PDF está desatualizado. Não contradiz o pedido (o PDF não devia ser gerado), mas as duas linhas juntas ficam contraditórias para quem lê.
- Pendência citada no relatório e não resolvida nesta fase (não era pedida): saber se o manual de uso (`_docs/`) lista atalhos e precisa do `Ctrl+W`. Assunto da `documentador-manual`.

## Não verificado

- Os quatro comportamentos em tela (itens 23 a 26). Motivo: o smoke do Electron não foi rodado, porque a janela pega o foco do teclado (armadilha do perfil do projeto) e nenhum critério de aceite pede execução em tela. O relatório também declara que não os testou.
- Comportamento no macOS (menu nativo, papel `close` com ⌘W): não há macOS neste ambiente.
