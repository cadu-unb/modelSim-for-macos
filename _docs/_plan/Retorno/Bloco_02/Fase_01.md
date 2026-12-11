# Retorno · Bloco 02 · Fase 01

Status: implementada

## O que foi feito

- `src/shared/contract.ts`: `WindowInfo` ganhou `perf?: boolean` (ver desvio 1 em Pendências) e foi criada a constante `PERF_ENV = 'VHDLSIM_PERF'`, único lugar onde o nome da variável está escrito.
- `src/main/ipc/handlers.ts`: o handler `windowInfo` acrescenta `perf: process.env[PERF_ENV] === '1'` ao que `window.ts` devolve.
- `src/main/ghdl/compile.ts`: mede o laço de análise (todas as passadas) e, com a medição ligada, registra `perf: compile <ms> ms (<n> files)` depois da linha de resumo.
- `src/main/ghdl/simulate.ts`: mede cada etapa e, com a medição ligada, registra `perf: [analyse-wrapper <ms> ms · ]elaborate <ms> ms · run <ms> ms` no fim de uma execução que chegou ao simulador. O trecho `analyse-wrapper` só aparece quando há `force`. Desligada, nenhuma etapa é anotada.
- `src/main/index.ts`: função `logGpu()`; com a medição ligada, depois do `did-finish-load`, registra `perf: gpu <renderizador> · compositing <estado>`. Se `app.getGPUInfo('basic')` rejeitar, o renderizador vira `unavailable (<mensagem do Electron>)`; se vier sem nome nem identificador de placa, `unknown`.
- `src/renderer/src/services/perf.ts` (novo): `perfEnabled()`, `time(label, fn)`, `timeAsync(label, fn)`, mais os auxiliares `startPerf(log)`, `lastMs(label)`, `mark(label)`, `sinceMark(label)`, `formatMs(ms)` e `perfLog(text)`.
- `src/renderer/src/features/simulation/useSimulation.ts`: chama `startPerf(log)` uma vez; `loadVcd` mede a leitura e o parse, registra `perf: read … · parse … (<bytes> bytes, <n> signals)` e arma o cronômetro `first-draw`.
- `src/renderer/src/features/waveform/Waveform.tsx`: conta renders e mede cada `drawWaves`; registra `perf: first-draw <ms> ms` na primeira pintura de um dado novo e `perf: drag <n> moves · <r> renders · draw avg <ms> ms · max <ms> ms` ao soltar o mouse depois de arrastar o cursor.
- `tests/main/ghdl.test.ts`: teste novo de integração (linhas `perf:` só com a variável ligada).
- `tests/renderer/perf.test.ts` (novo): 3 testes do serviço `perf.ts` (ligado, desligado, função que lança erro).

Como cada número é medido:

| Número | De onde até onde |
|---|---|
| compile | início da primeira análise (`ghdl -a`) até o fim da última passada; não inclui apagar e recriar a pasta `work` |
| analyse-wrapper | gravar o testbench de `force` e analisá-lo |
| elaborate | `ghdl -e` |
| run | execução do binário da simulação |
| read | `api.readFile` do VCD (ida e volta de IPC, visto do renderer) |
| parse | `parseVcd` |
| first-draw | do fim do parse (logo antes de `setVcd`) até o fim do primeiro `drawWaves` que pinta o dado novo |
| drag | do `mousedown` ao `mouseup`; o desenho disparado pelo último movimento pode ficar de fora, porque acontece no quadro seguinte |

## Documentação de código

- Documentados: `src/renderer/src/services/perf.ts` (cabeçalho e JSDoc em todas as funções exportadas), `src/main/index.ts` (`logGpu`), `src/shared/contract.ts` (`perf`, `PERF_ENV`), `src/main/ghdl/compile.ts` e `src/main/ghdl/simulate.ts` (JSDoc das funções atualizado), comentários de porquê em `Waveform.tsx` e `useSimulation.ts`.
- Exceções: nenhuma.

## Estruturas de dados

- Estrutura: `WindowInfo` (`src/shared/contract.ts`) · Chaves: `platform`, `customFrame`, `maximized`, `perf` (nova, opcional) · Valores controlados: `perf` é booleano; ausente significa desligado · Origem única de: se a medição está ligada, do ponto de vista do renderer.
- Constante: `PERF_ENV` (`src/shared/contract.ts`) · Valor: `'VHDLSIM_PERF'` · Valores controlados: a medição liga só com o valor `1` · Origem única de: nome da variável de ambiente (usada em `handlers.ts`, `index.ts`, `compile.ts`, `simulate.ts`).
- Nenhum arquivo gravado pelo app mudou de formato.

## Bateria de testes (um item por linha do checklist)

