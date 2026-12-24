# Retorno · Bloco 04 · Fase 01

Status: implementada

## O que foi feito

- `src/shared/project.ts`: novo tipo `ArchitectureInfo { name, entity }`; `ProjectFile` ganhou `packages: string[]` e `architectures: ArchitectureInfo[]`.
- `src/shared/vhdl/scan.ts`: `Units` e `EMPTY_UNITS` ganharam `architectures`; `scanUnits` lê `architecture <nome> of <entidade> is` (nomes em minúsculas, comentários ignorados).
- `src/shared/vhdl/classify.ts`: `classifyFiles` preenche `packages` e `architectures` de cada `ProjectFile`.
- `src/renderer/src/features/project/LibraryPanel.tsx` (novo): árvore da biblioteca `work` (entidade → arquiteturas; pacotes; arquitetura cuja entidade não está no projeto aparece como `entidade(arquitetura)`), com o estado de compilação do arquivo de origem. Duplo clique em entidade = Top; em arquitetura ou pacote = abre o arquivo.
- `src/renderer/src/features/project/SimPanel.tsx` (novo): árvore de instâncias com recuo por nível e setas de abrir/fechar; clique define a instância atual; duplo clique acrescenta os sinais da instância à onda.
- `src/renderer/src/features/project/ProjectPanel.tsx`: `ICON` virou `STATUS_ICON` exportado (reusado pela Library). Sem mudança de comportamento.
- `src/renderer/src/features/waveform/scopes.ts`: novas funções puras `currentScope` (instância atual, com queda para a primeira) e `visibleScopes` (esconde o que está sob instância fechada).
- `src/renderer/src/features/waveform/ObjectsPanel.tsx`: sem a árvore de instâncias; recebe `instance` e lista só os sinais dela (filtro e `Add all` mantidos).
- `src/renderer/src/features/waveform/Waveform.tsx`: nova prop `instance`, repassada ao `ObjectsPanel`.
- `src/renderer/src/app/App.tsx`: abas `Project` / `Library` / `sim` no `<aside className="left">` (botões `.side-tab`); `sim` desabilitada sem simulação e selecionada sozinha na primeira simulação carregada depois de abrir o projeto; estado `instance` (não entra na sessão salva) passado ao `SimPanel` e à janela de ondas.
- `src/renderer/src/app/styles.css`: estilos das abas, da Library e da árvore sim; `.left` virou coluna flex com `.side-body` rolável; removida a regra `.objects-tree`, que ficou sem uso.
- `tests/shared/vhdl.test.ts`: testes de arquiteturas em `scanUnits` e de `packages`/`architectures` em `classifyFiles`.
- `tests/renderer/waveform.test.ts`: teste de `currentScope` e `visibleScopes`.
- `tests/ui/side-tabs.ui.mjs` (novo): roteiro de interface da fase.

Decisões tomadas dentro do pedido (para o verificador conferir):

- "Selecionada sozinha quando uma simulação termina pela primeira vez": vale uma vez por projeto aberto (abrir outro projeto rearma). Abrir um `.vcd` também conta como simulação carregada.
- Com a aba `sim` escolhida e a simulação descartada (Restart, troca de Top), o painel mostra `Project` até haver simulação de novo.
- Duplo clique numa entidade que já é o Top não faz nada (o seletor Top também não dispara ao escolher o mesmo valor).
- Duplo clique numa instância acrescenta os sinais declarados diretamente nela (mesmo comportamento que a árvore antiga do Objects tinha).

## Documentação de código

- Documentados: `LibraryPanel.tsx`, `SimPanel.tsx`, `ObjectsPanel.tsx` (cabeçalho e componente), `scopes.ts` (cabeçalho e funções novas), `scan.ts` (`scanUnits`), `project.ts` (`ArchitectureInfo`, campos novos), `ProjectPanel.tsx` (`STATUS_ICON`), `Waveform.tsx` (prop `instance`), `App.tsx` (estado e funções novas), `tests/ui/side-tabs.ui.mjs` (cabeçalho).
- Exceções: nenhuma.

## Estruturas de dados

- Estrutura: `ArchitectureInfo` (`src/shared/project.ts`) · Chaves: `name`, `entity` (minúsculas) · Valores controlados: nenhum · Origem única de: par arquitetura/entidade; `scan.ts` importa este tipo em vez de declarar outro.
- Estrutura: `ProjectFile` (`src/shared/project.ts`) · Chaves novas: `packages: string[]`, `architectures: ArchitectureInfo[]` · Origem única: `scanUnits`, copiado por `classifyFiles`; viaja pelo `listProject` já existente (contrato de IPC não alterado).
- Estrutura: `Units` (`src/shared/vhdl/scan.ts`) · Chave nova: `architectures`.
- Estado de tela (não gravado): `instance: string` em `App.tsx` = chave de escopo (`scopeKey`, ex.: `counter_tb/dut`); `''` = primeira instância. `SideTab = 'project' | 'library' | 'sim'` (conjunto declarado em `SIDE_TABS`).
- A árvore da Library é derivada de `ProjectFile[]` + mapa `status` de `useSimulation`; nada é guardado.

