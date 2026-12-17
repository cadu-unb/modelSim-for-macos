# Bloco 04 · Fase 03: Compilar selecionado e compilar só o que mudou

Status: pendente

## Pedido

No ModelSim há três formas de compilar: **Compile Selected**, **Compile Out-of-Date** e **Compile All**, e o painel de arquivos mostra `?` nos arquivos alterados desde a última compilação. Aqui só existe **Compile All**: `compileFiles` em `src/main/ghdl/compile.ts` apaga a pasta de trabalho (`<projeto>/.vhdlsim/work-<std>/`) e analisa todos os arquivos, sempre.

Fazer:

1. **Contrato.** O método `compile` de `src/shared/contract.ts` ganha um quarto parâmetro opcional `mode: 'all' | 'selected' | 'out-of-date'` (padrão `'all'`). `CompileResult` ganha `compiled: string[]` com os arquivos de fato analisados.
2. **Main** (`compile.ts`):
   - `'all'`: como hoje (apaga a pasta e analisa tudo);
   - `'selected'`: não apaga a pasta; analisa só os arquivos recebidos;
   - `'out-of-date'`: não apaga a pasta; recebe a lista completa do projeto, ordena com `orderFiles` e analisa, a partir do primeiro arquivo alterado, esse arquivo e todos os que vêm depois dele na ordem. Sem arquivo alterado, não analisa nada e registra `Nothing to compile.`
   - "Alterado" significa: data de modificação diferente da registrada na última análise bem-sucedida daquele arquivo naquela pasta de trabalho, ou arquivo nunca analisado. O registro fica em memória, em um módulo próprio (`src/main/ghdl/compileState.ts`), e é zerado quando a pasta é apagada.
   - se a pasta de trabalho não existir, qualquer modo se comporta como `'all'`.
   - as mensagens `vcom <arquivo>` do Transcript e o resumo final continuam, contando só os arquivos analisados.
3. **Estado no painel de arquivos.** `FileStatus` (em `src/renderer/src/features/project/ProjectPanel.tsx`) ganha `'stale'`, mostrado como `?`. Um arquivo fica `stale` quando é salvo pelo editor depois de compilado, e quando `refresh` do projeto detecta mudança. Para detectar mudanças feitas fora do app, `ProjectFile` (`src/shared/project.ts`) ganha `mtimeMs: number`, preenchido em `src/main/project/files.ts`.
4. **Interface.**
   - menu **Compile**: `Compile Selected`, `Compile Out-of-Date` (`CmdOrCtrl+B` passa a ser este) e `Compile All` (`CmdOrCtrl+Shift+B`); acrescentar ao modelo em `src/shared/menu.ts` e aos valores de `MenuAction`;
   - o botão da barra de ferramentas vira `Compile` (compila o que mudou) com um segundo botão `Compile All`;
   - o menu de contexto do arquivo ganha `Compile` (o menu é nativo, em `src/main/ipc/dialogs.ts`, tipo `FileAction`);
   - `Compile Selected` age sobre o arquivo da aba ativa do editor.
5. **Comando.** `vcom` sem argumento compila o que mudou; `vcom -all` compila tudo; `vcom <arquivo>` compila um arquivo (nome relativo à pasta do projeto). Atualizar `help.ts` e a tabela de comandos do `README.md`.
6. Antes de simular, o app continua compilando sozinho se houver mudança; essa compilação automática passa a usar `'out-of-date'`.

## Premissas

- Recompilar o arquivo alterado e todos os posteriores na ordem é uma regra conservadora: a ordem já põe pacotes antes de entidades e testbenches por último, então uma mudança em pacote recompila tudo, e uma mudança só no testbench recompila só ele.
- O registro em memória se perde ao fechar o app; a primeira compilação depois de abrir é completa.
- Trocar o atalho `CmdOrCtrl+B` para "compilar o que mudou" mantém o gesto habitual com o resultado esperado (projeto atualizado) e menos espera.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 01 · Fase 02 (modelo de menu em `src/shared/menu.ts`).
- Se o Bloco 02 · Fase 03 já foi feito, cada análise deve chamar `bumpCompile` de `src/main/ghdl/buildCache.ts`, para a próxima simulação elaborar de novo.

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/shared/contract.ts`, `src/shared/project.ts`, `src/shared/menu.ts`, `src/main/ghdl/` (`compile.ts`, `compileState.ts` novo), `src/main/project/files.ts`, `src/main/ipc/` (`handlers.ts`, `dialogs.ts`), `src/renderer/src/features/simulation/useSimulation.ts`, `src/renderer/src/features/project/ProjectPanel.tsx`, `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/` (`App.tsx`, `Toolbar.tsx`, `styles.css`), `README.md` (só a tabela de comandos), `tests/`.
- Não mexer: `src/main/ghdl/simulate.ts` (exceto a chamada de `bumpCompile`, se existir), `src/main/ghdl/forceWrapper.ts`, `src/shared/waveform/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa com o GHDL instalado.
- [ ] 2. `tests/main/ghdl.test.ts` tem um teste em que, depois de compilar tudo, uma chamada em modo `'out-of-date'` sem mudanças devolve `compiled` vazio e `ok: true`.
- [ ] 3. O mesmo arquivo tem um teste em que, depois de alterar só o testbench (`counter_tb.vhd`), o modo `'out-of-date'` devolve `compiled` contendo só o testbench.
- [ ] 4. O mesmo arquivo tem um teste em que o modo `'selected'` com um arquivo não apaga os resultados dos outros (a simulação do testbench continua funcionando em seguida).
- [ ] 5. Há teste mostrando que `parseCommand('vcom -all')` e `parseCommand('vcom counter.vhd')` devolvem os modos `all` e `selected`; `help.ts` e o `README.md` citam as três formas.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
