# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Implementa o bloco 02 (fluidez)
Onda, simulação e Transcript mais leves; cinco fases aprovadas, uma delas depois de um retrabalho. Cole:

```bash
git add CHANGELOG.md src/main/ghdl src/main/index.ts src/main/ipc/handlers.ts src/shared/contract.ts src/renderer/src tests/main tests/renderer _docs/README.md _docs/documentos _docs/_plan
git commit -F - <<'EOF'
feat: implementa o bloco 02 (fluidez)

- medição de tempos no Transcript com VHDLSIM_PERF=1 (compilar, elaborar, simular, ler, interpretar, desenhar)
- arrastar o cursor, dar zoom e rolar a onda não re-renderizam mais a interface
- simular de novo sem mudar o código reaproveita o executável, sem nova elaboração
- arquivo de ondas interpretado fora da thread da interface
- Transcript aplica as linhas em lote, uma vez por quadro, e não pinta o que está fora da tela
- manual ganha o documento de medição de desempenho
EOF
git push origin main
```

## A fazer

Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

- **Bloco 03 · Janela de ondas**: divisores, seleção múltipla, grupos, vários cursores, busca, cor e base por sinal, `wave.do`, exportar imagem.
- **Bloco 04 · Janelas e comandos do ModelSim**: abas Project / Library / sim, painel Objects com valores, compilar só o que mudou, roteiros `.do`.
- **Bloco 05 · Exportar para o vibesim**: arquivo `.vsim` em dois modos, fiel ao código ou sintetizado pelo GHDL.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-10 · `a828fb2` · feat: implementa o bloco 01 (casca da janela)
- 2026-12-10 · `fde3800` · plan: projeta a versão melhorada e prepara o fork para o WSL (2º commit: retornos e verificações parciais do bloco 01)
- 2026-12-10 · `d37d496` · plan: projeta a versão melhorada e prepara o fork para o WSL
