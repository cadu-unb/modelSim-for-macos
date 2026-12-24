# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Implementa o bloco 03 (janela de ondas)
Nove fases aprovadas: organização dos sinais, cursores, busca, estilo, `wave.do`, imagem e pintura rápida. Cole:

```bash
git add CHANGELOG.md README.md src/main/ipc src/shared src/renderer/src tests _docs/README.md _docs/documentos _docs/_plan
git commit -F - <<'EOF'
feat: implementa o bloco 03 (janela de ondas)

- divisores e grupos de sinais; seleção múltipla com Ctrl e Shift
- vários cursores com nome e trava, e a diferença entre vizinhos
- busca por nome de sinal, por valor e por borda (Ctrl+F)
- cor, altura e bases octal e ASCII por sinal
- salvar e carregar o formato da onda em wave.do, na sintaxe do ModelSim
- exportar a onda como imagem PNG, com fundo escuro ou claro
- pintura da onda limitada pela largura da tela, para arquivos grandes
- nove roteiros de interface novos; manual ganha o documento da janela de ondas
EOF
git push origin main
```

## A fazer

Em ordem de execução. Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 07 · Arranjo e temas**: painéis que mudam de lugar, somem e voltam; arrastar para encaixar; tema claro e tema escuro.
- **Bloco 04 · Janelas e comandos do ModelSim**: abas Project / Library / sim, painel Objects com valores, compilar só o que mudou, roteiros `.do`, diálogo Start Simulation.
- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-17 · `108647e` · feat: implementa o bloco 06 (arremates e testes de interface)
- 2026-12-17 · `3443bdf` · plan: revisa o plano depois dos blocos 01 e 02 (2º commit: retornos e verificação parciais do bloco 06)
- 2026-12-17 · `d9d545e` · plan: revisa o plano depois dos blocos 01 e 02
- 2026-12-10 · `ef5322c` · feat: implementa o bloco 02 (fluidez) (2º commit: revisão do plano e dúvidas D2 a D5)
- 2026-12-10 · `201a344` · feat: implementa o bloco 02 (fluidez)
- 2026-12-10 · `a828fb2` · feat: implementa o bloco 01 (casca da janela)
- 2026-12-10 · `fde3800` · plan: projeta a versão melhorada e prepara o fork para o WSL (2º commit: retornos e verificações parciais do bloco 01)
- 2026-12-10 · `d37d496` · plan: projeta a versão melhorada e prepara o fork para o WSL
