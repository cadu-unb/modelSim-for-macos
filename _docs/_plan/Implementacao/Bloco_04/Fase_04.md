# Bloco 04 · Fase 04: Roteiros `.do` e comandos `examine`, `quit -sim`, `wave zoom`, `echo`

Status: pendente

## Pedido

No ModelSim é comum guardar a sequência de trabalho em um arquivo `.do` (por exemplo `vcom`, `vsim tb`, `add wave *`, `run 1 us`) e executá-lo com `do <arquivo>`. Aqui o Transcript entende um conjunto fixo de comandos (`src/renderer/src/features/transcript/commands.ts`), executados em `src/renderer/src/app/App.tsx` (função `execute`), e não executa roteiros. Faltam também comandos de uso frequente.

Fazer:

1. **Execução em sequência.** Hoje `execute` dispara os comandos sem esperar (`compile` e `run` são assíncronos). Fazer `runCommand` devolver uma promessa que só resolve quando o comando terminou, inclusive compilação e simulação, para um roteiro poder encadear comandos.
2. **`do <arquivo>`.** Lê o arquivo (caminho relativo à pasta do projeto) com `api.readFile` e executa linha a linha:
   - ignora linhas em branco e comentários (`#` no começo da linha);
   - junta linhas terminadas em `\` com a seguinte;
   - ignora sem aviso: `onerror …`, `quietly …`, `update`, `TreeUpdate …`, `WaveRestoreCursors …`, `WaveRestoreZoom …`, `configure wave …`, `vlib …`, `vmap …`;
   - mostra cada comando no Transcript antes de executar;
   - comando desconhecido ou com erro: registra `** Error: <arquivo>(<linha>): <mensagem>` e continua na linha seguinte;
   - `do` dentro de `do` é permitido até 8 níveis; passar disso é erro.
   A separação do arquivo em comandos é uma função pura (`splitDoScript(texto)`), testável.
3. **`examine [-radix <base>] [-time <tempo>] <sinal> [<sinal> ...]`.** Mostra no Transcript o valor de cada sinal: no tempo indicado, ou no cursor ativo da onda, ou no fim da simulação, nessa ordem de preferência. O nome segue a mesma regra de `add wave` (relativo ao Top ou caminho completo). Sem simulação carregada: erro. Usar `valueAt` de `src/shared/waveform/vcd.ts` e `formatValue` de `src/shared/waveform/radix.ts`.
4. **`quit -sim`.** Encerra a simulação: limpa a onda carregada e volta o tempo para 0, mantendo o projeto aberto e a lista de sinais salva. O prompt do Transcript volta de `VSIM>` para `ModelSim>`.
5. **`wave zoom full | in | out | range <t1> <t2>`.** Controla o zoom da janela de ondas pelo Transcript. `Waveform.tsx` expõe essas ações ao `App.tsx` (por exemplo por uma referência imperativa).
6. **`echo <texto>`.** Escreve o texto no Transcript.
7. Atualizar `help.ts` e a tabela de comandos do `README.md` com os comandos novos.

## Premissas

- Roteiros `.do` reais são Tcl; aqui só se executa a lista de comandos que o app entende, uma por linha. Variáveis, `if`, `proc` e laços de Tcl não são suportados e caem na regra de comando desconhecido (erro com número de linha, e a execução continua).
- Se o Bloco 03 · Fase 07 já foi feito, `do <arquivo>` com um arquivo de formato de onda passa por este mesmo executor (as linhas `add wave` são comandos normais) e a função `fromWaveDo` deixa de ser usada pelo comando `do`; ela continua servindo o item de menu `Load Wave Format…`.
- O roteiro não pode ser interrompido no meio nesta fase; `Break` interrompe só a simulação em curso, e o roteiro segue para a linha seguinte.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`, `doScript.ts` novo), `src/renderer/src/features/simulation/useSimulation.ts`, `src/renderer/src/features/waveform/Waveform.tsx`, `src/renderer/src/app/App.tsx`, `README.md` (só a tabela de comandos), `tests/renderer/`.
- Não mexer: `src/main/`, contrato de IPC, `src/shared/waveform/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Há teste de `splitDoScript` cobrindo: comentários e linhas em branco são descartados; linha terminada em `\` é unida à seguinte; cada comando traz o número da linha de origem; `onerror {resume}` e `update` são descartados.
- [ ] 3. Há testes de `parseCommand` para: `examine -radix hex -time 100 ns /tb/count`, `quit -sim`, `wave zoom range 0 ns 200 ns`, `echo hello world`, `do run.do`.
- [ ] 4. Em `App.tsx`, `runCommand` devolve uma promessa e o executor de roteiro espera (`await`) cada comando antes do seguinte.
- [ ] 5. Com um arquivo `examples/counter/run.do` contendo `vcom`, `vsim counter_tb`, `run 200 ns`, `examine /counter_tb/count`, o smoke abaixo imprime `smoke js => true`:
  `npm run build && VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_CMDS="do run.do" VHDLSIM_SMOKE_WAIT=6000 VHDLSIM_SMOKE_JS='[...document.querySelectorAll(".tl")].some(e => /examine/.test(e.textContent)) && document.querySelectorAll(".wave-name").length > 0' npx electron . --no-sandbox`
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
