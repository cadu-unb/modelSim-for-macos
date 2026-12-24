# Retorno · Bloco 05 · Fase 04

Status: implementada

## O que foi feito

- `src/renderer/src/features/export/modes.ts` (novo): registro `EXPORT_MODES` com o modo `faithful` (`id`, `label`, `description`, `translate` = `translateVhdl`), tipo `ExportModeId`, `isExportModeId`, `exportMode`, e leitura/gravação do último modo usado em `localStorage` (`loadExportMode`, `saveExportMode`).
- `src/renderer/src/features/export/entities.ts` (novo, arquivo a mais na pasta citada): funções puras `exportableEntities` (entidades com `hasPorts`) e `defaultExportEntity` (regra de escolha padrão do item 3).
- `src/renderer/src/features/export/useVsimExport.ts` (novo): `useVsimExport(log)` devolve a ação que recebe `{ dir, files, entity, mode, file? }`; lê os arquivos com `api.readFile`, chama o modo, escreve os problemas como `<caminho>:<linha>:1: <mensagem>` mais a linha `Export to vibesim (<label>) failed: <n> unsupported construct(s).`, ou grava (diálogo de salvar, ou `api.writeFile` quando há `<arquivo>`) e escreve `Exported <entidade> to <caminho> (<label> mode)` e `<n> circuit(s), <m> component(s).`. Também exporta `readSources`.
- `src/renderer/src/features/export/ExportDialog.tsx` (novo): diálogo com a lista **Entity**, um botão de opção por modo do registro (`label` em destaque, `description` abaixo; o último modo usado vem marcado) e os botões `Cancel` e `Export…`.
- `src/shared/contract.ts`: valor `export-vsim` em `MenuAction`; `saveTextDialog` ganhou o terceiro parâmetro `extensions?: string[]` (o método já existia; ficou opcional para não mudar a chamada de Save Wave Format).
- `src/main/ipc/dialogs.ts`, `src/main/ipc/handlers.ts`: `chooseTextFileToSave` e o handler repassam `extensions` como filtro do diálogo nativo.
- `src/shared/menu.ts`: item **File → Export to vibesim (.vsim)…** (`export-vsim`), depois de Export Wave Image….
- `src/renderer/src/features/transcript/commands.ts`: variante `export-vsim` de `Command` e `exportCommand`, que aceita `export vsim [-<id de modo>] [<entidade>] [<arquivo>]` para qualquer modo do registro; modo desconhecido devolve erro.
- `src/renderer/src/features/transcript/help.ts`: linha do comando `export vsim`.
- `src/renderer/src/app/App.tsx`: estado do diálogo, `exportVsim` (salva as abas, relê a lista de arquivos, preenche modo e entidade que o comando omitiu, chama a ação), caso `export-vsim` em `execute`, item de menu (desabilitado sem projeto) e desenho do `ExportDialog`. O botão `Export…` do diálogo digita o comando `export vsim -<modo> <entidade>`, como o diálogo Start Simulation faz com `vsim`.
- `src/renderer/src/app/styles.css`: estilos do diálogo (`.export-vsim*`).
- `README.md`: linha em Recursos, linha na tabela de comandos e linha em Limitações.
- `tests/renderer/export.test.ts` (novo): regra de escolha padrão, registro de modos, último modo usado e `parseCommand` de `export vsim`.
- `tests/ui/export-vsim.ui.mjs` (novo): roteiro de interface da fase.
- `tests/shared/menu.test.ts`: uma linha (`'export-vsim': true`) na lista que tem de nomear toda `MenuAction`. **Fora das pastas listadas em "Pode mexer"** (ver Pendências).

## Documentação de código (se `etapas.documentar_codigo`)

- Documentados: `modes.ts`, `entities.ts`, `useVsimExport.ts`, `ExportDialog.tsx` (cabeçalho de módulo e JSDoc em tudo o que é exportado), `exportCommand` e a variante `export-vsim` em `commands.ts`, `exportVsim` em `App.tsx`, `saveTextDialog` em `contract.ts`, `chooseTextFileToSave` em `dialogs.ts`, cabeçalho do roteiro `export-vsim.ui.mjs` · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)

