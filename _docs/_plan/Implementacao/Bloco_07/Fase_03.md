# Bloco 07 · Fase 03: Tema claro e tema escuro

Status: pendente

## Pedido

O app tem um único tema, escuro. As cores da interface são variáveis CSS em `:root` de `src/renderer/src/app/styles.css` (`--bg`, `--panel`, `--panel2`, `--border`, `--text`, `--dim`, `--accent`, `--ok`, `--err`, `--warn` e outras); a janela de ondas é pintada em `canvas` com as cores de `COLORS` em `src/renderer/src/features/waveform/draw.ts` (fundo preto, traço verde); o editor Monaco usa um tema próprio definido em `src/renderer/src/features/editor/monaco/vhdlLanguage.ts`. O usuário considera as cores atuais boas como padrão e quer poder escolher entre uma versão clara e uma escura.

Fazer:

1. **Dois conjuntos de cores.** O tema atual vira o tema `dark`, sem mudança de aparência. Criar o tema `light` com as mesmas variáveis: fundos claros, texto escuro, contraste de texto de pelo menos 4,5:1 sobre o fundo. O tema é aplicado pelo atributo `data-theme` no elemento raiz (`<html>`). Cores escritas direto nas regras de `styles.css` (por exemplo `#141517`, `#18191b`, `#2f3136`) viram variáveis, para os dois temas cobrirem tudo.
2. **Onda.** As cores do `canvas` passam a vir de uma paleta por tema em `src/renderer/src/ui/theme.ts`: `dark` mantém fundo preto e traço verde; `light` usa fundo branco, traço verde escuro, grade cinza clara, cursores em tons legíveis sobre branco. `X`, `Z` e `U` continuam vermelho, amarelo e laranja, ajustados para contraste em cada fundo. `drawWaves` recebe a paleta; trocar o tema repinta a onda sem recarregar.
3. **Editor.** Um tema claro do Monaco equivalente ao escuro atual (mesmas categorias de cor: palavra-chave, tipo, comentário, texto, número); trocar o tema do app troca o do editor.
4. **Escolha.** Menu **View → Theme** com `Dark`, `Light` e `System` (segue a preferência do sistema por `prefers-color-scheme`), com marca na opção ativa (`src/shared/menu.ts`, valores novos em `MenuAction`). A escolha fica em `localStorage` (chave `vhdlsim.theme`); padrão `dark`.
5. **Sem clarão ao abrir.** O tema é aplicado antes da primeira pintura (leitura de `localStorage` no início de `src/renderer/src/main.tsx`), e a cor de fundo da janela (`backgroundColor` em `src/main/app/window.ts`) acompanha o último tema usado, informado ao main por um método novo do contrato `setThemeBackground(color)` e guardado em `userData/settings.json` por `src/main/app/settings.ts`.
6. **Comando do Transcript.** `theme dark | light | system`, em `src/renderer/src/features/transcript/commands.ts`; atualizar `help.ts` e a tabela de comandos do `README.md`.

## Premissas

- Decisão do usuário (D3, 2026-12-17): "a escolha de cores parece boa para uma versão base padrão, quem sabe a possibilidade de personalizar com uma versão light e uma versão Dark venha a calhar". O escuro atual é o padrão; o claro é a opção.
- Se o Bloco 03 · Fase 06 (cor por sinal) já foi feito, a paleta de cores de sinal ganha uma variante para o tema claro, com os mesmos nomes.
- Se o Bloco 03 · Fase 08 (exportar imagem) já foi feito, a opção de fundo claro da exportação passa a usar a paleta `light` daqui.
- A política de segurança da página não permite roteiro embutido no HTML; por isso o tema é aplicado no começo de `main.tsx`, antes de montar o React.

## Depende de

- Bloco 06 · Fase 02 (roteiros de interface).
- Bloco 01 · Fase 03 (tokens e `src/renderer/src/ui/theme.ts`), já concluída.

## Escopo

- Pode mexer: `src/renderer/src/app/` (`styles.css`, `App.tsx`), `src/renderer/src/main.tsx`, `src/renderer/src/ui/`, `src/renderer/src/features/waveform/` (`draw.ts`, `Waveform.tsx`, `theme.ts`), `src/renderer/src/features/editor/`, `src/renderer/src/features/transcript/` (`commands.ts`, `help.ts`), `src/shared/menu.ts`, `src/shared/contract.ts`, `src/main/app/` (`window.ts`, `settings.ts`), `src/main/ipc/handlers.ts`, `README.md` (só a tabela de comandos), `tests/`, `tests/ui/`.
- Não mexer: `src/main/ghdl/`, sessão salva do projeto, disposição dos painéis.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `npm run typecheck` termina com saída 0 e `npm test` passa.
- [ ] 2. Há teste (função pura de contraste em `tests/renderer/`) conferindo, para os dois temas, razão de contraste de pelo menos 4,5 entre `--text` e `--bg`, entre `--text` e `--panel`, e entre o traço da onda e o fundo da onda.
- [ ] 3. `grep -nE "#[0-9a-fA-F]{3,8}" src/renderer/src/app/styles.css` só encontra cores dentro dos dois blocos de definição de tema.
- [ ] 4. Roteiro `theme-switch` em `tests/ui/`: o comando `theme light` muda `document.documentElement.dataset.theme` para `light` e a cor de fundo calculada do corpo passa a ser clara; `theme dark` volta; `localStorage` guarda a escolha.
- [ ] 5. Há teste de `parseCommand` para `theme dark`, `theme light`, `theme system` e para um valor inválido (erro); `help.ts` e o `README.md` citam o comando.
- [ ] 6. `npm run test:ui` passa com todos os roteiros, e o relatório de retorno traz duas capturas da mesma tela com onda carregada, uma em cada tema.
