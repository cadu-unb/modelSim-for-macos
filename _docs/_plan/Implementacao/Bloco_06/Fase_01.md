# Bloco 06 · Fase 01: Pendências dos blocos 01 e 02

Status: pendente

## Pedido

Os blocos 01 (casca da janela) e 02 (fluidez) foram aprovados com ressalvas. Esta fase fecha as pendências que os relatórios e vereditos deixaram e que não dependem de decisão do usuário. O app é Electron + React + TypeScript; convenções e comandos estão em `.claude/skills/orquestrador/projeto.md`.

Fazer:

1. **Fechar a janela pelo teclado.** O item `Close Window` do menu File (`src/shared/menu.ts`) ganha o atalho `CmdOrCtrl+W`.
2. **Tecla segurada.** O ouvinte global de atalhos (em `src/renderer/src/app/App.tsx`, que usa `matchAccelerator`) ignora eventos com `repeat` verdadeiro, para segurar a tecla não repetir a ação.
3. **Leitura da sessão sem erro no terminal.** Ao abrir um projeto ou trocar o Top, `useSession` (`src/renderer/src/features/simulation/useSession.ts`) lê `<projeto>/.vhdlsim/session-<top>.json` com `api.readFile`; quando o arquivo não existe, o Electron imprime `Error occurred in handler for 'readFile': ENOENT …`. Criar no contrato o método `readFileIfExists(path): Promise<string | null>` (devolve `null` quando o arquivo não existe; outros erros continuam sendo erro) e usá-lo em `useSession`.
4. **Onda antiga depois de limpar.** Em `src/renderer/src/features/simulation/useSimulation.ts`, uma carga de onda em andamento ainda pinta o resultado depois de `reset`, `resetRun` ou `restart`. Essas três funções passam a invalidar a carga em andamento (o mesmo contador que já descarta uma carga quando outra começa).
5. **Elaboração que falha.** Em `src/main/ghdl/simulate.ts` com `src/main/ghdl/buildCache.ts`: antes de elaborar, apagar o registro de "já elaborado" daquela pasta de trabalho; marcar de novo só depois de uma elaboração bem-sucedida. Assim uma falha nunca deixa o registro apontando para um executável antigo.
6. **Tipos.** `WindowInfo.perf` (em `src/shared/contract.ts`) passa a ser obrigatório (`perf: boolean`), preenchido onde `WindowInfo` é montado. Em `src/main/app/window.ts`, a função que trata os comandos de janela recebe só os três valores que ela trata (`'minimize' | 'toggle-maximize' | 'close'`), sem um `else` que feche a janela para qualquer outro valor.
7. **Regra de camadas para `ui/`.** `tests/architecture.test.ts` ganha a regra: arquivos em `src/renderer/src/ui/` não importam de `renderer/src/app/` nem de `renderer/src/features/`.
8. **Documento de arquitetura.** Atualizar `docs/arquitetura.md` (em português, no estilo do documento) com o que os blocos 01 e 02 criaram: a pasta `src/renderer/src/ui/` (ícones e tema); o modelo único de menu em `src/shared/menu.ts` e a barra de menus própria fora do macOS; a barra de título e os métodos `windowInfo` / `appCommand`; o armazenamento `waveView.ts` da janela de ondas; o worker do VCD; o registro `buildCache.ts`; a medição com `VHDLSIM_PERF=1`. Não gerar o PDF (`npm run docs` foi feito para macOS e não foi testado aqui); acrescentar no topo do `docs/arquitetura.md` uma linha dizendo que o PDF está desatualizado em relação ao texto.

## Premissas

- Todos os itens vêm das seções "Pendências" dos relatórios e das ressalvas dos vereditos dos blocos 01 e 02; nenhum muda o que o usuário pediu.
- `CmdOrCtrl+W` para fechar a janela é o atalho que existia antes do Bloco 01 (vinha do papel nativo `close` do menu).
- Mudanças de comportamento só no macOS (menu View, recuo da barra de título) ficam fora desta fase: dependem da decisão D5 do usuário sobre devolver mudanças ao projeto original.
- `docs/arquitetura.md` foi escrito pelo autor original; a atualização acrescenta seções e ajusta as tabelas existentes, sem reescrever o que continua valendo.

## Depende de

- nada

## Escopo

- Pode mexer: `src/shared/` (`menu.ts`, `contract.ts`), `src/main/app/window.ts`, `src/main/ipc/handlers.ts`, `src/main/ghdl/` (`simulate.ts`, `buildCache.ts`), `src/renderer/src/app/App.tsx`, `src/renderer/src/features/simulation/` (`useSession.ts`, `useSimulation.ts`), `tests/`, `docs/arquitetura.md`.
- Não mexer: aparência (`styles.css`, ícones), `src/renderer/src/features/waveform/`, `src/renderer/src/features/transcript/`, `docs/arquitetura.pdf`, `package.json`.
- Smoke, se usado: sempre sobre cópia temporária de `examples/counter`, nunca sobre a pasta versionada.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa; `WindowInfo.perf` é obrigatório em `src/shared/contract.ts`.
- [ ] 2. Em `tests/shared/menu.test.ts`: `Close Window` tem o atalho `CmdOrCtrl+W`, e há teste (função pura que decide se um evento dispara um item) mostrando que um evento com `repeat: true` não dispara nada.
- [ ] 3. `readFileIfExists` aparece em `Api`, `METHODS` e `createHandlers`; há teste em `tests/main/` mostrando que devolve `null` para arquivo inexistente e o texto para arquivo existente; `useSession.ts` não chama mais `api.readFile`.
- [ ] 4. Há teste em `tests/main/` (sem GHDL) mostrando que, depois de limpar o registro de uma pasta em `buildCache.ts`, `isElaborated` devolve falso para a chave antes marcada; `simulate.ts` limpa antes de elaborar e marca só depois do sucesso.
- [ ] 5. `tests/architecture.test.ts` tem a regra de `ui/` e passa; em `useSimulation.ts`, `reset`, `resetRun` e `restart` avançam o contador de carga.
- [ ] 6. `docs/arquitetura.md` cita `src/renderer/src/ui/`, `src/shared/menu.ts`, `waveView.ts`, `vcd.worker.ts`, `buildCache.ts` e `VHDLSIM_PERF`, e tem no topo o aviso de que o PDF está desatualizado.
