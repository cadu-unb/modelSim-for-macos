# Plano · Versão melhorada do VHDL Sim

Criado em 2026-12-10 pelo `planejador`. Decisões do usuário: [`_duvidas/2026-12-10-versao-melhorada.md`](../_duvidas/2026-12-10-versao-melhorada.md) (D1 fechada: exportação com dois modos, fiel e sintetizado, escolhidos a cada exportação).

Pedido: deixar a interface bonita, agradável e fluida no WSL; aproximar o app das funções do ModelSim; exportar VHDL lógico para o formato `.vsim` do vibesim.

## Blocos e fases

| Bloco | Fase | Título | Status | Depende de |
|---|---|---|---|---|
| 01 Casca da janela | [01](Bloco_01/Fase_01.md) | Janela sem moldura nativa fora do macOS e barra de título própria | aprovada com ressalvas | nada |
| | [02](Bloco_01/Fase_02.md) | Modelo único de menu e barra de menus própria | aprovada com ressalvas | 01·01 |
| | [03](Bloco_01/Fase_03.md) | Identidade visual (fontes, ícones, controles) | aprovada com ressalvas | 01·02 |
| 02 Fluidez | [01](Bloco_02/Fase_01.md) | Medir onde o tempo é gasto | aprovada com ressalvas | 01·01 |
| | [02](Bloco_02/Fase_02.md) | Onda sem re-renderizar o React a cada movimento | aprovada com ressalvas | 02·01 |
| | [03](Bloco_02/Fase_03.md) | Não elaborar de novo quando nada mudou | aprovada | nada |
| | [04](Bloco_02/Fase_04.md) | Analisar o VCD fora da thread da interface | aprovada com ressalvas | nada |
| | [05](Bloco_02/Fase_05.md) | Transcript em lote e sem pintar o que não aparece | aprovada | nada |
| 03 Janela de ondas | [01](Bloco_03/Fase_01.md) | Divisores na onda e lista de itens com tipos | pendente | nada |
| | [02](Bloco_03/Fase_02.md) | Seleção múltipla na lista de sinais | pendente | 03·01 |
| | [03](Bloco_03/Fase_03.md) | Grupos de sinais | pendente | 03·02 |
| | [04](Bloco_03/Fase_04.md) | Vários cursores, com nome e trava | pendente | 03·02 |
| | [05](Bloco_03/Fase_05.md) | Buscar por valor, por borda e por nome | pendente | 03·02 |
| | [06](Bloco_03/Fase_06.md) | Cor, altura e mais bases por sinal | pendente | 03·02 |
| | [07](Bloco_03/Fase_07.md) | Salvar e carregar o formato da onda (`wave.do`) | pendente | 03·01, 01·02 |
| | [08](Bloco_03/Fase_08.md) | Exportar a onda como imagem | pendente | 01·02 |
| 04 Janelas e comandos do ModelSim | [01](Bloco_04/Fase_01.md) | Abas laterais Project, Library e sim | pendente | nada |
| | [02](Bloco_04/Fase_02.md) | Painel Objects com valores e tipo de cada sinal | pendente | 04·01 |
| | [03](Bloco_04/Fase_03.md) | Compilar selecionado e compilar só o que mudou | pendente | 01·02 |
| | [04](Bloco_04/Fase_04.md) | Roteiros `.do` e comandos `examine`, `quit -sim`, `wave zoom`, `echo` | pendente | nada |
| 05 Exportar para o vibesim | [01](Bloco_05/Fase_01.md) | Modelo de circuito e gravador do formato `.vsim` | pendente | nada |
| | [02](Bloco_05/Fase_02.md) | Tradutor de VHDL estrutural e de fluxo de dados | pendente | 05·01 |
| | [03](Bloco_05/Fase_03.md) | Registradores e aritmética básica no tradutor | pendente | 05·02 |
| | [04](Bloco_05/Fase_04.md) | Exportar para o vibesim pela interface (modo fiel) | pendente | 05·02, 01·02 |
| | [05](Bloco_05/Fase_05.md) | Síntese pelo GHDL e tradução do resultado | pendente | 05·03 |
| | [06](Bloco_05/Fase_06.md) | Dois modos de exportação, com a diferença clara para o usuário | pendente | 05·04, 05·05 |

Ordem sugerida: blocos 01, 02, 03, 04, 05. O Bloco 05 · Fase 01 não depende de nada e pode ser feito a qualquer momento.

## Diagnóstico da interface atual

Lido no código em 2026-12-10 (`src/renderer/`, `src/main/app/`).

