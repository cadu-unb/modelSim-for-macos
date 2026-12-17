# Bloco 04 · Fase 01: Abas laterais Project, Library e sim

Status: pendente

## Pedido

No ModelSim, o painel lateral tem abas: **Project** (arquivos), **Library** (unidades compiladas na biblioteca `work`) e **sim** (hierarquia de instâncias do projeto simulado). Aqui o painel lateral só mostra os arquivos (`src/renderer/src/features/project/ProjectPanel.tsx`), e a hierarquia de instâncias fica escondida dentro da janela de ondas (`src/renderer/src/features/waveform/ObjectsPanel.tsx`, parte de cima).

Fazer:

1. **Abas** no painel lateral (`<aside className="left">` em `src/renderer/src/app/App.tsx`): `Project`, `Library`, `sim`. A aba `sim` fica desabilitada enquanto não há simulação carregada e é selecionada sozinha quando uma simulação termina pela primeira vez.
2. **Library.** Mostra a biblioteca `work` como árvore: cada entidade com suas arquiteturas embaixo, e os pacotes. Para isso:
   - `scanUnits` em `src/shared/vhdl/scan.ts` passa a devolver também `architectures: { name, entity }[]` (de `architecture <nome> of <entidade> is`);
   - `ProjectFile` em `src/shared/project.ts` ganha `packages: string[]` e `architectures: { name, entity }[]`, preenchidos em `src/shared/vhdl/classify.ts`;
   - cada unidade mostra o estado de compilação do arquivo de origem (compilado, com erro, não compilado), usando o mapa de estado que `useSimulation` já mantém (`status`);
   - duplo clique em uma entidade a define como Top (mesma ação do seletor Top); duplo clique em um pacote ou arquitetura abre o arquivo no editor.
3. **sim.** Mostra a árvore de instâncias da simulação carregada (a mesma informação de `buildScopes` em `src/renderer/src/features/waveform/scopes.ts`), com recuo por nível e setas para abrir e fechar. Selecionar uma instância define a "instância atual", guardada em `App.tsx` e passada à janela de ondas. Duplo clique acrescenta todos os sinais da instância à onda.
4. **Objects.** O painel Objects da janela de ondas deixa de ter a árvore de instâncias: mostra só os sinais da instância atual, com o filtro e o botão `Add all` que já existem.

## Premissas

- A aba Library é derivada da leitura dos arquivos e do estado de compilação, não da leitura dos arquivos internos do GHDL: é suficiente para o que o usuário vê e não depende do formato da biblioteca.
- Só existe a biblioteca `work`; bibliotecas adicionais ficam fora deste plano.
- A instância atual é estado de tela e não entra na sessão salva.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/shared/vhdl/` (`scan.ts`, `classify.ts`), `src/shared/project.ts`, `src/renderer/src/features/project/` (`ProjectPanel.tsx`, `LibraryPanel.tsx` novo, `SimPanel.tsx` novo), `src/renderer/src/features/waveform/` (`ObjectsPanel.tsx`, `Waveform.tsx`, `scopes.ts`), `src/renderer/src/app/` (`App.tsx`, `styles.css`), `tests/shared/`, `tests/renderer/`.
- Não mexer: `src/main/ghdl/`, contrato de IPC (os campos novos de `ProjectFile` viajam pelo método `listProject` que já existe), sessão salva.
- Atenção à regra de camadas (`tests/architecture.test.ts`): código em `features/` não importa de `renderer/src/app/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `tests/shared/vhdl.test.ts` cobre: `scanUnits` devolve `{ name: 'rtl', entity: 'counter' }` para `architecture rtl of counter is`; um arquivo com duas arquiteturas da mesma entidade devolve as duas.
- [ ] 3. Há teste mostrando que `classifyFiles` preenche `packages` e `architectures` em cada `ProjectFile`.
- [ ] 4. `LibraryPanel.tsx` e `SimPanel.tsx` existem em `src/renderer/src/features/project/`, e `ObjectsPanel.tsx` não desenha mais a árvore de instâncias.
- [ ] 5. No smoke (`npm run build` e depois `VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_WAIT=4000 VHDLSIM_SMOKE_JS='document.querySelectorAll(".left .side-tab").length' npx electron . --no-sandbox`), a saída é `smoke js => 3`.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
