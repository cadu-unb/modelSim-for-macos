# Retorno · Bloco 01 · Fase 03

Status: implementada

Segunda passagem, depois da revisão do plano em 2026-12-10 (ícones em `ui/`, `MONO_FONT` em `ui/theme.ts`, `EditorPane.tsx` no escopo). O que a primeira passagem entregou continua valendo; esta fechou os dois pontos que estavam pendentes.

## O que foi feito

Nesta passagem:

- `src/renderer/src/ui/icons.tsx` (novo, movido de `src/renderer/src/app/icons.tsx`, que deixou de existir): os mesmos 20 ícones SVG inline; só o cabeçalho mudou.
- `src/renderer/src/ui/theme.ts` (novo): `MONO_FONT`, a mesma lista de `--font-mono`.
- `src/renderer/src/features/waveform/theme.ts`: deixou de definir a lista; só reexporta `MONO_FONT` de `ui/theme.ts`.
- `src/renderer/src/features/editor/EditorPane.tsx`: `fontFamily` do Monaco usa `MONO_FONT` (era `'SF Mono, Menlo, monospace'`). Nada mais mudou no arquivo.
- `src/renderer/src/features/waveform/Waveform.tsx` e `src/renderer/src/features/project/ProjectPanel.tsx`: importam os ícones direto de `ui/icons`; a propriedade `icons` foi removida.
- `src/renderer/src/app/App.tsx`: não passa mais `icons` a `ProjectPanel` e `Waveform`; importa só `CloseIcon` e `WaveIcon`, de `../ui/icons`.
- `src/renderer/src/app/Toolbar.tsx` e `src/renderer/src/app/TitleBar.tsx`: importação trocada para `../ui/icons`.
- `src/renderer/src/app/styles.css`: o comentário de `--font-mono` aponta para `ui/theme.ts`.

Da primeira passagem (sem mudança agora):

- `styles.css`: tokens em `:root` (`--font-ui`, `--font-mono`, `--radius`, `--sp-1/2/3`, `--control-h`, `--transition`, `--status-bg`); fontes soltas trocadas por `var(--font-ui)` / `var(--font-mono)`; botões, `select` e `input` com altura, raio, transição e anel de foco em `:focus-visible`; barras de rolagem estilizadas; `.panel-title` e `.objects-title` com a mesma regra de espaçamento; barra de status de `#1a4a8a` para `#2f3b52` (texto `#e6eefc` mantido).
- `draw.ts`: as três fontes do canvas usam `MONO_FONT`; cores intactas.
- `Toolbar.tsx`: ícones no lugar dos emojis; `title` montado com `formatAccelerator`, com o acelerador buscado em `MENU` pela ação.
- `TitleBar.tsx`, aba Wave e fechar das abas em `App.tsx`: ícones SVG.

Não alterados (estavam em "Pode mexer", mas não precisaram): `StatusBar.tsx`, `MenuBar.tsx`, `PromptDialog.tsx`, `SignalList.tsx`, `ObjectsPanel.tsx`, `WaveContextMenu.tsx`, `Transcript.tsx`.

## Documentação de código

- `ui/icons.tsx` (cabeçalho reescrito; JSDoc em cada ícone), `ui/theme.ts` (cabeçalho + JSDoc de `MONO_FONT`), `features/waveform/theme.ts` (cabeçalho), `styles.css` (comentário de `--font-mono`) · da primeira passagem: `Toolbar.tsx`, `ProjectPanel.tsx` (cabeçalho), comentários de porquê em `styles.css` · exceções: `EditorPane.tsx` não ganhou cabeçalho nem JSDoc, porque o escopo ali é "só a fonte".

## Estruturas de dados

