# Bloco 02 · Fase 01: Medir onde o tempo é gasto

Status: pendente

## Pedido

O usuário relata que o app "não está fluido". Antes de otimizar, medir. Acrescentar medição de tempo, desligada por padrão, e registrar os números do projeto de exemplo.

Fazer:

1. **Chave.** A variável de ambiente `VHDLSIM_PERF=1` liga a medição. `WindowInfo` (em `src/shared/contract.ts`, devolvido por `api.windowInfo()`) ganha o campo `perf: boolean`.
2. **Main.** Em `src/main/ghdl/simulate.ts` e `src/main/ghdl/compile.ts`, medir a duração de cada etapa e, com a medição ligada, enviar uma linha ao Transcript pelo `log` já recebido como parâmetro (tipo `'info'`):
   - compilação: `perf: compile <ms> ms (<n> files)`;
   - simulação: `perf: analyse-wrapper <ms> ms · elaborate <ms> ms · run <ms> ms`.
3. **Renderer.** Criar `src/renderer/src/services/perf.ts` com `perfEnabled()`, `time(label, fn)` e `timeAsync(label, fn)`. Com a medição ligada, `loadVcd` em `src/renderer/src/features/simulation/useSimulation.ts` registra no Transcript `perf: read <ms> ms · parse <ms> ms (<bytes> bytes, <n> signals)`, e a primeira pintura depois de carregar registra `perf: first-draw <ms> ms`.
4. **Arrasto do cursor.** Com a medição ligada, `Waveform.tsx` conta quantas vezes o componente renderiza e quanto dura cada chamada de `drawWaves`; ao soltar o mouse depois de arrastar o cursor, registra `perf: drag <n> moves · <r> renders · draw avg <ms> ms · max <ms> ms`.
5. **Placa de vídeo.** No WSL2, o Mesa pode cair no OpenGL por software (`llvmpipe`), o que deixa qualquer janela lenta. Com a medição ligada, o main registra no Transcript, ao abrir, `perf: gpu <renderizador> · compositing <estado>`, usando `app.getGPUInfo('basic')` e `app.getGPUFeatureStatus()`.
6. **Relatório.** Rodar com `examples/counter` e anotar no arquivo de retorno desta fase:
   - uma tabela com os números de: compile, analyse-wrapper (se houver force), elaborate, run, read, parse, first-draw, para `run 1 us` e para `run 10 ms`;
   - a linha `perf: gpu …` e a linha `perf: drag …` em duas situações: ambiente padrão e com `GALLIUM_DRIVER=d3d12` exportado antes de abrir o app.

## Premissas

- A medição fica no código, desligada por padrão: custa quase nada e serve para conferir as fases seguintes deste bloco.
- As linhas vão para o Transcript, que já é o canal de mensagens do app; não se cria painel novo.
- Com a medição desligada, nenhuma linha `perf:` aparece e nenhum contador é atualizado.
- A comparação com `GALLIUM_DRIVER=d3d12` vem do fork do vibesim (branch `wsl2-fixes`, `docs/WSL.md`): lá a janela travava com OpenGL por software e a variável, que faz o Mesa usar a placa de vídeo do Windows, baixou o uso de CPU de cerca de 650% para cerca de 38%. Aqui é só medição; se a diferença se confirmar, a orientação entra no README pelo planejador, em fase própria.

## Depende de

- Bloco 01 · Fase 01 (`windowInfo`).

## Escopo

- Pode mexer: `src/shared/contract.ts`, `src/main/ipc/handlers.ts`, `src/main/index.ts` (só a linha de GPU), `src/main/ghdl/simulate.ts`, `src/main/ghdl/compile.ts`, `src/renderer/src/services/perf.ts` (novo), `src/renderer/src/features/simulation/useSimulation.ts`, `src/renderer/src/features/waveform/Waveform.tsx`, `tests/`.
- Não mexer: comportamento de compilação e simulação (só medir), `src/renderer/src/app/`, `package.json`.

## Como conferir a interface (smoke)

```bash
npm run build
VHDLSIM_PERF=1 VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_WAIT=4000 \
VHDLSIM_SMOKE_JS='[...document.querySelectorAll(".tl")].map(e => e.textContent).filter(t => t.includes("perf:")).join(" | ")' \
npx electron . --no-sandbox
```

Sem `VHDLSIM_SMOKE_CMDS`, o smoke dispara Run -All no projeto.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. O comando de smoke acima imprime `smoke js =>` seguido de texto que contém `perf: compile`, `elaborate`, `run`, `read` e `parse`.
- [ ] 3. O mesmo comando sem `VHDLSIM_PERF=1` imprime `smoke js =>` com texto vazio.
- [ ] 4. O arquivo de retorno desta fase traz a tabela de tempos para `run 1 us` e `run 10 ms` em `examples/counter`.
- [ ] 5. O arquivo de retorno traz as linhas `perf: gpu …` e `perf: drag …` medidas no ambiente padrão e com `GALLIUM_DRIVER=d3d12`.
