# Dúvidas · Versão melhorada do VHDL Sim

Plano em `_docs/_plan/Implementacao/` (5 blocos, 26 fases). Nenhuma decisão aberta; nenhuma fase bloqueada.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Motor de conversão de VHDL para circuito |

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


