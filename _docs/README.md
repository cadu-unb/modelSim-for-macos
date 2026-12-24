# VHDL Sim · manual de uso

Como usar o VHDL Sim no Ubuntu (WSL). A instalação está no [README da raiz](../README.md#instalação-no-wsl-ubuntu).

## Comandos principais

| Quero… | Comando | Detalhes |
|---|---|---|
| Abrir o app | `npm run dev` | [Janela e menus](documentos/janela-e-menus.md) |
| Abrir o app com a moldura do sistema | `VHDLSIM_NATIVE_FRAME=1 npm run dev` | [Janela e menus](documentos/janela-e-menus.md#moldura-do-sistema) |
| Ver quanto tempo cada etapa leva | `VHDLSIM_PERF=1 npm run dev` | [Medir o desempenho](documentos/medir-desempenho.md) |
| Guardar o arranjo da onda | `write format wave wave.do` (no Transcript) | [Janela de ondas](documentos/janela-de-ondas.md#formato-da-onda-wavedo) |
| Compilar o projeto | `Ctrl+B` | [Janela e menus](documentos/janela-e-menus.md#atalhos) |
| Simular | `F9` | [Janela e menus](documentos/janela-e-menus.md#atalhos) |

## Documentos

- [Janela e menus](documentos/janela-e-menus.md): mover e redimensionar a janela, usar a barra de menus e os atalhos de teclado.
- [Medir o desempenho](documentos/medir-desempenho.md): ligar as linhas de tempo no Transcript e conferir se a placa de vídeo está em uso.
- [Janela de ondas](documentos/janela-de-ondas.md): selecionar e agrupar sinais, cursores, busca, cores e bases, `wave.do` e exportar imagem.
