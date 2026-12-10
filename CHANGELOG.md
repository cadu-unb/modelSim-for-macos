# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Projeta a versão melhorada e prepara o fork para o WSL
Planejamento escrito (5 blocos, 26 fases) e README refeito para o fork. Cole:

```bash
git add CHANGELOG.md README.md .gitignore _docs/_plan
git commit -F - <<'EOF'
plan: projeta a versão melhorada e prepara o fork para o WSL

- plano em _docs/_plan: 5 blocos e 26 fases (janela, fluidez, ondas, janelas do ModelSim, exportação .vsim)
- decisão registrada: exportação para o vibesim com dois modos, fiel e sintetizado
- README refeito para o fork: créditos ao autor original e instalação no Ubuntu sob WSL2
- .gitignore passa a ignorar .claude/
- CHANGELOG criado
EOF
git push origin main
```

## A fazer

Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 01 · Casca da janela**: janela sem a moldura do sistema, barra de título e de menus próprias, fontes e ícones para Linux.
- **Bloco 02 · Fluidez**: medir os tempos, onda sem travar ao mover o cursor, simulação sem refazer a elaboração, ondas grandes e Transcript sem travar a tela.
- **Bloco 03 · Janela de ondas**: divisores, seleção múltipla, grupos, vários cursores, busca, cor e base por sinal, `wave.do`, exportar imagem.
- **Bloco 04 · Janelas e comandos do ModelSim**: abas Project / Library / sim, painel Objects com valores, compilar só o que mudou, roteiros `.do`.
- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- (nenhum ainda)
