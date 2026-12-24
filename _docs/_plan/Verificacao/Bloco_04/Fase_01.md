# Verificação · Bloco 04 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 19 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil, em 2026-12-24.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `npm run typecheck` saída 0 e `npm test` passa | OK | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 27 passed (27)`, `Tests 199 passed (199)`, `test exit=0` (GHDL presente: testes de integração rodaram) |
| 2 | Critério 2: `vhdl.test.ts` cobre `{ name: 'rtl', entity: 'counter' }` e duas arquiteturas da mesma entidade | OK | `tests/shared/vhdl.test.ts:40-50` (caso exato do pedido + arquivo com `rtl` e `behav` de `counter`, comentário ignorado); `tests/shared/vhdl.test.ts (7 tests)` ✓ |
| 3 | Critério 3: teste de `classifyFiles` preenchendo `packages` e `architectures` | OK | `tests/shared/vhdl.test.ts:81-90` (4 arquivos conferidos, incluindo pacote e arquivo quebrado) ✓ |
| 4 | Critério 4: `LibraryPanel.tsx` e `SimPanel.tsx` existem em `features/project/`; `ObjectsPanel.tsx` sem árvore de instâncias | OK | `git status` → `?? .../project/LibraryPanel.tsx`, `?? .../project/SimPanel.tsx`; `ObjectsPanel.tsx` não tem mais `tree-item`/`objects-tree`/`Instances` (grep sem resultado; diff remove o bloco); roteiro: `"objectsHasTree":false` |
| 5 | Critério 5: smoke devolve `smoke js => 3` | OK | após `npm run build` (feito pelo `test:ui`), comando do checklist com cópia temporária de `examples/counter` e `xvfb-run -a npx electron . --no-sandbox --ozone-platform=x11` (trocas exigidas pelo perfil) → `smoke js => 3`, `smoke exit=0` |
| 6 | Critério 6: roteiro novo em `tests/ui/`; `npm run test:ui` passa; captura no retorno | OK | `tests/ui/side-tabs.ui.mjs` (novo); `npm run test:ui` → `ui-test: all 15 passed`, saída 0; `out/ui-shots/side-tabs.png` regerado (99247 bytes) e aberto: abas Project/Library/sim com `sim` ativa, árvore `counter_tb` → `dut`, Objects sem árvore; o retorno referencia a captura |
| 7 | Pedido 1: abas no `<aside className="left">`; `sim` desabilitada sem simulação; selecionada sozinha na primeira simulação | OK | `App.tsx:557-569` (botões `.side-tab`, `disabled={t.id === 'sim' && !sim.vcd}`), `App.tsx:78-86` (efeito com `simTabShown`); roteiro: `"simDisabled":true`, depois de `run -all` a aba ativa vira `sim` |
| 8 | Pedido 2: `scanUnits` devolve `architectures` | OK | `src/shared/vhdl/scan.ts:16,57-60,65` |
| 9 | Pedido 2: `ProjectFile` ganha `packages` e `architectures`, preenchidos em `classify.ts` | OK | `src/shared/project.ts:23-27,36-38`; `src/shared/vhdl/classify.ts:23` |
| 10 | Pedido 2: Library como árvore (entidade → arquiteturas; pacotes) com estado de compilação vindo de `status` | OK | `LibraryPanel.tsx:28-63`, `App.tsx:588` (`status={sim.status}`); roteiro: `entity:counter:none, architecture:rtl:none, …` antes e `…:ok` depois de compilar |
| 11 | Pedido 2: duplo clique em entidade define o Top; em pacote/arquitetura abre o arquivo | NÃO VERIFICÁVEL | código presente (`LibraryPanel.tsx:52,59,63`; `App.tsx:134-138` chama `selectTop`), mas nenhum roteiro ou teste exercita; o próprio retorno declara "não testado". Só leitura de código, sem execução |
| 12 | Pedido 3: aba sim com árvore de `buildScopes`, recuo por nível e setas | OK | `SimPanel.tsx:20-60`; roteiro: `"instances":["▾counter_tb","dut"]`, `"collapsed":1` e reabre |
| 13 | Pedido 3: selecionar define a instância atual, guardada em `App.tsx` e passada à janela de ondas | OK | `App.tsx:76,590,634`; `Waveform.tsx:494`; roteiro: `topObjects` (…`done`) ≠ `childObjects` (…`cnt`) depois do clique em `dut` |
| 14 | Pedido 3: duplo clique acrescenta os sinais da instância à onda | OK | `SimPanel.tsx:42`, `App.tsx:141-144`; roteiro: `"added":6` = 6 sinais de `dut`; captura mostra 12 linhas na onda |
| 15 | Pedido 4: Objects mostra só os sinais da instância atual, com filtro e `Add all` | OK | `ObjectsPanel.tsx:19-28` (`currentScope(scopes, instance)`); captura: título `OBJECTS`, `Add all`, `Filter...` |
| 16 | Premissa: instância atual não entra na sessão salva | OK | `instance` é `useState` local em `App.tsx:76`; nenhum uso em `features/simulation/useSession.ts` nem em `session.ts` (grep) |
| 17 | Escopo: só arquivos permitidos; `src/main/ghdl/`, contrato de IPC e sessão intactos | OK | `git status --short` → 11 modificados + 3 novos, todos na lista "Pode mexer"; nada em `src/main/`, `src/shared/contract.ts`, `session.ts` |
| 18 | Regra de camadas (features não importam de `app/`) | OK | `tests/architecture.test.ts (8 tests)` ✓; grep de `from '…app/` em `features/` sem resultado |
| 19 | Retorno: `scopes.ts` ganhou `currentScope` e `visibleScopes`, com teste | OK | `scopes.ts:27-38`; `tests/renderer/waveform.test.ts:245-257` ✓ |
| 20 | Retorno: `ICON` virou `STATUS_ICON` exportado; `.objects-tree` removida do CSS | OK | diff de `ProjectPanel.tsx` (linhas 22-23, 78) e de `styles.css`; grep de `objects-tree` em `src/` sem resultado |
| 21 | Documentação de código (públicos novos com docstring; sem código comentado) | OK | cabeçalho e JSDoc em `LibraryPanel.tsx:1-5,26`, `SimPanel.tsx:1-5,18`, `ObjectsPanel.tsx:1-4,17`, `scopes.ts:27-30,35`, `scan.ts:46`, `project.ts:22`, `ProjectPanel.tsx:22`, `Waveform.tsx:61`, `App.tsx:40,75,77,133,140` |
| 22 | Decisões do retorno: `sim` selecionada sozinha uma vez por projeto aberto (rearma ao abrir outro); com `sim` escolhida e simulação descartada mostra `Project` | NÃO VERIFICÁVEL | código coerente (`App.tsx:86,102-103`), mas nenhum roteiro cobre Restart, troca de Top ou segundo projeto; interpretações do implementador sobre "pela primeira vez", a confirmar com o usuário |

