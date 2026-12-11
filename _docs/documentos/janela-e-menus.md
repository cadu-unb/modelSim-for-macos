# Janela e menus

Como mover a janela do VHDL Sim, usar a barra de menus e os atalhos de teclado no Ubuntu (WSL).

## Como usar

No terminal do Ubuntu, na pasta do projeto:

```bash
npm run dev
```

1. A janela abre sem a moldura do Windows. A faixa do topo é a **barra de título**: nela ficam os menus, o nome do app e, à direita, os botões de minimizar, maximizar e fechar.
2. Para **mover** a janela, arraste a barra de título por uma área vazia.
3. Para **maximizar ou restaurar**, dê duplo clique na barra de título ou use o botão do meio.
4. Para abrir um **menu**, clique no nome dele (`File`, `Compile`, `Simulate`, `View`, `Help`). Com um menu aberto, passar o mouse sobre outro nome troca de menu.
5. Para **fechar** o menu sem escolher nada, aperte `Esc` ou clique fora.

## Detalhes

### Menus pelo teclado

Com um menu aberto:

| Tecla | Efeito |
|---|---|
| `↓` / `↑` | percorre os itens |
| `→` / `←` | vai para o menu vizinho |
| `Enter` | executa o item marcado |
| `Esc` | fecha o menu |

Itens em cinza estão desabilitados naquele momento. Por exemplo: `Save` só fica ativo com um arquivo alterado, e `Break` só durante uma simulação.

### Atalhos

O atalho de cada item aparece ao lado dele no menu, e também na dica dos botões da barra de ferramentas.

| Menu | Item | Atalho |
|---|---|---|
| File | New Project… | `Ctrl+Shift+N` |
| File | Open Project Folder… | `Ctrl+O` |
| File | Add VHDL File to Project… | `Ctrl+Alt+O` |
| File | New VHDL File… | `Ctrl+N` |
| File | Save | `Ctrl+S` |
| File | Open Waveform (VCD)… | `Ctrl+Shift+O` |
| Compile | Compile All | `Ctrl+B` |
| Simulate | Run (run length) | `F9` |
| Simulate | Run -All | `Shift+F9` |
| Simulate | Break | `Ctrl+.` |
| Simulate | Restart | `Ctrl+R` |
| View | Toggle Full Screen | `F11` |
| View | Zoom In / Zoom Out / Actual Size | `Ctrl+=` / `Ctrl+-` / `Ctrl+0` |

`File → Close Window` fecha o app e não tem atalho. `Help → GHDL Documentation` abre a documentação do GHDL no navegador.

Copiar, colar, recortar e desfazer funcionam no editor com os atalhos de sempre (`Ctrl+C`, `Ctrl+V`, `Ctrl+X`, `Ctrl+Z`), mesmo sem um menu Edit.

### Tamanho da janela

A janela abre com 1500×940 pontos, ou menor quando a tela não comporta: o tamanho inicial nunca passa de 90% da menor tela ligada ao computador.

### Moldura do sistema

Se a janela sem moldura der problema (por exemplo, não redimensionar pelas bordas), abra o app com a moldura do sistema:

```bash
VHDLSIM_NATIVE_FRAME=1 npm run dev
```

Nesse modo os botões de janela e a barra de menus do app não aparecem. Os atalhos de teclado continuam funcionando.

## Erros conhecidos

- Segurar uma tecla de atalho repete a ação (por exemplo, o zoom avança várias vezes) → o app executa o atalho a cada repetição do teclado → aperte e solte.
- `Ctrl+W` não fecha a janela → o item `Close Window` não tem atalho → use o botão de fechar ou `File → Close Window`.

## Ver também

- [README da raiz](../../README.md): instalação, primeiro projeto e comandos do Transcript.

[⬆️ Voltar ao README](../README.md)