Todos os comandos rodaram dentro do Ubuntu (WSL), com o Node do nvm. Seguindo a armadilha do perfil do projeto, `VHDLSIM_PROJECT` apontou para uma cópia de `examples/counter` (`P=$(mktemp -d) && cp -r examples/counter/. "$P"`), não para a pasta versionada.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` sai com 0 e `npm test` passa | passou | `npm run typecheck` → saída 0 · `npm test` → `Test Files 16 passed (16)`, `Tests 89 passed (89)`, saída 0 |
| 2 | smoke com `VHDLSIM_PERF=1` imprime `perf: compile`, `elaborate`, `run`, `read`, `parse` | passou | comando da fase (com `VHDLSIM_PROJECT="$P"`) → `smoke js => # perf: gpu unavailable (GPU access not allowed. Reason: GPU access is disabled due to frequent crashes.) · compositing disabled_software \| # perf: compile 84.5 ms (2 files) \| # perf: elaborate 219.2 ms · run 5.5 ms \| # perf: read 1.6 ms · parse 0.9 ms (21642 bytes, 12 signals) \| # perf: first-draw 14.0 ms` |
| 3 | o mesmo comando sem `VHDLSIM_PERF=1` imprime texto vazio | passou | → `smoke js => ` (conferido com `cat -A`: `smoke js => $`) |
| 4 | o retorno traz a tabela de tempos para `run 1 us` e `run 10 ms` | passou | tabela em "Relatório de medição" abaixo |
| 5 | o retorno traz as linhas `perf: gpu …` e `perf: drag …` nos dois ambientes | passou, com ressalva | linhas em "Relatório de medição"; o arrasto foi sintético (ver Pendências 3) e o nome do renderizador não pôde ser lido (ver Pendências 2) |

Fumaça: `npm run build` → `✓ built`, saída 0. Nenhum processo do Electron ficou aberto. `git status` mostra só os arquivos listados em "O que foi feito".

## Relatório de medição

Ambiente: WSL2 Ubuntu, GHDL 5.0.1 (LLVM), Electron 45, build de produção (`npm run build`), janela de 1500×940 com área de onda de 681×536. Uma execução por cenário (sem média); entre execuções repetidas os números do main variaram poucos milissegundos.

Comandos enviados pelo `VHDLSIM_SMOKE_CMDS`:

- sem force (top `counter_tb`): `run 1 us` ou `run 10 ms`;
- com force (top `counter`): `vsim counter;force clk 0 0, 1 5 -repeat 10;force rst 1 0, 0 20;force en 1;` seguido de `run 1 us` ou `run 10 ms`.

### Tempos (ms), ambiente padrão

| Cenário | compile | analyse-wrapper | elaborate | run | read | parse | first-draw | VCD |
|---|---|---|---|---|---|---|---|---|
| `counter_tb`, `run 1 us` | 95.0 | n/a | 234.3 | 5.1 | 0.9 | 0.5 | 13.3 | 7 461 bytes, 12 sinais |
| `counter_tb`, `run 10 ms` | 85.0 | n/a | 233.3 | 5.1 | 1.1 | 0.9 | 15.6 | 21 642 bytes, 12 sinais |
| `counter` com force, `run 1 us` | 86.1 | 46.6 | 217.8 | 4.4 | 1.0 | 0.5 | 13.4 | 7 600 bytes, 6 sinais |
| `counter` com force, `run 10 ms` | 85.7 | 46.8 | 223.2 | 1930.0 | 277.9 | 1627.4 | 66.7 | 77 825 276 bytes, 6 sinais |

### Tempos (ms), com `GALLIUM_DRIVER=d3d12`

| Cenário | compile | analyse-wrapper | elaborate | run | read | parse | first-draw | VCD |
|---|---|---|---|---|---|---|---|---|
| `counter_tb`, `run 1 us` | 89.8 | n/a | 217.4 | 5.1 | 2.0 | 0.5 | 13.7 | 7 461 bytes, 12 sinais |
| `counter_tb`, `run 10 ms` | 92.4 | n/a | 214.5 | 5.5 | 1.1 | 1.0 | 11.9 | 21 642 bytes, 12 sinais |
| `counter` com force, `run 1 us` | 87.0 | 48.1 | 215.0 | 4.5 | 1.2 | 0.6 | 13.6 | 7 600 bytes, 6 sinais |
| `counter` com force, `run 10 ms` | 88.0 | 49.8 | 229.5 | 1931.7 | 304.3 | 1648.3 | 70.7 | 77 825 276 bytes, 6 sinais |

O `counter_tb` para sozinho por volta de 2,97 us, então `run 10 ms` nele não gera uma onda grande. O caso pesado é o `counter` com um clock forçado por 10 ms (um milhão de ciclos, VCD de 78 MB).

### Linhas de GPU e de arrasto

Ambiente padrão:

```
perf: gpu unavailable (GPU access not allowed. Reason: GPU access is disabled due to frequent crashes.) · compositing disabled_software
perf: drag 120 moves · 120 renders · draw avg 0.3 ms · max 1.3 ms     (counter_tb, run 1 us)
perf: drag 120 moves · 120 renders · draw avg 0.2 ms · max 1.3 ms     (counter_tb, run 10 ms)
perf: drag 120 moves · 120 renders · draw avg 0.3 ms · max 1.9 ms     (counter com force, run 1 us)
perf: drag 120 moves · 120 renders · draw avg 29.8 ms · max 90.3 ms   (counter com force, run 10 ms)
```

