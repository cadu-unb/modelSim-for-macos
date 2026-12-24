# VHDL Sim · manual de uso

Como usar o VHDL Sim no Ubuntu (WSL). A instalação está no [README da raiz](../README.md#instalação-no-wsl-ubuntu).

## Comandos principais

| Quero… | Comando | Detalhes |
|---|---|---|
| Abrir o projeto de demonstração | `npm run demo` | [README da raiz](../README.md#projeto-de-demonstração) |
| Abrir o app | `npm run dev` | [Janela e menus](documentos/janela-e-menus.md) |
| Abrir o app com a moldura do sistema | `VHDLSIM_NATIVE_FRAME=1 npm run dev` | [Janela e menus](documentos/janela-e-menus.md#moldura-do-sistema) |
| Ver quanto tempo cada etapa leva | `VHDLSIM_PERF=1 npm run dev` | [Medir o desempenho](documentos/medir-desempenho.md) |
| Trocar o tema de cores | `View → Theme: Light` ou `theme light` (no Transcript) | [Painéis e temas](documentos/paineis-e-temas.md#temas) |
| Voltar os painéis ao lugar | `View → Reset Layout` | [Painéis e temas](documentos/paineis-e-temas.md#o-que-fica-guardado) |
| Exportar um circuito para o vibesim | `File → Export to vibesim (.vsim)…` | [Exportar para o vibesim](documentos/exportar-vibesim.md) |
| Guardar o arranjo da onda | `write format wave wave.do` (no Transcript) | [Janela de ondas](documentos/janela-de-ondas.md#formato-da-onda-wavedo) |
| Compilar só o que mudou | `Ctrl+B` | [Projeto, compilação e simulação](documentos/projeto-e-simulacao.md#três-formas-de-compilar) |
| Compilar tudo do zero | `Ctrl+Shift+B` | [Projeto, compilação e simulação](documentos/projeto-e-simulacao.md#três-formas-de-compilar) |
| Escolher o que simular | `Simulate → Start Simulation…` | [Projeto, compilação e simulação](documentos/projeto-e-simulacao.md#diálogo-start-simulation) |
| Repetir uma sequência de comandos | `do run.do` (no Transcript) | [Projeto, compilação e simulação](documentos/projeto-e-simulacao.md#roteiros-do) |
| Simular | `F9` | [Janela e menus](documentos/janela-e-menus.md#atalhos) |

## Documentos

- [Janela e menus](documentos/janela-e-menus.md): mover e redimensionar a janela, usar a barra de menus e os atalhos de teclado.
- [Painéis e temas](documentos/paineis-e-temas.md): mover, esconder e maximizar os painéis; tema escuro, claro ou o do sistema.
- [Medir o desempenho](documentos/medir-desempenho.md): ligar as linhas de tempo no Transcript e conferir se a placa de vídeo está em uso.
- [Projeto, compilação e simulação](documentos/projeto-e-simulacao.md): abas Project, Library e sim, painel Objects, formas de compilar, diálogo Start Simulation e roteiros `.do`.
- [Exportar para o vibesim](documentos/exportar-vibesim.md): gravar uma entidade como `.vsim` e escolher entre o modo fiel e o sintetizado.
- [Janela de ondas](documentos/janela-de-ondas.md): selecionar e agrupar sinais, cursores, busca, cores e bases, `wave.do` e exportar imagem.
