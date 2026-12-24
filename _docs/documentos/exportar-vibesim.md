# Exportar para o vibesim

Como gravar uma entidade do projeto como circuito `.vsim`, que o vibesim abre, e qual dos dois modos de exportação escolher.

## Como usar

1. Abra o projeto e salve os arquivos (`Ctrl+S`). A exportação lê o que está gravado em disco.
2. Abra **File → Export to vibesim (.vsim)…**
3. Escolha a **entidade** a exportar. O app já sugere a que o testbench do Top instancia.
4. Escolha o **modo**: `Faithful` ou `Synthesized`. Sob cada um, o diálogo diz como fica o resultado (`Result:`) e o que ele aceita (`Accepts:`).
5. Clique em `Export…`, escolha onde gravar e abra o arquivo no vibesim.

Para experimentar, use o [projeto de demonstração](../../README.md#projeto-de-demonstração): a entidade `adder4` exporta nos dois modos.

## Detalhes

### Os dois modos

| | Faithful (fiel) | Synthesized (sintetizado) |
|---|---|---|
| Como funciona | lê o seu VHDL como está escrito | pede ao GHDL para sintetizar o projeto e exporta o resultado |
| Resultado | mesmos nomes de sinal, um bloco por entidade | mesmas portas e entidades; sinais internos com nomes gerados (`n7`, `n8`…) |
| Aceita | lógica concorrente, instâncias, registradores em molde fixo, `+`, `-` e comparações | qualquer VHDL que o GHDL sintetiza: `case`, `generate`, processos |
| Recusa | `case`, `generate`, processos combinacionais | latches, alta impedância, memórias, valor inicial diferente de zero |
| Precisa do GHDL | não | sim, e do projeto compilando |
| No Transcript | `export vsim -faithful` | `export vsim -synth` |

**Qual escolher:** comece pelo `Faithful`, que deixa o circuito parecido com o código. Se ele recusar, a mensagem aponta arquivo e linha e sugere o `Synthesized`.

O diálogo abre com o último modo usado. O arquivo gravado começa com um comentário dizendo o modo e a entidade:

```
# exported by VHDL Sim (Faithful mode) from adder4
```

### Pelo Transcript

```
export vsim -faithful adder4 adder4.vsim
```

| Parte | Se faltar |
|---|---|
| `-faithful` ou `-synth` | usa o último modo usado |
| entidade | a que o testbench do Top instancia, ou o próprio Top, se ele tiver portas |
| arquivo | abre o diálogo de salvar |

Caminho relativo parte da pasta do projeto.

## Erros comuns

| Mensagem ou sintoma | Causa | Saída |
|---|---|---|
| `arquivo:linha:1: …` no Transcript, seguido de `Try the Synthesized mode (export vsim -synth).` | o modo fiel encontrou VHDL que ele não aceita; nada foi gravado | exporte no modo `Synthesized`, ou reescreva o trecho indicado |
| `GHDL could not synthesize <entidade>` | o projeto não compila, ou tem algo que o GHDL não sintetiza (por exemplo, latch) | leia as linhas de erro do GHDL logo acima no Transcript e corrija |
| Opção `Synthesized` em cinza, com `GHDL not found` | o GHDL não está instalado | instale o GHDL ([README da raiz](../../README.md#instalação-no-wsl-ubuntu)) ou use o `Faithful` |
| `entity "<nome>" not found in project files` | nome de entidade errado no comando | confira o nome na aba **Library** |
| Problema apontando `<synthesized>` e um nome como `n39` | sinal com valor inicial diferente de zero; o GHDL não informa a linha do seu código | tire o valor inicial do sinal e use reset |
| O arquivo exportado não tem a mudança que acabei de fazer | o arquivo não foi salvo | `Ctrl+S` e exporte de novo |
| O testbench não aparece no circuito | só a entidade escolhida e o que ela usa são exportados | é o esperado: o vibesim tem os próprios estímulos |

## Ver também

- [Projeto, compilação e simulação](projeto-e-simulacao.md): compilar e escolher o Top.

[⬆️ Voltar ao README](../README.md)
