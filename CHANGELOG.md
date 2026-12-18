# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Implementa o bloco 06 (arremates e testes de interface)
Pendências dos blocos 01 e 02 fechadas e testes de interface rodando em tela virtual; duas fases aprovadas com ressalvas. Cole:

```bash
git add CHANGELOG.md package.json scripts/ui-test.mjs src/main src/shared src/renderer/src tests docs/arquitetura.md _docs/documentos _docs/_plan
git commit -F - <<'EOF'
feat: implementa o bloco 06 (arremates e testes de interface)

- npm run test:ui: roteiros de interface em tela virtual (xvfb), sobre cópia temporária do exemplo, com captura de tela
- cinco roteiros iniciais: barra de título e menus, simular, arrastar cursor, rolagem do Transcript, atalho de compilar
- Ctrl+W fecha a janela; segurar um atalho não repete a ação
- abrir projeto sem sessão salva não imprime mais erro no terminal
- limpar ou reiniciar durante a carga de uma onda não pinta a onda antiga
- elaboração que falha não deixa executável antigo marcado como válido
- docs/arquitetura.md atualizado com o que os blocos 01 e 02 criaram
EOF
git push origin main
```

## A fazer

Em ordem de execução. Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 03 · Janela de ondas**: divisores, seleção múltipla, grupos, vários cursores, busca, cor e base por sinal, `wave.do`, exportar imagem, pintura rápida de ondas grandes.
- **Bloco 07 · Arranjo e temas**: painéis que mudam de lugar, somem e voltam; arrastar para encaixar; tema claro e tema escuro.
- **Bloco 04 · Janelas e comandos do ModelSim**: abas Project / Library / sim, painel Objects com valores, compilar só o que mudou, roteiros `.do`, diálogo Start Simulation.
- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-17 · `3443bdf` · plan: revisa o plano depois dos blocos 01 e 02 (2º commit: retornos e verificação parciais do bloco 06)
- 2026-12-17 · `d9d545e` · plan: revisa o plano depois dos blocos 01 e 02
- 2026-12-10 · `ef5322c` · feat: implementa o bloco 02 (fluidez) (2º commit: revisão do plano e dúvidas D2 a D5)
- 2026-12-10 · `201a344` · feat: implementa o bloco 02 (fluidez)
- 2026-12-10 · `a828fb2` · feat: implementa o bloco 01 (casca da janela)
- 2026-12-10 · `fde3800` · plan: projeta a versão melhorada e prepara o fork para o WSL (2º commit: retornos e verificações parciais do bloco 01)
- 2026-12-10 · `d37d496` · plan: projeta a versão melhorada e prepara o fork para o WSL
