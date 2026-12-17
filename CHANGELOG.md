# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Revisa o plano depois dos blocos 01 e 02
Decisões D2 a D5 fechadas; ordem nova e fases novas (testes de interface, arranjo dos painéis, temas, Start Simulation). Cole:

```bash
git add CHANGELOG.md _docs/_plan
git commit -F - <<'EOF'
plan: revisa o plano depois dos blocos 01 e 02

- decisões D2 a D5 registradas; ordem de execução 06, 03, 07, 04, 05
- bloco 06: pendências dos blocos 01 e 02 e testes de interface em tela virtual (npm run test:ui)
- bloco 07 novo: painéis que mudam de lugar, arrastar para encaixar, tema claro e escuro
- bloco 04 ganha o diálogo Start Simulation; bloco 03 ganha a tabela de posições das linhas e a pintura rápida de ondas grandes
- fases de interface passam a exigir roteiro de interface e captura de tela
EOF
git push origin main
```

## A fazer

Em ordem de execução. Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 06 · Arremates**: pendências dos blocos 01 e 02 (`Ctrl+W`, tecla segurada, erro de sessão no terminal, documento de arquitetura) e testes de interface que rodam sem abrir janela.
- **Bloco 03 · Janela de ondas**: divisores, seleção múltipla, grupos, vários cursores, busca, cor e base por sinal, `wave.do`, exportar imagem, pintura rápida de ondas grandes.
- **Bloco 07 · Arranjo e temas**: painéis que mudam de lugar, somem e voltam; arrastar para encaixar; tema claro e tema escuro.
- **Bloco 04 · Janelas e comandos do ModelSim**: abas Project / Library / sim, painel Objects com valores, compilar só o que mudou, roteiros `.do`, diálogo Start Simulation.
- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-10 · `ef5322c` · feat: implementa o bloco 02 (fluidez) (2º commit: revisão do plano e dúvidas D2 a D5)
- 2026-12-10 · `201a344` · feat: implementa o bloco 02 (fluidez)
- 2026-12-10 · `a828fb2` · feat: implementa o bloco 01 (casca da janela)
- 2026-12-10 · `fde3800` · plan: projeta a versão melhorada e prepara o fork para o WSL (2º commit: retornos e verificações parciais do bloco 01)
- 2026-12-10 · `d37d496` · plan: projeta a versão melhorada e prepara o fork para o WSL