| Queixa | Causa encontrada | Onde | Tratado em |
|---|---|---|---|
| Moldura externa feia | A janela usa `titleBarStyle: 'hiddenInset'`, que só existe no macOS; no Linux aparece a moldura padrão do WSLg | `src/main/app/window.ts` | 01·01 |
| Espaço vazio à esquerda da barra | 84 px reservados para os botões de janela do Mac | `.toolbar` em `styles.css` | 01·01 |
| Janela pode abrir maior que a tela | Tamanho fixo de 1500×940 | `src/main/app/window.ts` | 01·01 |
| Menus superiores ruins | Menu nativo do Electron (GTK no Linux), lento sob WSLg e fora do estilo do app | `src/main/app/menu.ts` | 01·02 |
| Aparência destoante | Fontes `-apple-system` e `Menlo` não existem no Ubuntu; ícones são emoji; dicas mostram `⌘` | `styles.css`, `Toolbar.tsx`, `draw.ts` | 01·03 |
| Pouca fluidez geral | Suspeita principal: OpenGL por software no WSL2 (a mesma causa travava o vibesim; ver abaixo). A confirmar por medição | ambiente | 02·01 |
| Arrastar o cursor na onda | Cada movimento do mouse muda estado do React e re-renderiza a janela de ondas inteira | `Waveform.tsx` | 02·02 |
| Espera a cada `run` | Toda execução refaz a elaboração e a ligação do executável, mesmo sem mudança no código | `src/main/ghdl/simulate.ts` | 02·03 |
| Travada ao carregar ondas grandes | O VCD (até 200 MB) é analisado na thread da interface | `useSimulation.ts`, `vcd.ts` | 02·04 |
| Transcript pesado com muita saída | Uma renderização por linha recebida; até 5000 linhas pintadas | `useTranscript.ts`, `Transcript.tsx` | 02·05 |

## Referência: branch `wsl2-fixes` do vibesim

Indicada pelo usuário. Está no mesmo commit (`7fe8a0a`) do código de onde a especificação do `.vsim` foi lida. O que foi aproveitado de `docs/WSL.md` e `CHANGELOG.md` de lá:

| Lição do vibesim no WSL2 | Uso neste plano |
|---|---|
| Janela travada por OpenGL por software; `GALLIUM_DRIVER=d3d12` usa a placa de vídeo do Windows | medição comparativa em 02·01 |
| Janela inicial maior que telas de 1366×768; limite de 90% da menor tela | mesma regra em 01·01 |
| Diálogos de arquivo do SDL3 não aparecem sem `zenity` | a conferir aqui: o Electron usa diálogos GTK próprios; se algum diálogo de abrir ou salvar não aparecer no WSL, registrar como armadilha |
| Deslocamento do mouse em segundo monitor (problema do WSLg) | registrado como problema conhecido em 01·01 |
| Mudanças pequenas e separadas, com `CHANGELOG.md` relativo ao projeto original | mesmo critério: uma fase por mudança, e a `escriba` registra cada bloco |

## Funções do ModelSim: o que entra e o que fica de fora

Levantamento feito a partir da lista "o que o app não tem" do README original e do conhecimento do planejador sobre o ModelSim; não houve consulta à internet.

| Função do ModelSim | Situação |
|---|---|
| Divisores, grupos, seleção múltipla, vários cursores, busca, cor e base por sinal, `wave.do`, exportar imagem | Bloco 03 |
| Abas Project / Library / sim, painel Objects com valores, Compile Selected / Out-of-Date, roteiros `.do`, `examine`, `quit -sim`, `wave zoom` | Bloco 04 |
| Esquemático do projeto | coberto de outra forma pelo Bloco 05: o circuito é aberto no vibesim |
| Force em sinais internos | fora deste plano: exige nomes externos do VHDL-2008 e conhecer o tipo de cada sinal interno; pede uma prova de viabilidade com o GHDL antes |
| Arquivos de onda `.ghw`, exibição analógica, janela List, janela Memory | fora deste plano; candidatos a um bloco futuro |
| Breakpoints, execução passo a passo, continuar a simulação de onde parou | não é possível com o GHDL, que executa a simulação de uma vez |
| Verilog / SystemVerilog, cobertura de código, Tcl completo | fora do alcance do GHDL ou do app |

## Premissas gerais do plano

- Tema escuro único, mantendo as cores da onda (fundo preto, traço verde), que são a identidade do ModelSim.
- Nenhuma dependência nova em `package.json`.
- As regras de camadas de `docs/arquitetura.md` continuam valendo e são cobradas por `tests/architecture.test.ts`.
- A interface é conferida pelo smoke test que já existe (`src/main/app/smoke.ts`), que avalia uma expressão na página e imprime o resultado; cada fase traz o comando.
