# Bloco 02 · Fase 03: Não elaborar de novo quando nada mudou

Status: pendente

## Pedido

Cada `run` chama `simulate` em `src/main/ghdl/simulate.ts`, que sempre:

1. se houver comandos `force`, grava e analisa o testbench gerado (`ghdl -a`);
2. elabora o projeto (`ghdl -e -o <top>.sim`), o que inclui a ligação do executável;
3. executa `<top>.sim` do zero até o novo tempo.

O passo 3 é necessário (o GHDL não continua uma simulação). Os passos 1 e 2 se repetem mesmo quando o usuário só pediu mais tempo de simulação. Pular 1 e 2 quando o resultado seria o mesmo.

Fazer:

1. Criar `src/main/ghdl/buildCache.ts` com um registro em memória por pasta de trabalho (`workDir(projectDir, std)`):
   - `bumpCompile(wd)`: chamado por `compileFiles` (em `compile.ts`) a cada compilação, muda o carimbo da pasta;
   - `elaborationKey(wd, unit, wrapperSrc)`: devolve uma chave formada pelo carimbo, pelo nome da unidade elaborada e pelo texto do testbench de force (ou vazio);
   - `isElaborated(wd, key)` / `markElaborated(wd, key)`.
2. Em `simulate.ts`: se `isElaborated` for verdadeiro **e** o executável `<top>.sim` existir, pular a análise do testbench de force e a elaboração; caso contrário, fazer como hoje e chamar `markElaborated` depois de uma elaboração bem-sucedida.
3. As mensagens do Transcript (`vsim work.<top>`, `run …`) continuam iguais.

## Premissas

- Registro em memória, não em disco: ao reabrir o app a primeira simulação elabora de novo, o que é seguro e simples.
- `compileFiles` já apaga e recria a pasta de trabalho, então mudar o carimbo ali invalida tudo o que dependia da compilação anterior.
- Trocar de padrão VHDL muda a pasta de trabalho (`work-08` / `work-93c`), logo a chave é por pasta.
- Mudar qualquer `force` muda o texto do testbench gerado e, portanto, a chave.

## Depende de

- nada

## Escopo

- Pode mexer: `src/main/ghdl/buildCache.ts` (novo), `src/main/ghdl/simulate.ts`, `src/main/ghdl/compile.ts`, `tests/main/ghdl.test.ts`, `tests/main/`.
- Não mexer: `src/main/ghdl/forceWrapper.ts`, `src/main/ghdl/process.ts`, `src/shared/`, `src/renderer/`, contrato de IPC.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa com o GHDL instalado (os testes de integração não são pulados).
- [ ] 2. `tests/main/ghdl.test.ts` tem um teste em que duas chamadas seguidas de `simulate` para o mesmo top, com tempos de parada diferentes, deixam a data de modificação de `<top>.sim` inalterada na segunda chamada, e as duas devolvem `ok: true`.
- [ ] 3. O mesmo arquivo tem um teste em que, depois de uma nova chamada de `compileFiles`, a chamada seguinte de `simulate` altera a data de modificação de `<top>.sim`.
- [ ] 4. Existe teste (unitário, sem GHDL) mostrando que `elaborationKey` muda quando o texto do testbench de force muda e quando `bumpCompile` é chamado.
