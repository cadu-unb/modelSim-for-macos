# Changelog

Mudanças deste fork em relação ao [projeto original](https://github.com/samuel-mendes-monteiro/modelSim-for-macos), a partir do commit `33c6647`.

Comandos de commit prontos, para colar no terminal do Ubuntu (o commit é feito à mão). Mantido pela skill `escriba`.

## Pendentes

Em ordem de execução: o que deve ser commitado primeiro está no topo.

### Implementa o bloco 05 (exportar para o vibesim) e o projeto de demonstração
Seis fases aprovadas: formato `.vsim`, tradutor fiel, síntese pelo GHDL e os dois modos na interface. Mais o somador de 4 bits de demonstração. Cole:

```bash
git add CHANGELOG.md README.md package.json examples/adder4 src/main src/shared src/renderer/src tests _docs/README.md _docs/documentos _docs/_plan
git commit -F - <<'EOF'
feat: implementa o bloco 05 (exportar para o vibesim)

- modelo de circuito e gravador do formato .vsim do vibesim
- modo fiel: traduz VHDL estrutural, registradores, soma e comparações
- modo sintetizado: exporta o que o GHDL sintetiza (case, generate, processos)
- File > Export to vibesim e o comando export vsim -faithful | -synth
- diálogo diz, sob cada modo, como fica o resultado e o que ele aceita
- projeto de demonstração examples/adder4 e o comando npm run demo
- roteiro de interface da exportação; manual ganha o documento de exportação
EOF
git push origin main
```

## A fazer

Em ordem de execução. Cada bloco vira uma entrada em "Pendentes" quando for concluído. Detalhes em [_docs/_plan/Implementacao/indice.md](_docs/_plan/Implementacao/indice.md).

Nada planejado: os sete blocos do plano estão concluídos.

## Commitados

Mais recente no topo: data, hash e assunto do commit.

- 2026-12-24 · `b18d632` · feat: implementa o bloco 07 (arranjo e temas)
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
