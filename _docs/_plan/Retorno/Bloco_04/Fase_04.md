# Retorno · Bloco 04 · Fase 04

Status: implementada

## O que foi feito
- `src/renderer/src/features/transcript/doScript.ts` (novo): `splitDoScript(texto)` (função pura) devolve `{ line, text }[]`; descarta linhas em branco, comentários (`#`) e os comandos ignorados (`onerror`, `quietly`, `update`, `TreeUpdate`, `WaveRestoreCursors`, `WaveRestoreZoom`, `configure wave`, `vlib`, `vmap`); junta linhas terminadas em `\`. Constante `MAX_DO_DEPTH = 8`.
- `src/renderer/src/features/transcript/commands.ts`: variantes novas de `Command` (`examine`, `quit-sim`, `wave-zoom`, `echo`); `do` aceita qualquer nome de arquivo (antes só `.do` de formato de onda). O `add wave` foi reescrito sobre as palavras Tcl (`splitWords`) para aceitar também as linhas que o ModelSim e o `write format wave` gravam: `-noupdate`, `-format <tipo>` (sem efeito), `-height <px>`, prefixo `sim:`, `-group` junto com `-radix`/`-color`/`-height`, e `-group <nome> -divider <rótulo>`. Opção desconhecida de `add wave` agora é erro (antes virava parte do padrão).
- `src/renderer/src/app/App.tsx`: `execute` e `runCommand` são assíncronos e só resolvem quando o comando terminou (compilação e simulação incluídas); `runScript` executa os comandos do roteiro com `await` em cada um, esperando também a renderização entre eles (`rendered()`), e chama sempre o `runCommand` da renderização mais recente (`latestRunCommand`), para cada comando ver o estado deixado pelo anterior. Falha em linha de roteiro: `** Error: <arquivo>(<linha>): <mensagem>` e o roteiro segue. `do` aninhado até 8 níveis. Execução dos comandos novos (`examine`, `quit -sim`, `wave zoom`, `echo`).
- `src/renderer/src/features/simulation/useSimulation.ts`: `quitSim()` (limpa a onda carregada e o título, tempo 0; não toca na lista de sinais nem nos forces).
- `src/renderer/src/features/waveform/Waveform.tsx`: propriedade `control` (referência imperativa `WaveControl`: `zoomFull`, `zoomIn`, `zoomOut`, `zoomRange`, `cursorTimeFs`).
- `src/renderer/src/features/transcript/help.ts` e `README.md` (só a tabela de comandos): comandos novos; `do` descrito como roteiro.
- Arquivos a mais (vizinhos, dentro das pastas citadas):
  - `src/renderer/src/features/waveform/waveFormat.ts`: `splitWords` passou a ser exportada (só a palavra `export`).
  - `src/renderer/src/features/waveform/waveItems.ts`: `addDividerToGroup` (divisor dentro de grupo, usado por `add wave -group <nome> -divider <rótulo>`).
  - `src/renderer/src/features/simulation/useSession.ts`: `whenLoaded()`; o `vsim` de um roteiro espera a sessão do novo Top (lista de onda e forces) ser lida antes do comando seguinte.
- Testes: `tests/renderer/doScript.test.ts` (novo), `tests/renderer/commands.test.ts` (casos novos; os dois casos que esperavam erro em `do run.tcl` e a mensagem antiga de uso saíram), `tests/ui/do-script.ui.mjs` (novo), `tests/ui/wave-format.ui.mjs` (ajustado ao novo `do`).

Mudança de comportamento que a premissa da fase pede (o `do` de um arquivo de formato passa pelo executor): `do wave.do` agora **acrescenta** os sinais à lista em vez de substituí-la; sinal que não existe na simulação gera o aviso `No signals match …` em vez de linha riscada; as mensagens `Wave format loaded: …` e `<arquivo>: line N: …` não aparecem mais pelo comando `do`. O item de menu **File → Load Wave Format…** continua igual (usa `fromWaveDo`).

## Documentação de código
- Documentados: `doScript.ts` (cabeçalho, tipo, constante, função), `commands.ts` (variantes novas, `addWaveCommand`, `timeAt`, `examineCommand`, `waveZoomCommand`), `App.tsx` (`Failure`, `ScriptOrigin`, `rendered`, `execute`, `runCommand`, `latestRunCommand`, `runScript`, `withFile`), `useSimulation.ts` (`quitSim`), `useSession.ts` (`whenLoaded`), `Waveform.tsx` (`WaveControl`, `control`), `waveItems.ts` (`addDividerToGroup`), cabeçalhos dos dois roteiros de interface · exceções: nenhuma.

## Estruturas de dados
- Estrutura: `Command` (`commands.ts`), variantes novas · Chaves: `examine` → `signals: string[]`, `radix?: Radix`, `timeFs?: number`; `quit-sim` (sem chaves); `wave-zoom` → `mode`, e com `mode: 'range'` também `fromFs`, `toFs`; `echo` → `text`; `add-wave` e `add-group` ganharam `height?`; `add-group` ganhou `radix?`/`color?`; `add-divider` ganhou `group?` · Valores controlados: `mode` ∈ `full | in | out | range`; `radix` = tipo `Radix`; `height` = `RowHeight` (`normal | tall`) · Origem única de: forma dos comandos do Transcript. Tempos em femtossegundos, como no resto do repo.
- Estrutura: `DoCommand` (`doScript.ts`) · Chaves: `line` (número da linha onde o comando começa, a partir de 1), `text` · Origem única de: comandos de um roteiro. Não é gravada em disco.
- Estrutura: `WaveControl` (`Waveform.tsx`) · Chaves: `zoomFull`, `zoomIn`, `zoomOut`, `zoomRange(fromFs, toFs)`, `cursorTimeFs()` · Origem única de: ações da janela de ondas acessíveis ao Transcript.
- Nenhum formato de arquivo novo; a sessão gravada não mudou.

## Bateria de testes

Comandos rodados dentro do Ubuntu (WSL), pelo embrulho do perfil.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `npm run typecheck` com saída 0 e `npm test` passa | passou | `npm run typecheck` → `typecheck exit=0`; `npm test` → `Test Files 28 passed (28)`, `Tests 221 passed (221)` |
| 2 | Teste de `splitDoScript` (comentários e linhas em branco; `\`; número da linha; `onerror {resume}` e `update`) | passou | `npm test` → `✓ tests/renderer/doScript.test.ts (4 tests)` |
| 3 | Testes de `parseCommand` para `examine -radix hex -time 100 ns /tb/count`, `quit -sim`, `wave zoom range 0 ns 200 ns`, `echo hello world`, `do run.do` | passou | `npm test` → `✓ tests/renderer/commands.test.ts (9 tests)` (caso "parses do, examine, quit -sim, wave zoom and echo") |
| 4 | `runCommand` devolve promessa e o executor espera cada comando | passou | leitura: `runCommand = async (...): Promise<void>` e `await latestRunCommand.current(text, …)` em `runScript` (`App.tsx`); na execução, o roteiro de interface `do-script` confere a ordem no Transcript (`> vcom` … `> run 200 ns` … `/counter_tb/count = 00010001 @ 200 ns`) |
| 5 | Smoke com `run.do` imprime `smoke js => true` | passou | comando do checklist, com `VHDLSIM_PROJECT` apontando para uma cópia temporária de `examples/counter` (regra do perfil; o `run.do` foi criado na cópia) e em tela virtual (`xvfb-run`) → `smoke js => true` |
| 6 | Roteiro novo em `tests/ui/`; `npm run test:ui` passa; captura de tela | passou | `npm run test:ui` → `ui-test: all 18 passed` (inclui `ok do-script`); captura: `out/ui-shots/do-script.png` |

Fumaça: a aplicação sobe e executa o roteiro (itens 5 e 6); `git status --short examples` vazio depois dos testes (nenhum arquivo versionado de `examples/` foi alterado).

## Pendências / dúvidas
- O checklist 5 fala em `examples/counter/run.do`. O arquivo **não** foi criado em `examples/` (fora de "Pode mexer", e o perfil manda usar cópia temporária); foi criado só na cópia usada no smoke. Se o exemplo deve trazer um `run.do` versionado, é decisão do planejador.
- `do <arquivo de formato>` mudou de "substitui a lista" para "acrescenta" e perdeu a linha riscada para sinal inexistente (consequência direta da premissa). O manual de uso (`_docs/`) que descreve `do wave.do` precisa ser revisto pela `documentador-manual`, junto com os comandos novos.
- Enquanto um roteiro roda, o Transcript e a barra de ferramentas continuam aceitando comandos; um comando digitado no meio entra intercalado. Não há trava nem como interromper o roteiro (a premissa exclui a interrupção nesta fase).
- `run` não informa falha a quem chamou (`sim.run` devolve `void`): erro de simulação aparece no Transcript como hoje, sem o prefixo `** Error: <arquivo>(<linha>)`. Compilação com erro é relatada com arquivo e linha (`compilation failed.`).
- `examine` escreve `<caminho> = <valor> @ <tempo>` (o ModelSim escreve só o valor); sem `-radix`, usa a base padrão pela largura do sinal, não a base escolhida na onda.
- `quit` sem `-sim` é erro de uso (não fecha o aplicativo).
- Visto e não mexido: `restart` aparece duas vezes no Transcript quando digitado (o `runCommand` e o `sim.restart` registram o comando); já era assim antes desta fase.
