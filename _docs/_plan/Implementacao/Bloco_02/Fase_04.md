# Bloco 02 · Fase 04: Analisar o VCD fora da thread da interface

Status: pendente

## Pedido

Depois de cada simulação, `loadVcd` em `src/renderer/src/features/simulation/useSimulation.ts` lê o arquivo `.vcd` inteiro (`api.readFile`) e chama `parseVcd` (de `src/shared/waveform/vcd.ts`) na thread da interface. O app aceita arquivos de até 200 MB (`MAX_VCD_BYTES` em `src/main/ghdl/simulate.ts`); durante a análise a janela inteira trava.

Fazer:

1. Criar `src/renderer/src/features/waveform/vcd.worker.ts`: recebe o texto do VCD por mensagem, chama `parseVcd` e devolve o resultado (`VcdData`) ou a mensagem de erro.
2. Criar `src/renderer/src/features/waveform/parseVcdAsync.ts` exportando `parseVcdAsync(text: string): Promise<VcdData>`:
   - cria o worker com a importação `?worker` do Vite, do mesmo jeito que `src/renderer/src/features/editor/monaco/setup.ts` faz com o worker do editor;
   - se `Worker` não existir no ambiente (testes do vitest rodam em Node), chama `parseVcd` direto;
   - um erro no worker rejeita a promessa com a mensagem original.
3. `loadVcd` passa a usar `parseVcdAsync`. Enquanto lê e analisa, a barra de status mostra `Loading waveform…` (o estado `busy` de `useSimulation` já alimenta a barra).
4. Se uma segunda carga começar antes de a primeira terminar, o resultado da primeira é descartado.

## Premissas

- `parseVcd` continua em `src/shared/` sem mudança: é código puro e tem testes.
- A política de segurança da página em `src/renderer/index.html` já permite workers (`worker-src 'self' blob:`).
- A leitura do arquivo continua por `api.readFile`; mudar o transporte do texto fica fora desta fase.
- O formato de `VcdData` não muda, então o resto do app não é afetado.

## Depende de

- nada

## Escopo

- Pode mexer: `src/renderer/src/features/waveform/` (`vcd.worker.ts` e `parseVcdAsync.ts` novos), `src/renderer/src/features/simulation/useSimulation.ts`, `tests/renderer/`.
- Não mexer: `src/shared/waveform/vcd.ts`, `src/main/`, `src/renderer/index.html`, contrato de IPC.

## Como conferir a interface (smoke)

```bash
npm run build
VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_WAIT=4000 \
VHDLSIM_SMOKE_JS='document.querySelectorAll(".wave-name").length' npx electron . --no-sandbox
```

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0, `npm test` passa e `npm run build` termina sem erro.
- [ ] 2. `grep -rn "parseVcd(" src/renderer` só encontra chamadas em `vcd.worker.ts` e no caminho alternativo de `parseVcdAsync.ts`.
- [ ] 3. Existe teste em `tests/renderer/` que chama `parseVcdAsync` com um VCD pequeno (sem `Worker` no ambiente) e confere o mesmo resultado de `parseVcd`.
- [ ] 4. O smoke acima imprime `smoke js =>` com um número maior que 0 (a onda carregou pelo worker no app empacotado).
