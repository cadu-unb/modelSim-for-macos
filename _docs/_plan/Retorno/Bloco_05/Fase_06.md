# Retorno · Bloco 05 · Fase 06

Status: implementada

## O que foi feito
- `src/renderer/src/features/export/modes.ts`: modo novo `synth` (`label: 'Synthesized'`, descrição do pedido). Cada modo ganhou `result`, `accepts`, `needsGhdl` e, opcional, `exportedNote`. `translate` passou a receber um `ExportJob` (`entity`, `sources()`, `synthesize()`) e a ser assíncrono; devolve `null` quando o GHDL não compila ou não sintetiza. O módulo continua sem tocar disco, IPC ou GHDL: recebe as funções no job.
- `src/renderer/src/features/export/messages.ts` (novo): funções puras `failureLines`, `successLines` e `fileMark`, que montam as linhas do Transcript e o comentário da primeira linha do arquivo.
- `src/renderer/src/features/export/useVsimExport.ts`: o pedido ganhou `std` e `compile`. Monta o job (o `synthesize` compila se preciso, chama `api.synthesize` e devolve o texto), usa as funções de `messages.ts` e grava `# exported by VHDL Sim (<label> mode) from <entidade>` antes do texto de `writeVsim` (que não foi alterado).
- `src/renderer/src/features/export/ExportDialog.tsx`: sob cada modo, além da descrição, as linhas `Result:` e `Accepts:`. Prop nova `ghdlAvailable`: sem GHDL, o modo que precisa dele fica desabilitado com `GHDL not found` (texto e dica), e se era o último usado o diálogo marca o padrão.
- `src/renderer/src/app/App.tsx`: `exportVsim` passa `std` e `compile` (compila `out-of-date` se algo foi salvo agora ou se `sim.needsCompile`, mesmo critério do run); o diálogo recebe `ghdlAvailable={!!ghdl.path}`.
- `src/renderer/src/app/styles.css`: estilo das linhas `Result`/`Accepts` e da opção desabilitada.
- `src/renderer/src/features/transcript/help.ts`: `export vsim [-faithful|-synth]` e uma linha por modo.
- `README.md`: lista de recursos (dois modos), tabela de comandos (`export vsim -faithful \| -synth`), Limitações (o que cada modo não aceita).
- `tests/renderer/export.test.ts`: registro com exatamente `faithful` e `synth`, `parseCommand('export vsim -synth counter')`, os dois `translate`, mensagens de falha e de sucesso, marca do arquivo.
- `commands.ts` não precisou de mudança: uso e mensagem de modo desconhecido saem do registro.

## Documentação de código
- `modes.ts`, `messages.ts`, `useVsimExport.ts`, `ExportDialog.tsx` (cabeçalho de módulo e JSDoc do que é novo ou mudou), comentário de porquê em `App.tsx` · exceções: nenhuma.

## Estruturas de dados
- Estrutura: `EXPORT_MODES` em `features/export/modes.ts` · Chaves: `id`, `label`, `description`, `result`, `accepts`, `needsGhdl`, `exportedNote?`, `translate` · Valores controlados: `id` ∈ `'faithful' | 'synth'` (tipo `ExportModeId`, derivado do registro) · Origem única de: textos dos modos no diálogo, opções `-<id>` do comando, rótulo nas mensagens e na marca do arquivo, sugestão cruzada (o modo sugerido é o que tem `needsGhdl`).
- Estrutura: `ExportJob` (`entity`, `sources`, `synthesize`) e `ExportTranslation` (`project`, `problems`) em `modes.ts`; `ExportLine` (`kind: 'info' | 'err'`, `text`) em `messages.ts`. Nada é gravado além do já existente (`localStorage['vhdlsim.exportMode']`, agora podendo valer `synth`).

## Bateria de testes

Rodado dentro do Ubuntu (WSL), GHDL instalado. O smoke usou cópia temporária de `examples/counter` (regra do perfil do projeto), então `out-synth.vsim` foi criado e conferido na cópia, não em `examples/counter`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | typecheck e testes | passou | `npm run typecheck` → saída 0 · `npm test` → `Test Files 35 passed (35)`, `Tests 333 passed (333)` |
| 2 | registro com `faithful` e `synth`; `parseCommand` | passou | `npm test` → `tests/renderer/export.test.ts (21 tests)` passou; testes "registers exactly the faithful and the synthesized modes, each with its texts" e "parses the mode, the entity and the file" |
| 3 | diálogo com resultado e aceita; `help.ts` e README citam os modos | passou | leitura de `ExportDialog.tsx` (`Result:` / `Accepts:` por modo); `help.ts` tem `[-faithful\|-synth]` e uma linha por modo; `README.md` cita `-faithful` e `-synth` nos três pontos. No app (roteiro `export-vsim`), o diálogo listou os dois modos com rótulo e descrição; as linhas `Result`/`Accepts` não são lidas por nenhum roteiro (não testado na tela) |
| 4 | smoke do modo sintetizado | passou | `npm run build && VHDLSIM_SMOKE=… VHDLSIM_PROJECT="$P" VHDLSIM_SMOKE_CMDS="vcom;export vsim -synth counter out-synth.vsim" … xvfb-run -a npx electron . --no-sandbox` → `smoke js => true`; `head -2 $P/out-synth.vsim` → `# exported by VHDL Sim (Synthesized mode) from counter` / `vsim 1` (79 linhas) |
| 5 | falha do modo fiel termina com a sugestão | passou | teste "ends a faithful failure suggesting the synthesized mode" (`failureLines`) passou; no app: `# Export to vibesim (Faithful) failed: 1 unsupported construct(s). Try the Synthesized mode (export vsim -synth).` |
| 6 | vibesim abre o arquivo | passou | `~/github/vibesim/vibesim $P/out-synth.vsim --screenshot $S/vsim.png` (pelo WSLg) → `wrote …/vsim.png (1500x900)`, saída 0, saída de erro vazia (0 ocorrências de `Open failed`). Com `xvfb-run` o vibesim não abre janela (`Couldn't find matching GLX visual`), por isso foi pelo WSLg |

Fumaça: `git status --short examples` sem alterações depois dos testes.

## Pendências / dúvidas
- **O roteiro `tests/ui/export-vsim.ui.mjs` passa a falhar** (`npm run test:ui -- export-vsim` → `failed checks: file, failed, unknownMode, modes`). Ele está fora do "Pode mexer" (`tests/renderer/` apenas) e confere o comportamento da Fase 04 que esta fase muda por pedido: arquivo começando por `vsim 1` (agora começa pela marca `#`), resumo de falha terminando em `construct(s).` (agora termina com a sugestão), `use -faithful` (agora `use -faithful, -synth`) e exatamente um modo no diálogo. Precisa ser atualizado, e seria o lugar para conferir as linhas `Result`/`Accepts`, a opção desabilitada sem GHDL e a exportação `-synth` na interface.
- Não testado: opção desabilitada com `GHDL not found` (exige ambiente sem GHDL) e falha de síntese com a linha `GHDL could not synthesize <entidade>` no app (coberta só pelo teste de `failureLines`).
- O manual de uso em `_docs/` (se cobrir a exportação) precisa citar os dois modos: é da `documentador-manual`.
- O diálogo mostra a descrição do modo e também as linhas `Result`/`Accepts`; no modo fiel a descrição repete parte do "Result". O pedido fixa a descrição do modo novo e as duas linhas, então ficou assim; enxugar a descrição do fiel é decisão do planejador.
