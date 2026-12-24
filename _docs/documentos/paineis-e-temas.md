# Painéis e temas

Como mudar os painéis de lugar, esconder e trazer de volta, deixar um painel ocupar a janela inteira e trocar entre o tema escuro e o claro.

## Como usar

A janela tem três painéis em volta do centro (editor e onda): **Project**, **Objects** e **Transcript**.

1. **Mover um painel**: arraste o cabeçalho dele. Aparecem três faixas (`Left`, `Right`, `Bottom`); solte sobre uma delas.
2. **Esconder**: clique em `⋯` no cabeçalho do painel e escolha `Hide`.
3. **Trazer de volta**: menu `View`, clique no nome do painel (`Project`, `Objects` ou `Transcript`).
4. **Maximizar**: duplo clique no cabeçalho. `Esc` ou outro duplo clique restaura.
5. **Trocar o tema**: `View → Theme: Light` (ou `Dark`, ou `System`).

## Detalhes

### Mover sem arrastar

O botão `⋯` do cabeçalho abre um menu com os três lugares possíveis e `Hide`. O lugar atual aparece marcado.

### Dois painéis no mesmo lugar

Mais de um painel pode ficar na mesma região. Ao arrastar, soltar sobre a primeira metade de um painel que já está lá coloca o novo antes dele; sobre a outra metade, depois.

Soltar fora das faixas, ou apertar `Esc` durante o arrasto, cancela.

### Tamanho das regiões

Arraste a divisória entre a região e o centro. Uma região não passa de 70% da janela.

### Maximizar

| Como | Efeito |
|---|---|
| duplo clique no cabeçalho do painel | o painel ocupa a área abaixo da barra de ferramentas |
| `Ctrl+Shift+M` (`View → Maximize Active Panel`) | maximiza o painel com o foco do teclado; sem foco em painel, o centro (editor e onda) |
| `Esc`, o mesmo atalho ou outro duplo clique | restaura |

O maximizado não é guardado: ao abrir o app de novo, a janela volta ao arranjo normal.

### O que fica guardado

O lugar de cada painel, quais estão escondidos, o tamanho das regiões e o tema escolhido continuam valendo na próxima vez que o app abrir.

`View → Reset Layout` devolve os painéis ao arranjo de fábrica.

### Temas

| Opção | No menu View | No Transcript |
|---|---|---|
| Escuro (o padrão) | `Theme: Dark` | `theme dark` |
| Claro | `Theme: Light` | `theme light` |
| O do sistema operacional | `Theme: System` | `theme system` |

O tema vale para a janela inteira: editor, onda, Transcript e menus. A opção ativa aparece marcada no menu.

## Erros comuns

| Mensagem ou sintoma | Causa | Saída |
|---|---|---|
| Um painel sumiu | foi escondido com `Hide` | `View`, clique no nome do painel; ou `View → Reset Layout` |
| O Transcript sumiu e não dá para digitar comandos | o painel está escondido | `View → Transcript` |
| O arranjo ficou confuso | muitos painéis na mesma região | `View → Reset Layout` |
| `Esc` restaurou o painel maximizado sem querer | o mesmo `Esc` que fecha a busca da onda ou a edição de um cursor também restaura | maximize de novo com duplo clique ou `Ctrl+Shift+M` |
| Duplo clique no cabeçalho do Project trocou de aba | o cabeçalho desse painel é feito das abas `Project`, `Library` e `sim` | use `Ctrl+Shift+M` com o painel em foco |
| `theme` com outro valor dá erro | só existem `dark`, `light` e `system` | use um dos três |
| O arranjo ou o tema voltou ao padrão sozinho | `npm run test:ui` usa as mesmas preferências do app e as reinicia | arrume de novo depois de rodar os testes |

## Ver também

- [Janela e menus](janela-e-menus.md): barra de menus e atalhos de teclado.
- [Projeto, compilação e simulação](projeto-e-simulacao.md): o que cada painel mostra.

[⬆️ Voltar ao README](../README.md)
