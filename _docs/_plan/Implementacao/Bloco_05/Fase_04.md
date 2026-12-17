# Bloco 05 · Fase 04: Exportar para o vibesim pela interface (modo fiel)

Status: pendente

## Pedido

As fases anteriores deste bloco criaram, em `src/shared/vsim/`:

- `translateVhdl(sources: { path, text }[], top: string): { project: VsimProject | null; problems: { path, line, message }[] }`;
- `writeVsim(project: VsimProject): string`, que devolve o texto do arquivo `.vsim` (lança `Error` se o circuito for inconsistente).

Ligar isso à interface do app, para o usuário exportar uma entidade do projeto aberto para um arquivo `.vsim` que o vibesim abre.

A exportação terá dois modos, escolhidos pelo usuário a cada exportação. Esta fase entrega a interface completa com o primeiro modo (**fiel**); o segundo (**sintetizado**) entra nas fases 05 e 06 deste bloco, e a interface já fica preparada para ele.

Fazer:

1. **Modos como lista.** Em `src/renderer/src/features/export/modes.ts` (pasta nova), um registro de modos de exportação. Cada modo tem `id`, `label`, `description` (uma frase para o usuário) e a função que produz `{ project, problems }`. Nesta fase há um modo:
   - `id: 'faithful'`, `label: 'Faithful'`, `description: 'Mirrors your code: same signal names, one block per entity. Refuses behavioural VHDL (case, generate, combinational processes).'`
2. **Ação de exportar** (`useVsimExport` na mesma pasta), que recebe a pasta do projeto, a lista de arquivos (`ProjectFile[]`), o modo e a função de log do Transcript:
   - lê o texto de cada arquivo do projeto com `api.readFile`;
   - chama a função do modo e, sem problemas, `writeVsim`;
   - com problemas: escreve cada um no Transcript no formato `<caminho>:<linha>:1: <mensagem>` (o Transcript já torna clicáveis as linhas nesse formato), seguido de `Export to vibesim (<label do modo>) failed: <n> unsupported construct(s).`, e não grava nada;
   - sem problemas: abre o diálogo de salvar e, ao gravar, escreve no Transcript `Exported <entidade> to <caminho> (<label do modo> mode)` e a contagem de circuitos e componentes.
3. **Diálogo de exportação** (`ExportDialog.tsx`, na mesma pasta), aberto pelo item de menu:
   - **Entity**: lista das entidades do projeto que têm portas (campo `hasPorts` de `EntityInfo`). Marcada por padrão: a entidade instanciada pelo Top atual, se o Top for um testbench; senão o próprio Top, se tiver portas; senão a primeira da lista.
   - **Mode**: um botão de opção por modo do registro, cada um com o `label` em destaque e a `description` logo abaixo. O último modo usado fica marcado na vez seguinte (guardar em `localStorage`).
   - botões `Export…` e `Cancel`.
4. **Diálogo de salvar.** Método `saveTextDialog(defaultName, content, extensions): Promise<string | null>` no contrato (`src/shared/contract.ts`, `src/main/ipc/handlers.ts`, `src/main/ipc/dialogs.ts`): diálogo nativo com filtro `*.vsim`, grava o arquivo e devolve o caminho. Se o método já existir (criado no Bloco 03 · Fase 07), reutilizar, acrescentando o parâmetro de extensões se faltar. Nome sugerido: `<entidade>.vsim`, na pasta do projeto.
5. **Menu.** Item **File → Export to vibesim (.vsim)…** em `src/shared/menu.ts`, com o valor novo `export-vsim` em `MenuAction`; desabilitado sem projeto aberto.
6. **Comando do Transcript.** `export vsim [-faithful] [<entidade>] [<arquivo>]` em `src/renderer/src/features/transcript/commands.ts`: sem opção de modo, usa o último modo usado; sem entidade, usa a regra de escolha padrão do item 3, sem abrir o diálogo; com `<arquivo>` (relativo à pasta do projeto), grava direto com `api.writeFile`, sem diálogo de salvar. O analisador do comando aceita qualquer `-<id de modo>` registrado. Atualizar `help.ts` e a tabela de comandos do `README.md`.
7. **README.** Acrescentar à lista de recursos do `README.md` uma linha sobre a exportação e, em "Limitações", uma linha resumindo o que o modo fiel aceita (lógica combinacional, instâncias, registradores em molde fixo, soma, subtração e comparações).

## Premissas

- Decisão do usuário (2026-12-10): ao pedir a exportação, o usuário escolhe entre dois modos e a diferença entre eles tem de ficar clara na tela. Por isso o modo é uma escolha explícita no diálogo, com descrição, e aparece nas mensagens do Transcript.
- O registro de modos existe para a Fase 06 só acrescentar o segundo modo, sem refazer o diálogo nem o comando.
- A tradução do modo fiel roda no renderer porque é código puro de `src/shared/`; o main só mostra o diálogo e grava o arquivo.
- Os arquivos são lidos do disco, não das abas do editor: antes de exportar, as abas com alterações são salvas, como já acontece antes de compilar (`saveEditors` em `App.tsx`).
- Não se abre o vibesim automaticamente: o pedido é exportar o arquivo.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 05 · Fase 02 (a Fase 03 amplia o que é aceito, mas não muda a interface).
- Bloco 01 · Fase 02 (modelo de menu em `src/shared/menu.ts`).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/export/` (novo), `src/shared/contract.ts`, `src/shared/menu.ts`, `src/main/ipc/` (`handlers.ts`, `dialogs.ts`), `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/` (`App.tsx`, `styles.css`), `README.md` (lista de recursos, limitações e tabela de comandos), `tests/renderer/`.
- Não mexer: `src/shared/vsim/` (só usar), `src/main/ghdl/`, sessão salva.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Há teste da regra de escolha padrão da entidade (função pura): Top testbench que instancia `counter` devolve `counter`; Top com portas devolve o próprio Top.
- [ ] 3. Há teste de `parseCommand` para `export vsim`, `export vsim counter`, `export vsim -faithful counter out/counter.vsim`, e para um modo inexistente (`export vsim -xyz`), que devolve erro.
- [ ] 4. `src/shared/menu.ts` tem o item `Export to vibesim (.vsim)…` com a ação `export-vsim`; `ExportDialog.tsx` desenha um botão de opção por modo do registro, com `label` e `description`.
- [ ] 5. O smoke abaixo imprime `smoke js => true` e o arquivo `examples/counter/out.vsim` passa a existir, começando com `vsim 1` (ou, se o contador de exemplo não couber no subconjunto, o Transcript mostra `Export to vibesim (Faithful) failed` com ao menos uma linha `counter.vhd:<n>:1:` e o arquivo não é criado):
  `npm run build && VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_CMDS="export vsim -faithful counter out.vsim" VHDLSIM_SMOKE_WAIT=3000 VHDLSIM_SMOKE_JS='[...document.querySelectorAll(".tl")].some(e => /Exported counter|Export to vibesim \(Faithful\) failed/.test(e.textContent))' npx electron . --no-sandbox`
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