- Estrutura: `EXPORT_MODES` (`features/export/modes.ts`) · Chaves: `id`, `label`, `description`, `translate` · Valores controlados: `id` ∈ `ExportModeId` (hoje só `'faithful'`), derivado do próprio registro · Origem única de: modos de exportação (o diálogo, o analisador do comando, a mensagem de uso e as mensagens do Transcript leem daqui).
- Estrutura: `localStorage['vhdlsim.exportMode']` · Chaves: uma (`EXPORT_MODE_STORAGE_KEY`) · Valores controlados: um `ExportModeId`; valor inválido vale o modo padrão (o primeiro do registro) · Origem única de: último modo usado.
- Estrutura: `Command` `{ kind: 'export-vsim'; mode?; entity?; file? }` (`commands.ts`) · Valores controlados: `mode` ∈ `ExportModeId`; `entity` em minúsculas · campo ausente = "use o padrão" (último modo, entidade padrão, diálogo de salvar).
- Estrutura: `MenuAction` (`contract.ts`) · valor novo: `'export-vsim'`.
- Estrutura: `VsimExportOutcome` (`useVsimExport.ts`) · Valores controlados: `'exported' | 'cancelled' | 'failed'`.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 35 passed (35)`, `Tests 317 passed (317)`, `test exit=0` |
| 2 | Teste da regra de escolha padrão da entidade | passou | `npm test` (`tests/renderer/export.test.ts`, bloco `defaultExportEntity`) → Top `counter_tb` que instancia `counter` dá `counter`; Top `counter` e Top `half_adder` (com portas) dão o próprio Top; incluído nos 317 que passaram |
| 3 | Teste de `parseCommand` para `export vsim` (4 formas) | passou | `npm test` (`tests/renderer/export.test.ts`, bloco `parseCommand: export vsim`) → `export vsim` = `{kind:'export-vsim'}`; `export vsim counter` = `{…, entity:'counter'}`; `export vsim -faithful counter out/counter.vsim` = `{…, mode:'faithful', entity:'counter', file:'out/counter.vsim'}`; `export vsim -xyz` = `{ error: 'export vsim: unknown mode -xyz (use -faithful).' }` |
| 4 | Item de menu com a ação `export-vsim`; `ExportDialog.tsx` desenha um botão de opção por modo, com `label` e `description` | passou | `src/shared/menu.ts`: `{ label: 'Export to vibesim (.vsim)…', action: 'export-vsim' }`; `tests/shared/menu.test.ts` ("lists every MenuAction exactly once") passou; roteiro `export-vsim` → `"menu":{"label":"Export to vibesim (.vsim)…","disabled":false}`, `"modes":[{"id":"faithful","checked":true,"label":"Faithful","description":"Mirrors your code: same signal names, one block per entity. Refuses behavioural VHDL (case, generate, combinational processes)."}]` |
| 5 | Smoke imprime `smoke js => true` e `out.vsim` começa com `vsim 1` | passou | Rodado em cópia temporária de `examples/counter` (regra do perfil: nunca apontar para `examples/`) e em tela virtual (`xvfb-run`, `--ozone-platform=x11`); o JS do smoke foi embrulhado para devolver também as linhas do Transcript → `{"ok":true,"lines":[…,"ModelSim> export vsim -faithful counter out.vsim","# Exported counter to /tmp/tmp.rKDInZSHmZ/out.vsim (Faithful mode)","# 1 circuit(s), 12 component(s)."]}`; `head` de `$P/out.vsim` → `vsim 1` / `main counter` / `circuit counter`. `git status --short examples` → vazio |
| 6 | Roteiro novo em `tests/ui/`; `npm run test:ui` passa com todos; captura de tela | passou | `npm run test:ui` → `ui-test: 26 script(s)` … `ok   export-vsim` … `ui-test: all 26 passed`. Captura: `out/ui-shots/export-vsim.png` ([abrir](../../../../out/ui-shots/export-vsim.png); `out/` é gerado e ignorado pelo git, então a imagem é refeita por `npm run test:ui -- export-vsim`). Ela mostra o diálogo aberto com as entidades `bad`, `counter`, `half_adder` (esta selecionada), o modo Faithful com a descrição e, no Transcript, a exportação feita, a recusada com a linha `bad.vhd:10:1:` e o modo inexistente |

O roteiro `export-vsim` confere, além do que está na tabela: arquivo gravado por `export vsim -faithful half_adder out/ha.vsim` começa com `vsim 1`; entidade com processo combinacional é recusada com linha clicável `…/bad.vhd:10:1: …` e `bad.vsim` não é criado; a entidade marcada por padrão no diálogo é `counter` (a que `counter_tb` instancia); `Export…` digita `export vsim -faithful counter`; `Cancel` não digita nada; `localStorage['vhdlsim.exportMode']` fica `faithful`.

Não testado: a gravação pelo **diálogo nativo de salvar** (caminho sem `<arquivo>`). O diálogo nativo não pode ser dirigido pela página, como já acontece no roteiro `wave-export`; o roteiro só confere que o comando é digitado e que o diálogo do app fecha. O filtro `*.vsim` do diálogo nativo, portanto, só foi conferido por leitura do código.

## Pendências / dúvidas

- **Arquivo fora do escopo listado:** `tests/shared/menu.test.ts` recebeu uma linha (`'export-vsim': true`). Sem ela o item 1 do checklist não passa: o teste tem um `Record<MenuAction, true>` que o `tsc` exige completo. "Pode mexer" cita `tests/renderer/` e `tests/ui/`, não `tests/shared/`. Fica para o planejador confirmar ou ajustar o escopo.
- **Checklist 5, ramo que ocorreu:** o contador de exemplo cabe no subconjunto do modo fiel, então o smoke caiu no ramo "arquivo criado", não no de falha. O ramo de falha é coberto pelo roteiro de interface (`bad.vhd`).
- **`saveTextDialog`:** o parâmetro `extensions` ficou opcional (o pedido escreve a assinatura com três parâmetros), para a chamada existente de Save Wave Format continuar igual.
- **Entidade inexistente:** `translateVhdl` não trata entidade que não existe nos arquivos (acessa `index.entities.get(name)!`). Como `src/shared/vsim/` é "não mexer", a ação confere antes e escreve `Export to vibesim (<label>) failed: entity "<nome>" not found in project files.`. Essa mensagem não está no pedido.
- **Um nome só no comando** (`export vsim out.vsim`) é lido como entidade, não como arquivo: o pedido define a ordem `[<entidade>] [<arquivo>]`.
- **Manual de uso:** a fase muda o que o usuário toca (menu File, comando novo, diálogo novo) em `src/renderer/src`, que `projeto.documentacao.usuario.cobre` lista. Atualizar o manual é da `documentador-manual`.
- **README, fora do pedido desta fase:** a seção Limitações ainda diz que não há "scripts `.do`/Tcl", embora a tabela de comandos documente `do`. Não foi alterado.
