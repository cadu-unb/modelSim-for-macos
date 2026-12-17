# Bloco 03 · Fase 07: Salvar e carregar o formato da onda (`wave.do`)

Status: pendente

## Pedido

No ModelSim, **File → Save Format…** grava um arquivo `wave.do` com os comandos que remontam a janela de ondas, e `do wave.do` o carrega. Aqui a lista da onda só é guardada no arquivo interno `<projeto>/.vhdlsim/session-<top>.json`, que não é portátil nem legível.

Acrescentar salvar e carregar o formato da onda em um arquivo `.do` com a sintaxe do ModelSim.

Fazer:

1. **Escrita** (função pura em `src/renderer/src/features/waveform/waveFormat.ts`): `toWaveDo(items)` devolve o texto, uma linha por item, na ordem da lista:
   - sinal: `add wave -noupdate [-radix <base>] [-color <nome>] [-height <px>] <caminho>`;
   - divisor: `add wave -noupdate -divider {<rótulo>}`;
   - sinal dentro de grupo: `add wave -noupdate -group {<nome>} [opções] <caminho>`;
   - primeira linha: `onerror {resume}`; última: `update`.
   Nomes de base no arquivo: `binary`, `octal`, `hexadecimal`, `unsigned`, `decimal` (para `signed`), `ascii`.
2. **Leitura**: `fromWaveDo(texto)` devolve `{ items, avisos }`. Reconhece as linhas `add wave` com as opções acima (aceitando também `-radix hex`, `-radix bin` etc.) e nomes entre chaves ou aspas. Linhas em branco, comentários (`#`), `onerror`, `quietly`, `update`, `TreeUpdate`, `WaveRestoreCursors`, `WaveRestoreZoom` e `configure wave` são ignorados sem aviso. Qualquer outra linha gera um aviso com o número da linha e é pulada. Opções desconhecidas de `add wave` são ignoradas com aviso.
3. **Interface.**
   - menu **File**: `Save Wave Format…` e `Load Wave Format…` (acrescentar ao modelo de menu em `src/shared/menu.ts` e aos valores de `MenuAction` em `src/shared/contract.ts`);
   - dois métodos novos no contrato, com diálogo nativo e filtro `*.do`: `saveTextDialog(defaultName, content): Promise<string | null>` (grava e devolve o caminho) e `openTextDialog(extensions): Promise<{ path, content } | null>`;
   - nome sugerido ao salvar: `wave.do`, na pasta do projeto;
   - ao carregar: a lista da onda é substituída; sinais que não existem na simulação atual ficam na lista marcados como ausentes (o app já mostra sinais ausentes riscados); os avisos vão para o Transcript.
4. **Comandos do Transcript**: `write format wave <arquivo>` grava e `do <arquivo>` carrega, quando o arquivo termina em `.do`; caminhos relativos partem da pasta do projeto. Atualizar `help.ts` e a tabela de comandos do `README.md`.

## Premissas

- O arquivo usa a sintaxe do ModelSim para poder ser trocado com quem usa o ModelSim de verdade; só o subconjunto acima é escrito e lido.
- Cursores e zoom não são gravados no `.do` nesta fase; continuam só na sessão interna.
- Nesta fase `do <arquivo>` só entende arquivos de formato de onda. A execução de roteiros `.do` com outros comandos é a Fase 04 do Bloco 04.
- Se as fases 03 (grupos) ou 06 (cor e altura) deste bloco ainda não tiverem sido feitas, as opções correspondentes são lidas com aviso e não são escritas.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface: `tests/ui/*.ui.mjs`, executados por `npm run test:ui` em tela virtual).
- Bloco 03 · Fase 01 (divisores e `kind`).
- Bloco 01 · Fase 02 (modelo de menu em `src/shared/menu.ts`).

## Escopo

- Também pode mexer: `tests/ui/` (roteiros de interface) e arquivos vizinhos dentro das pastas de `src/renderer/src/` já citadas, quando a mudança pedir; cada arquivo a mais é listado no relatório de retorno.
- Pode mexer: `src/renderer/src/features/waveform/waveFormat.ts` (novo), `src/shared/contract.ts`, `src/shared/menu.ts`, `src/main/ipc/` (`handlers.ts`, `dialogs.ts`), `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/renderer/src/app/App.tsx`, `README.md` (só a tabela de comandos), `tests/renderer/`.
- Não mexer: `src/main/ghdl/`, formato de `session-<top>.json`, `src/shared/waveform/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Existe `tests/renderer/waveFormat.test.ts` mostrando que `fromWaveDo(toWaveDo(items)).items` é igual a `items` para uma lista com sinal em hexadecimal, divisor com espaço no rótulo e, se os grupos existirem, um grupo com dois sinais.
- [ ] 3. O mesmo arquivo mostra que `fromWaveDo` lê um trecho real de ModelSim (`onerror {resume}`, `quietly WaveActivateNextPane {} 0`, `add wave -noupdate -radix hexadecimal /tb/dut/count`, `TreeUpdate [SetDefaultTree]`, `update`) devolvendo um sinal com base `hex` e nenhum aviso.
- [ ] 4. O mesmo arquivo mostra que uma linha desconhecida (`foo bar`) gera um aviso com o número da linha e não interrompe a leitura.
- [ ] 5. `saveTextDialog` e `openTextDialog` aparecem em `Api`, em `METHODS` e em `createHandlers`; `help.ts` e o `README.md` citam `write format wave` e `do`.
- [ ] 6. Há pelo menos um roteiro novo em `tests/ui/` que exercita o comportamento principal desta fase na interface; `npm run test:ui` passa com todos os roteiros; o relatório de retorno traz a captura de tela gerada por esse roteiro (`out/ui-shots/`).