## Falhas e lacunas

- Nenhuma FALHA em critério de aceite.
- Lacuna de teste (item 11): os duplos cliques da Library (definir Top; abrir arquivo de pacote/arquitetura) fazem parte do pedido e não têm roteiro nem teste. `examples/counter` não tem pacote, então a linha de pacote da Library nunca foi desenhada em execução.
- Observação (não é falha da fase): `LibraryPanel` monta os grupos por nome de entidade (`LibraryPanel.tsx:60`); se dois arquivos declararem a mesma entidade, cada uma lista todas as arquiteturas daquele nome e as chaves React das arquiteturas se repetem. Caso fora do exemplo e do pedido.
- Observação já anotada no retorno: `buildScopes` filtra com `startsWith` sem separador (`scopes.ts:23`); código anterior, não alterado nesta fase.
- Pendência para o fim do bloco: manual de uso (`src/renderer/src` está em `usuario.cobre`) ainda descreve o painel antigo; é da `documentador-manual`.

## Não verificado

- Item 11: duplo clique na Library (Top e abrir arquivo). Motivo: não há roteiro de interface nem teste unitário; conferido só por leitura.
- Item 22: comportamento da aba `sim` depois de Restart, troca de Top e abertura de outro projeto. Motivo: nenhum roteiro cobre; é decisão de interpretação do implementador.
- Abrir um `.vcd` contando como "simulação carregada": decorre de `sim.vcd` (`App.tsx:81`), não exercitado.