## Bateria de testes

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` saída 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 27 passed (27)`, `Tests 199 passed (199)`, `test exit=0` |
| 2 | `vhdl.test.ts` cobre arquiteturas em `scanUnits` | passou | `npm test` → `tests/shared/vhdl.test.ts (7 tests)` ✓; teste `finds architectures with the entity they implement` (caso `architecture rtl of counter is` → `{ name: 'rtl', entity: 'counter' }` e arquivo com duas arquiteturas da mesma entidade) |
| 3 | Teste de `classifyFiles` preenchendo `packages` e `architectures` | passou | mesmo arquivo, teste `fills the packages and architectures of each file` ✓ |
| 4 | `LibraryPanel.tsx` e `SimPanel.tsx` existem; `ObjectsPanel.tsx` sem árvore | passou | `git status --short` → `?? src/renderer/src/features/project/LibraryPanel.tsx`, `?? .../SimPanel.tsx`; no roteiro `side-tabs`, `"objectsHasTree":false` (nenhum `.tree-item` dentro de `.objects`) |
| 5 | Smoke devolve `smoke js => 3` | passou | `npm run test:ui` fez o build; depois o comando do checklist com duas trocas pedidas pelo perfil: `VHDLSIM_PROJECT` = cópia temporária de `examples/counter` e execução em tela virtual (`xvfb-run … npx electron . --no-sandbox --ozone-platform=x11`) → `smoke js => 3`, saída 0 |
| 6 | Roteiro novo em `tests/ui/`; `npm run test:ui` passa; captura no retorno | passou | `npm run test:ui` → `ui-test: all 15 passed`, saída 0; roteiro novo `side-tabs` → `ok side-tabs {"before":{"tabs":["Project","Library","sim"],"active":"Project","simDisabled":true},"library":["entity:counter:none","architecture:rtl:none","entity:counter_tb:none","architecture:sim:none"],"instances":["▾counter_tb","dut"],"objectsHasTree":false,"topObjects":["clk","rst","en","count","tc","done"],"childObjects":["clk","rst","en","count","tc","cnt"],"added":6,"collapsed":1,"compiled":["entity:counter:ok","architecture:rtl:ok","entity:counter_tb:ok","architecture:sim:ok"]}` · captura: `out/ui-shots/side-tabs.png` |

Captura do roteiro (`out/` é ignorado pelo git; o arquivo é regerado por `npm run test:ui -- side-tabs`):

![side-tabs](../../../../out/ui-shots/side-tabs.png)

Na captura: abas `Project`, `Library`, `sim` com `sim` ativa; árvore `counter_tb` → `dut` com `dut` selecionada; Objects sem árvore, listando `clk, rst, en, count, tc, cnt` (sinais de `dut`); onda com os 6 sinais do topo mais os 6 de `dut`.

Fumaça: `tests/architecture.test.ts` (regra de camadas) → `8 passed`. Nenhum processo ficou aberto (o Electron fecha sozinho; o diretório temporário do smoke foi removido).

Não testado aqui: duplo clique em entidade da Library trocando o Top e duplo clique em pacote/arquitetura abrindo o editor (implementados, sem roteiro; o projeto de exemplo não tem pacote).

## Pendências / dúvidas

- A fase declara dependência de "Bloco 06 · Fase 02". Não li a verificação dela (isolamento); segui porque `tests/ui/`, `scripts/ui-test.mjs` e `npm run test:ui` existem e funcionam no repositório.
- Manual de uso: o painel lateral mudou (abas novas, instâncias saíram do Objects). `src/renderer/src` está em `usuario.cobre`; fica para a `documentador-manual`.
- `docs/arquitetura.md` pode citar o Objects como "sim + Objects combinados"; não conferido nem alterado (fora do escopo).
- `buildScopes` (existente, não alterado) ordena por chave de texto e filtra com `startsWith` sem separador; em hierarquias com nomes que são prefixo um do outro (`a` e `ab`) a ordem da árvore pode intercalar. Não aparece no exemplo; anotado, não corrigido.
- Durante o trabalho, uma primeira tentativa de editar por script Python no shell do Windows travou sem alterar nenhum arquivo; o processo foi encerrado e as edições foram refeitas pelas ferramentas de edição.