Com `GALLIUM_DRIVER=d3d12`:

```
perf: gpu unknown · compositing enabled
perf: drag 120 moves · 120 renders · draw avg 0.3 ms · max 1.3 ms     (counter_tb, run 1 us)
perf: drag 120 moves · 120 renders · draw avg 0.2 ms · max 1.3 ms     (counter_tb, run 10 ms)
perf: drag 120 moves · 120 renders · draw avg 0.4 ms · max 1.7 ms     (counter com force, run 1 us)
perf: drag 120 moves · 120 renders · draw avg 34.0 ms · max 90.0 ms   (counter com force, run 10 ms)
```

Tempo de relógio dos 120 movimentos, medido pelo script do smoke (um movimento por quadro), não pelo app:

| Cenário | padrão | `d3d12` |
|---|---|---|
| ondas pequenas (três cenários) | 1974 a 1986 ms (cerca de 60 quadros por segundo) | 1975 a 1981 ms |
| `counter` com force, `run 10 ms` | 3718 ms (cerca de 32 quadros por segundo) | 3282 ms (cerca de 37 quadros por segundo) |

### O que os números mostram

- **No ambiente padrão o Chromium fica sem placa de vídeo.** O processo de GPU cai repetidas vezes, o Electron recusa `getGPUInfo` e a composição fica em `disabled_software`. Com `GALLIUM_DRIVER=d3d12` a composição passa a `enabled`. Uma sondagem à parte com `app.getGPUFeatureStatus()` mostrou o mesmo em `2d_canvas` e `rasterization`: `disabled_software` no padrão, `enabled` com `d3d12`.
- **A diferença de GPU não apareceu nos números desta fase.** Com ondas pequenas o arrasto roda a 60 quadros por segundo nos dois ambientes; com a onda grande, o `d3d12` foi cerca de 12% mais rápido no tempo de relógio, em uma única execução. Uso de CPU não foi medido aqui.
- **Com onda grande, o tempo está no código do app, não na placa.** `drawWaves` leva em média 30 ms por quadro (máximo 90 ms) nos dois ambientes, o parse do VCD leva 1,6 s e a leitura 0,3 s.
- **Cada movimento do mouse gera um render do componente `Waveform`** (120 movimentos, 120 renders).
- **Com ondas pequenas, o maior tempo fixo é `elaborate`** (cerca de 220 ms por execução), seguido de `compile` (cerca de 87 ms para 2 arquivos).

## Pendências / dúvidas

1. **Desvio do pedido: `perf` ficou opcional (`perf?: boolean`), não `perf: boolean`.** `windowInfo()` é montado em `src/main/app/window.ts`, que está fora de "Pode mexer" e tem o retorno tipado como `WindowInfo`; com o campo obrigatório o `typecheck` quebraria nesse arquivo. O handler sempre preenche o campo, então `api.windowInfo()` devolve `perf` como booleano em toda chamada. Para torná-lo obrigatório, o planejador precisa liberar `window.ts`.
2. **O nome do renderizador não pôde ser lido neste ambiente.** No padrão, `app.getGPUInfo` rejeita; com `d3d12`, tanto `'basic'` quanto `'complete'` voltam com `auxAttributes` vazio e placa `0:0`. A linha traz `unavailable (…)` ou `unknown`; o estado de composição é o dado útil. Confirmar `llvmpipe` pelo nome exigiria outra fonte (por exemplo `glxinfo`, que não está instalado).
3. **O arrasto foi sintético.** O smoke não move o mouse; o `VHDLSIM_SMOKE_JS` disparou `mousedown`, 120 `mousemove` (um por quadro) e `mouseup`. Renders e tempos de desenho são reais, mas o ritmo dos movimentos não é o de uma mão. Um arrasto manual pode dar mais movimentos por quadro.
4. **A comparação de uso de CPU citada nas Premissas (650% contra 38%) não foi reproduzida**, porque a fase não pede medição de CPU.
5. **`bytes` na linha `read`** é o tamanho do texto em UTF-8, calculado só com a medição ligada; conferiu com o tamanho do arquivo em disco nos oito cenários.
6. **A linha de GPU depende de a interface já estar ouvindo o Transcript quando o `did-finish-load` dispara.** Apareceu em todas as 12 execuções feitas com o build de produção; não foi testada com `npm run dev`.
7. **Fora do escopo, só anotado:** ao trocar o top para `counter` em um projeto sem sessão gravada, o main imprime `Error occurred in handler for 'readFile': ENOENT … .vhdlsim/session-counter.json`. Vem da leitura da sessão, que esta fase não tocou (não conferi no código anterior); não atrapalhou as medições.
8. **Manual de uso:** `VHDLSIM_PERF=1` é uma opção nova de quem roda o app; a `documentador-manual` decide se entra no manual.
