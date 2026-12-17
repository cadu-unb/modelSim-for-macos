# Dúvidas · Versão melhorada do VHDL Sim

Plano em `_docs/_plan/Implementacao/` (5 blocos, 26 fases; blocos 01 e 02 concluídos). As decisões D2 a D5, vindas da revisão do plano feita depois dos dois primeiros blocos, foram respondidas pelo usuário no próprio arquivo e fechadas em 2026-12-17. Nenhuma decisão aberta.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Motor de conversão de VHDL para circuito |
| [2](#d2) | ✅ | Qual bloco vem agora |
| [3](#d3) | ✅ | Desenho da interface antes de mais telas |
| [4](#d4) | ✅ | Testes de interface sem abrir janelas |
| [5](#d5) | ✅ | Devolver mudanças ao projeto original |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

<a id="d1"></a>
## 1 · ✅ Motor de conversão de VHDL para circuito

**Contexto:** exportar para `.vsim` exige transformar o VHDL em portas lógicas, multiplexadores e registradores. Há dois caminhos, e eles produzem circuitos diferentes para o mesmo código. Exemplo: um somador completo feito de dois meio somadores pode chegar ao vibesim como "dois blocos `half_adder` e uma porta OR" ou como "uma malha de portas sem os blocos".

- **A · Tradutor próprio de um subconjunto** ⭐ O app lê o VHDL diretamente e aceita: atribuições concorrentes com operadores lógicos, `when … else`, `with … select`, instâncias, registradores em molde fixo, soma, subtração e comparações.
  👍 O circuito espelha o código: mesmos nomes de sinais, cada entidade vira um bloco no vibesim. Previsível e sem depender de formato de saída de outra ferramenta. Mensagem clara, com arquivo e linha, para o que não é aceito.
  👎 Recusa tudo o que sai do subconjunto (processos combinacionais, `case`, `generate`).
- **B · Síntese pelo GHDL (`ghdl --synth`)** O GHDL sintetiza o projeto e o app converte a lista de portas resultante.
  👍 Aceita qualquer VHDL sintetizável, inclusive comportamental.
  👎 O circuito sai com a estrutura e os nomes escolhidos pelo sintetizador, menos parecido com o código do aluno. Depende do formato de saída do GHDL, que ainda precisa ser validado na versão 5.0.1 instalada. A hierarquia pode ser achatada.
- **C · A agora e B depois** O tradutor próprio primeiro; a síntese pelo GHDL como segundo modo, só para o que A recusar.
  👍 Junta fidelidade no caso simples e cobertura no caso geral.
  👎 Dois motores para manter; mais fases.

⭐ **Recomendação:** A. O pedido fala em funções "suficientemente lógicas e pouco comportamentais", que é o subconjunto de A, e para estudo vale mais ver no vibesim o circuito que se escreveu.

❓ **Pergunta:** A, B ou C?

📝 **Decisão (2026-12-10):** C, com escolha explícita do modo a cada exportação. Fala do usuário: "Eu quero C, mas eu quero C com essa questão de eu poder escolher se eu quero uma coisa que vai ignorar o case e o generate, ou se eu quero uma coisa que consegue sintetizar qualquer tipo de VHDL. Eu preciso, na hora de solicitar que seja exportado no formato vsim, que ele seja capaz de me dar as duas opções. E que fique claro isso para o usuário."

Como ficou no plano:

- Modo **Faithful** (fiel): tradutor próprio; mantém nomes e hierarquia. Fases 05·02 e 05·03.
- Modo **Synthesized** (sintetizado): o GHDL sintetiza (`ghdl synth --out=raw-vhdl`) e o resultado passa pelo mesmo tradutor. Fase 05·05. Viabilidade conferida no GHDL 5.0.1 com `case`, `generate`, hierarquia e contador.
- A escolha aparece no diálogo de exportação, com o que cada modo aceita e produz; o modo usado é citado no Transcript e no arquivo gravado. Fases 05·04 e 05·06.

📝 **Confirmação (2026-12-10):** a anotação "[User] - A;" acima foi escrita antes; perguntado de novo, o usuário confirmou **C** (dois modos). O plano não muda.

💡 Interpretação do planejador sobre "ignorar o case e o generate": o modo fiel **recusa** o projeto que tem essas construções, listando arquivo e linha, e sugere o modo sintetizado; ele não exporta pulando os trechos, porque o circuito simularia diferente do VHDL sem avisar.

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · ✅ Qual bloco vem agora

**Contexto:** a ordem original era 03 (ondas), 04 (janelas do ModelSim), 05 (exportar `.vsim`). A exportação é a única função que você pediu por nome e que o ModelSim não tem, e ela não depende dos blocos 03 e 04: o motor é código puro, e a interface só precisa do menu, que já existe.

- **A · Bloco 05 agora** ⭐ Exportação `.vsim` primeiro; depois ondas e janelas.
  👍 Entrega logo a função mais desejada; não mexe na janela de ondas, então não atrapalha uma revisão de desenho (D3) feita em paralelo.
  👎 A janela de ondas continua como está por mais tempo.
- **B · Manter a ordem** 03, 04, 05.
  👍 Segue o plano escrito.
  👎 A exportação fica por último, depois de 12 fases de interface.
- **C · Só o motor do 05 agora** (fases 05·01, 05·02, 05·03, 05·05), interface da exportação depois do desenho.
  👍 Adianta a parte sem tela.
  👎 Nada utilizável até a interface entrar.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

> [User] - B;

📝 **Decisão (2026-12-17):** B, manter a ordem. Resposta do usuário: "B". Ordem de execução resultante: 06 (arremates e testes de interface), 03 (ondas), 07 (arranjo dos painéis e temas), 04 (janelas e comandos do ModelSim), 05 (exportar `.vsim`). Os blocos 06 e 07 nasceram da revisão e das respostas às D3 e D4; a ordem relativa 03, 04, 05 é a escolhida.

[⬆️ Voltar ao índice](#indice)

<a id="d3"></a>
## 3 · ✅ Desenho da interface antes de mais telas

**Contexto:** o pedido era uma interface "bonita, agradável, fluida". O Bloco 01 trocou moldura, menus, fontes e ícones, mas ninguém avaliou o resultado com os olhos: os verificadores conferem texto e números, não aparência. A captura tirada em 2026-12-10 mostra uma interface correta e ainda sem acabamento: painel de arquivos estreito com nomes cortados ("coun…", "TESTBENCHE"), coluna de sinais larga com espaço sobrando, barra de ferramentas com todos os botões no mesmo peso. Os blocos 03 e 04 vão acrescentar painéis e barras sobre esse desenho.

- **A · Desenho aprovado antes** ⭐ O planejador prepara duas propostas de tela (imagem navegável, sem código do app) com disposição dos painéis, hierarquia da barra de ferramentas e janela de ondas; você escolhe e ajusta; as fases de interface passam a seguir essa referência.
  👍 "Bonito" deixa de ser adivinhação; evita refazer telas dos blocos 03 e 04.
  👎 Um passo a mais antes de codar interface.
- **B · Seguir sem desenho**, corrigindo só os defeitos vistos na captura (nomes cortados, larguras).
  👍 Mais rápido agora.
  👎 Risco de terminar com muitas funções e a mesma cara.
- **C · Você traz a referência** (capturas de um app de que gosta, ou do próprio ModelSim) e as fases seguem isso.
  👍 Vai direto ao seu gosto.
  👎 Depende do seu tempo.

⭐ **Recomendação:** A, em paralelo com o Bloco 05 (D2 · A).

❓ **Pergunta:** A, B ou C?

> [User] - essa é uma pergunta difícil, eu acho que você está caminhando na direção certa, poderia haver mais flexibilidade no arranjo das janelas, mas a escolha de cores parece boa para uma versão base padrão, quem sabe a possibilidade de personalizar com uma versão light e uma versão Dark venha a calhar... Uma coisa que eu senti falta é que na hora de iniciar uma simulação, a gente não escolhe se é o work, se é algum outro pacote, sabe? A gente não tem uma janela onde que a gente diz também a resolução da simulação. Eu senti falta disso, sabe, em relação ao modelSim originalmente. A ideia de adicionar as capturas de tela é válida, eu posso pensar. O problema é que o modelSim em si, ele é uma interface datada e feia.;

📝 **Decisão (2026-12-17):** seguir sem etapa de maquete, com três acréscimos pedidos na resposta. Resposta do usuário: "eu acho que você está caminhando na direção certa, poderia haver mais flexibilidade no arranjo das janelas, mas a escolha de cores parece boa para uma versão base padrão, quem sabe a possibilidade de personalizar com uma versão light e uma versão Dark venha a calhar... na hora de iniciar uma simulação, a gente não escolhe se é o work, se é algum outro pacote. A gente não tem uma janela onde a gente diz também a resolução da simulação. (...) A ideia de adicionar as capturas de tela é válida (...). O problema é que o ModelSim em si é uma interface datada e feia."

Como ficou no plano:

- Arranjo flexível dos painéis: Bloco 07 · Fases 01 e 02.
- Tema claro e tema escuro, com o escuro atual como padrão: Bloco 07 · Fase 03.
- Diálogo Start Simulation, com biblioteca, unidade, arquitetura e unidade de tempo: Bloco 04 · Fase 05.
- Capturas de tela: cada fase de interface anexa a captura gerada pelo roteiro de interface ao relatório.
- O ModelSim é referência de funções, não de aparência.

⚠️ Limite técnico conferido em 2026-12-17: o GHDL 5.0.1 instalado (backend LLVM) recusa `--time-resolution`; a resolução da simulação é sempre 1 fs. O diálogo mostra isso e oferece a unidade padrão dos tempos digitados. Outras bibliotecas além de `work` ficam fora deste plano.

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · ✅ Testes de interface sem abrir janelas

**Contexto:** a conferência da interface usa o smoke test, que abre a janela do app na sua tela. Duas vezes a janela pegou teclas que você digitava em outro lugar e gravou lixo em `examples/counter/counter.vhd`. Além disso, não existe teste automático de interface: a regressão da rolagem do Transcript (Bloco 02 · Fase 05) só foi pega porque o verificador montou uma sonda por conta própria.

- **A · Tela virtual e roteiros de interface** ⭐ Você instala o `xvfb` (`sudo apt install xvfb`); o smoke passa a rodar em uma tela virtual, invisível; uma fase nova cria roteiros de interface (abrir projeto, simular, mover cursor, rolar Transcript) que rodam com `npm run test:ui`, sem dependência nova no `package.json`.
  👍 Nenhuma janela pisca na sua tela; os comportamentos de interface passam a ter teste que qualquer fase roda.
  👎 Um pacote do sistema a instalar e uma fase de infraestrutura.
- **B · A, mais uma biblioteca de teste de interface** (Playwright).
  👍 Roteiros mais fáceis de escrever, com mouse e teclado de verdade.
  👎 Dependência de desenvolvimento nova e pesada.
- **C · Como está**, com a regra de usar cópia temporária do projeto.
  👍 Nada a instalar.
  👎 Janelas continuam abrindo enquanto um bloco roda; interface sem teste de regressão.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

> [User] - A ou B, aquilo que for mais eficiente e trouxer os melhores resultados...;

📝 **Decisão (2026-12-17):** A, escolhida pelo planejador por delegação. Resposta do usuário: "A ou B, aquilo que for mais eficiente e trouxer os melhores resultados". A opção A não acrescenta dependência e o `xvfb` já está instalado (`/usr/bin/xvfb-run`). Vira o Bloco 06 · Fase 02; a opção B (Playwright) fica como possibilidade se os roteiros se mostrarem difíceis de escrever.

[⬆️ Voltar ao índice](#indice)

<a id="d5"></a>
## 5 · ✅ Devolver mudanças ao projeto original

**Contexto:** nada do que foi feito pôde ser testado em macOS. No Mac, o Bloco 01 mudou atalhos do menu View (tela cheia virou `F11`, DevTools virou ⇧⌘I, sumiram Reload e Force Reload) e aplicou um recuo na barra de título que nunca foi visto em um Mac. Se a ideia for oferecer as melhorias ao Samuel, o comportamento no macOS precisa ficar igual ao original; se o fork for só para o WSL, isso pode ser deixado como está.

- **A · Sim, quero poder devolver** O plano ganha uma fase para restaurar no macOS o menu View original e isolar as mudanças por plataforma; as próximas fases passam a ter a regra "no macOS nada muda sem necessidade".
  👍 Mantém a porta aberta com o autor original.
  👎 Código com mais ramos por plataforma; não temos Mac para testar, alguém teria de testar lá.
- **B · Não, o fork segue só para WSL** ⭐
  👍 Menos cuidado por fase; o README já diz que quem usa macOS deve usar o original.
  👎 Quanto mais o fork anda, mais difícil devolver depois.
- **C · Só o que não tem tela** (motor de exportação `.vsim`, reaproveitamento da elaboração, worker do VCD), que não depende de plataforma.
  👍 Devolve o que tem menos risco.
  👎 Exige separar essas partes em commits próprios.

⭐ **Recomendação:** B agora, com C como possibilidade depois; mas esta é a decisão mais pessoal das quatro.

❓ **Pergunta:** A, B ou C?

> [User] - Para mim não importa o MacOS, esse projeto é praticamente um port para WSL2/Ubuntu...;

📝 **Decisão (2026-12-17):** B, o fork segue só para WSL2/Ubuntu. Resposta do usuário: "Para mim não importa o macOS, esse projeto é praticamente um port para WSL2/Ubuntu". As fases não precisam preservar o comportamento no macOS; o código específico de macOS que já existe não é removido, só deixa de ser critério.

[⬆️ Voltar ao índice](#indice)
