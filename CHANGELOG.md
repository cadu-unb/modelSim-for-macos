# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Implementa o bloco 07 (arranjo e temas)
Três fases aprovadas: painéis móveis, arrastar e maximizar, tema claro e escuro. Cole:

```bash
git add CHANGELOG.md README.md src/main src/shared src/renderer/src tests _docs/README.md _docs/documentos _docs/_plan
git commit -F - <<'EOF'
feat: implementa o bloco 07 (arranjo e temas)

- painéis Project, Objects e Transcript mudam de região, somem e voltam
- arrastar o cabeçalho do painel para encaixar à esquerda, à direita ou embaixo
- maximizar painel com duplo clique ou Ctrl+Shift+M; Esc restaura
- arranjo guardado entre sessões; View > Reset Layout volta ao padrão
- tema escuro, claro ou o do sistema, pelo menu View ou pelo comando theme
- cores da interface, da onda e do editor reunidas em dois blocos de tema
- seis roteiros de interface novos; manual ganha o documento de painéis e temas
EOF
git push origin main
```

## A fazer

Em ordem de execução. Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-24 · `174d6fe` · feat: implementa o bloco 04 (janelas e comandos do ModelSim)
- 2026-12-24 · `35230b2` · feat: implementa o bloco 03 (janela de ondas)
- 2026-12-17 · `108647e` · feat: implementa o bloco 06 (arremates e testes de interface)
- 2026-12-17 · `3443bdf` · plan: revisa o plano depois dos blocos 01 e 02 (2º commit: retornos e verificação parciais do bloco 06)
- 2026-12-17 · `d9d545e` · plan: revisa o plano depois dos blocos 01 e 02
- 2026-12-10 · `ef5322c` · feat: implementa o bloco 02 (fluidez) (2º commit: revisão do plano e dúvidas D2 a D5)
- 2026-12-10 · `201a344` · feat: implementa o bloco 02 (fluidez)
- 2026-12-10 · `a828fb2` · feat: implementa o bloco 01 (casca da janela)
- 2026-12-10 · `fde3800` · plan: projeta a versão melhorada e prepara o fork para o WSL (2º commit: retornos e verificações parciais do bloco 01)
- 2026-12-10 · `d37d496` · plan: projeta a versão melhorada e prepara o fork para o WSL