- Estrutura: tokens CSS em `:root` de `styles.css` · Chaves: `--font-ui`, `--font-mono`, `--radius`, `--sp-1`, `--sp-2`, `--sp-3`, `--control-h`, `--transition`, `--status-bg` · Origem única de: fontes, raio, espaçamento, altura de controle e tempo de transição da interface.
- Estrutura: `MONO_FONT` em `ui/theme.ts` · cópia declarada de `--font-mono` (canvas e Monaco não leem variável CSS); os dois lugares têm comentário apontando um para o outro. É a única duplicação, pedida pela fase. `features/waveform/theme.ts` só reexporta.
- Removida: a propriedade `icons` de `Waveform` e `ProjectPanel`.
- Atalhos das dicas: origem única continua sendo `MENU` em `src/shared/menu.ts` (não alterado).

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil do projeto. O smoke usou uma cópia de `examples/counter` em pasta temporária (`mktemp -d`), como manda o perfil.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | typecheck com saída 0 e `npm test` passa | passou | `npm run typecheck` → `exit=0` · `npm test` → `Test Files 15 passed (15)`, `Tests 85 passed (85)`, `exit=0` |
| 2 | `grep` de `Menlo\|apple-system` só acha `--font-mono` e `MONO_FONT` | passou | `grep -rn "Menlo\|apple-system" src/renderer` → 2 linhas: `src/renderer/src/ui/theme.ts:7` (`MONO_FONT`) e `src/renderer/src/app/styles.css:16` (`--font-mono`) |
| 3 | nenhum emoji em `src/renderer` | passou | `grep -rnP "[\x{1F300}-\x{1FAFF}]" src/renderer` → sem saída, `exit=1` |
| 4 | `ui/icons.tsx` existe, `app/icons.tsx` não, sem `icons=`, `package*.json` sem mudança | passou | `ls -l src/renderer/src/ui/icons.tsx` → existe (3514 bytes) · `ls src/renderer/src/app/icons.tsx` → `No such file or directory` · `grep -rn "icons=" src/renderer` → sem saída, `exit=1` · `git diff --stat package.json package-lock.json` → sem saída |
| 5 | smoke: `.toolbar svg` ≥ 8 | passou | `npm run build` → `built in 1.84s`, `exit=0` · smoke com `document.querySelectorAll('.toolbar svg').length >= 8` → `smoke js => true` |
| 6 | smoke: nenhum `title` da toolbar com `⌘` | passou | smoke com `[...document.querySelectorAll('.toolbar button')].some(b => b.title.includes('⌘'))` → `smoke js => false` |

Fumaça extra (mesmo smoke, outra expressão):

- SVGs depois da importação direta: 5 em `.wave-toolbar`, 2 em `.panel-title`, 1 em `.wave-tab`, 3 em `.titlebar`.
- Classes do smoke presentes: `.menubar`, `.bottom form input`.
- `tests/architecture.test.ts` passa (dentro do `npm test`): `features/` importa `ui/`, não `app/`.
- `git status --short examples` → sem saída (nenhum arquivo do exemplo foi tocado).

Não testado:

- Fonte efetiva dentro do Monaco: o smoke não abre nenhum arquivo no editor, então não há `.monaco-editor` para medir. Só o typecheck e o build cobrem a troca.
- Aparência no macOS (`⌘` nas dicas, recuo dos botões de janela): o ambiente é Linux.
- Anel de foco por teclado e hover: o smoke não exercita.
- Captura de tela não foi reconferida a olho nesta passagem (a mudança foi de onde os ícones vêm, não do desenho).

## Pendências / dúvidas

- **Glifos que ficaram**, conforme a premissa da fase: `✓ ✗ ! ?` em `ProjectPanel.tsx`, `▸` em `ObjectsPanel.tsx`, `+`/`−` em `SignalList.tsx`, `✓` do menu de contexto em `styles.css`, `•` de arquivo não salvo.
- **`docs/arquitetura.md` não cita a pasta `src/renderer/src/ui/`** (nem o perfil do projeto, na tabela de estrutura). Fora do escopo desta fase; fica para quem cuida desses documentos. Também não há regra em `tests/architecture.test.ts` impedindo `ui/` de importar `app/` ou `features/`; hoje `ui/` só importa `react`.
- **Manual de uso.** As dicas dos botões e os ícones mudaram em `src/renderer/src` (caminho de `usuario.cobre`); cabe à `documentador-manual` no fim do bloco.
