# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Implementa o bloco 01 (casca da janela)
Janela sem a moldura do sistema, menus próprios e visual para Linux; três fases aprovadas com ressalvas. Cole:

```bash
git add CHANGELOG.md src/main/app src/main/ipc/handlers.ts src/preload/index.ts src/renderer/src src/shared/contract.ts src/shared/menu.ts tests/main/windowSize.test.ts tests/shared/menu.test.ts _docs/README.md _docs/documentos _docs/_plan
git commit -F - <<'EOF'
feat: implementa o bloco 01 (casca da janela)

- janela sem moldura fora do macOS, com barra de título e botões de janela próprios
- tamanho inicial limitado a 90% da menor tela
- barra de menus desenhada no app, a partir de um modelo único de menu; atalhos tratados na interface
- fontes e ícones SVG para Linux, sem emoji e sem símbolos do macOS nas dicas
- manual de uso iniciado em _docs (janela e menus)
- retornos e verificações do bloco em _docs/_plan
EOF
git push origin main
```

## A fazer

Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 02 · Fluidez**: medir os tempos, onda sem travar ao mover o cursor, simulação sem refazer a elaboração, ondas grandes e Transcript sem travar a tela.
- **Bloco 03 · Janela de ondas**: divisores, seleção múltipla, grupos, vários cursores, busca, cor e base por sinal, `wave.do`, exportar imagem.
- **Bloco 04 · Janelas e comandos do ModelSim**: abas Project / Library / sim, painel Objects com valores, compilar só o que mudou, roteiros `.do`.
- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-10 · `fde3800` · plan: projeta a versão melhorada e prepara o fork para o WSL (2º commit: retornos e verificações parciais do bloco 01)
- 2026-12-10 · `d37d496` · plan: projeta a versão melhorada e prepara o fork para o WSL
