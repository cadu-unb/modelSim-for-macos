# Bloco 01 · Fase 03: Identidade visual (fontes, ícones, controles)

Status: pendente

## Pedido

A interface foi desenhada para macOS: usa as fontes `-apple-system` e `Menlo`, que não existem no Ubuntu, emojis como ícones (dependem da fonte de emoji instalada) e dicas com o símbolo `⌘`. Deixar a aparência consistente e agradável no Linux, sem mudar o comportamento.

Fazer:

1. **Tokens** em `:root` de `src/renderer/src/app/styles.css`:
   - `--font-ui: system-ui, 'Segoe UI', Ubuntu, 'Noto Sans', sans-serif`;
   - `--font-mono: ui-monospace, 'JetBrains Mono', 'Cascadia Mono', 'Ubuntu Mono', 'DejaVu Sans Mono', Menlo, monospace`;
   - níveis de superfície (`--bg`, `--panel`, `--panel2` já existem), `--radius: 6px`, espaçamentos `--sp-1: 4px`, `--sp-2: 8px`, `--sp-3: 12px`, `--control-h: 26px`, `--transition: 120ms`.
   Todo o CSS passa a usar `var(--font-ui)` e `var(--font-mono)` no lugar de nomes de fonte soltos.
2. **Canvas.** `src/renderer/src/features/waveform/draw.ts` escreve fontes como `'11px Menlo, monospace'`. Criar `src/renderer/src/features/waveform/theme.ts` exportando `MONO_FONT` (a mesma lista de `--font-mono`) e usar em `draw.ts`. As cores da onda (fundo preto, traço verde, cursores amarelo e ciano) **não mudam**: são a identidade do ModelSim.
3. **Ícones.** Criar `src/renderer/src/ui/icons.tsx` (pasta neutra: tanto `app/` quanto `features/` importam dela diretamente, sem receber ícones por propriedade) com componentes SVG inline de 16 px (`stroke="currentColor"`, sem preenchimento): pasta aberta, arquivo, arquivo novo, salvar, compilar, executar, executar tudo, parar, reiniciar, onda, mais, menos, ajustar, cursores, lista, atualizar, fechar, minimizar, maximizar, restaurar. Trocar por eles os emojis e glifos usados como ícone em `Toolbar.tsx`, na barra da onda (`Waveform.tsx`), em `ProjectPanel.tsx`, na aba Wave de `App.tsx` e nos botões da barra de título. Os rótulos de texto dos botões continuam.
4. **Dicas com atalho.** Os `title` dos botões usam `formatAccelerator(accel, platform)` de `src/shared/menu.ts` em vez de `⌘` fixo (ex.: `Compile all (Ctrl+B)` no Linux).
5. **Controles.** Botões, `select` e `input` com altura `var(--control-h)`, raio `var(--radius)`, transição de fundo e borda em `var(--transition)`, anel de foco visível só para teclado (`:focus-visible`). Barras de rolagem estilizadas no tom do painel. Cabeçalhos de painel com o mesmo espaçamento em todos os painéis. Barra de status em tom menos saturado que o azul atual (`#1a4a8a`), com contraste de texto mantido.

## Premissas

- Tema escuro único: é o que existe hoje e nada no pedido pede tema claro.
- Revisão do plano em 2026-12-10, depois de um retorno parcial: os ícones ficam em `src/renderer/src/ui/`, e não em `app/`, porque `tests/architecture.test.ts` proíbe `features/` de importar `renderer/src/app/`. Se já existir `src/renderer/src/app/icons.tsx` e ícones entregues por propriedade `icons` a `Waveform` e `ProjectPanel`, mover o arquivo para `ui/`, trocar por importação direta e remover essas propriedades.
- A fonte do editor Monaco (`fontFamily` em `src/renderer/src/features/editor/EditorPane.tsx`) também usa a lista de `--font-mono`, pela mesma constante `MONO_FONT`; como `features/editor` não deve depender de `features/waveform`, a constante passa a morar em `src/renderer/src/ui/theme.ts`, e `features/waveform/theme.ts` a reexporta.
- Glifos de texto simples que não são emoji (`✓ ✗ ! ?` de estado, `▸`, `+`/`−` de expandir, `•` de não salvo) podem continuar como texto.
- Ícones em SVG inline, sem biblioteca: a política de segurança da página (`default-src 'self'`) impede recursos externos, e uma dependência nova não se justifica para 20 ícones.
- Layout dos painéis (posição e tamanho) não muda nesta fase; só aparência.
- A plataforma chega ao renderer por `api.windowInfo()` (Fase 01); `formatAccelerator` vem da Fase 02.

## Depende de

- Bloco 01 · Fase 02.

## Escopo

- Pode mexer: `src/renderer/src/ui/` (novo: `icons.tsx`, `theme.ts`), `src/renderer/src/features/editor/EditorPane.tsx` (só a fonte), `src/renderer/src/app/` (`styles.css`, `Toolbar.tsx`, `App.tsx`, `StatusBar.tsx`, `TitleBar.tsx`, `MenuBar.tsx`, `PromptDialog.tsx`), `src/renderer/src/features/waveform/` (`theme.ts` novo, `draw.ts`, `Waveform.tsx`, `SignalList.tsx`, `ObjectsPanel.tsx`, `WaveContextMenu.tsx`), `src/renderer/src/features/project/ProjectPanel.tsx`, `src/renderer/src/features/transcript/Transcript.tsx`.
- Não mexer: `src/main/`, `src/shared/`, `src/preload/`, lógica de simulação e de sessão, `package.json`, `package-lock.json`.
- Manter: nomes de classe usados pelo smoke test (`.bottom form input`, `.tl`, `.wave-name`, `.toolbar`, `.titlebar`, `.menubar`).

## Como conferir a interface (smoke)

```bash
npm run build
VHDLSIM_SMOKE=/tmp/smoke.png VHDLSIM_PROJECT="$PWD/examples/counter" VHDLSIM_SMOKE_WAIT=1500 \
VHDLSIM_SMOKE_JS='<expressão>' npx electron . --no-sandbox
```

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. `grep -rn "Menlo\|apple-system" src/renderer` só encontra a definição de `--font-mono` em `styles.css` e a de `MONO_FONT` em `src/renderer/src/ui/theme.ts`.
- [ ] 3. `grep -rnP "[\x{1F300}-\x{1FAFF}]" src/renderer` não encontra nada (nenhum emoji no código da interface).
- [ ] 4. `src/renderer/src/ui/icons.tsx` existe, `src/renderer/src/app/icons.tsx` não existe, `grep -rn "icons=" src/renderer` não encontra ícones passados por propriedade, e `git diff --stat package.json package-lock.json` não mostra mudança.
- [ ] 5. No Linux, o smoke com `document.querySelectorAll('.toolbar svg').length >= 8` imprime `smoke js => true`.
- [ ] 6. No Linux, o smoke com `[...document.querySelectorAll('.toolbar button')].some(b => b.title.includes('⌘'))` imprime `smoke js => false`.
