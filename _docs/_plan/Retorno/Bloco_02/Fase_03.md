# Retorno · Bloco 02 · Fase 03

Status: implementada

## O que foi feito
- `src/main/ghdl/buildCache.ts` (novo): registro em memória por pasta de trabalho, com `bumpCompile`, `elaborationKey`, `isElaborated` e `markElaborated`.
- `src/main/ghdl/compile.ts`: `compileFiles` chama `bumpCompile(wd)` logo depois de apagar e recriar a pasta de trabalho.
- `src/main/ghdl/simulate.ts`: calcula a chave da elaboração; se `isElaborated(wd, key)` e `<top>.sim` existe, pula a análise do testbench de force e a elaboração. Caso contrário faz como antes e chama `markElaborated` depois da elaboração bem-sucedida. As mensagens `vsim work.<top>` e `run …` não mudaram.
- `tests/main/ghdl.test.ts`: dois testes de integração novos (itens 2 e 3 do checklist).
- `tests/main/buildCache.test.ts` (novo): testes unitários do registro, sem GHDL (item 4).

Efeito colateral esperado: com a medição de tempo ligada (`PERF_ENV`), a linha `perf:` de uma simulação que reaproveita o executável traz só `run … ms` (sem `elaborate`), porque o passo não aconteceu.

## Documentação de código
- `src/main/ghdl/buildCache.ts` (cabeçalho de módulo e JSDoc nas quatro funções exportadas), `src/main/ghdl/simulate.ts` (JSDoc de `simulate` e comentário do porquê do atalho), `src/main/ghdl/compile.ts` (comentário do porquê do `bumpCompile`) · exceções: nenhuma

## Estruturas de dados
- Estrutura: `compileStamps` em `src/main/ghdl/buildCache.ts` (`Map<string, number>`, só em memória) · Chaves: caminho da pasta de trabalho (`workDir(projectDir, std)`) · Valores controlados: carimbo inteiro vindo de um contador único do módulo, nunca repetido; pasta ainda não compilada na sessão vale `0` · Origem única de: "qual compilação está na pasta".
- Estrutura: `elaboratedKeys` em `src/main/ghdl/buildCache.ts` (`Map<string, string>`, só em memória) · Chaves: caminho da pasta de trabalho · Valores controlados: a chave da **última** elaboração bem-sucedida da pasta (uma por pasta; a nova substitui a anterior) · Origem única de: "o que está elaborado na pasta".
- Chave de elaboração (texto, não gravado em disco): `<carimbo>\0<unidade>\0<texto do testbench de force ou vazio>`, montada só por `elaborationKey`.

## Bateria de testes (um item por linha do checklist)

Comandos rodados dentro do Ubuntu (WSL), com `ghdl` em `/usr/bin/ghdl`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa com o GHDL instalado, sem pular integração | passou | `npm run typecheck` → `typecheck exit=0` · `npm test` → `Test Files 18 passed (18)`, `Tests 101 passed (101)`, `test exit=0`; nenhum teste marcado como pulado (`GHDL integration (7)`, `force integration (GHDL) (1)` e `project template (1)` executaram) |
| 2 | Teste com duas chamadas de `simulate` para o mesmo top, tempos diferentes, data de `<top>.sim` inalterada na segunda, as duas `ok: true` | passou | `npx vitest run tests/main/ghdl.test.ts --reporter=verbose` → `✓ GHDL integration > does not elaborate again when only the stop time changes 4ms` |
| 3 | Teste em que, depois de novo `compileFiles`, o `simulate` seguinte altera a data de `<top>.sim` | passou | mesmo comando → `✓ GHDL integration > elaborates again after a new compilation 315ms` |
| 4 | Teste unitário, sem GHDL: `elaborationKey` muda com o texto do testbench de force e com `bumpCompile` | passou | `npx vitest run tests/main/buildCache.test.ts --reporter=verbose` → `✓ changes the key when the force testbench text changes`, `✓ changes the key of a work directory when bumpCompile is called for it` (5 de 5 testes do arquivo passaram) |

Fumaça: os testes de integração existentes (`force.test.ts`, `templates.test.ts`, demais casos de `ghdl.test.ts`) continuam passando, o que cobre compilar, elaborar e simular com e sem force. O app (`npm run dev`) não foi iniciado: não testado, a fase não toca a interface nem o IPC.

## Pendências / dúvidas
- No teste do item 2, a primeira das duas chamadas de `simulate` já reaproveita o executável elaborado por um teste anterior do mesmo `describe` (os testes compartilham a pasta). O critério (data inalterada na segunda chamada, as duas `ok: true`) é cumprido; o caso "primeira elabora, segunda não" fica coberto em conjunto com o teste do item 3.
- O caminho com `force` reaproveitando o executável (mesmo texto de testbench em duas chamadas) não tem teste de integração próprio; só a chave é testada (item 4). Não estava no checklist.
- Se uma elaboração falhar depois de outra bem-sucedida na mesma pasta, o registro continua apontando para a elaboração anterior. Isso só causa problema se o GHDL deixar um `<top>.sim` corrompido ao falhar, o que não foi observado nem testado. Limpar o registro antes de elaborar pediria uma função a mais em `buildCache.ts`, fora da lista do pedido.
- A linha `perf:` passa a omitir `elaborate` quando o passo é pulado (ver "O que foi feito"); quem lê essas linhas em outra fase deve contar com isso.
