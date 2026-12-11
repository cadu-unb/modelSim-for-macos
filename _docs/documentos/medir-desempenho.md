# Medir o desempenho

Como ver quanto tempo o VHDL Sim gasta em cada etapa (compilar, simular, carregar a onda), para descobrir o que está lento.

## Como usar

No terminal do Ubuntu, na pasta do projeto:

```bash
VHDLSIM_PERF=1 npm run dev
```

1. Abra um projeto e simule normalmente (`Run` ou `Run -All`).
2. Leia no **Transcript** as linhas que começam com `perf:`.
3. Para medir o arrasto do cursor, arraste o cursor na janela de ondas e solte: aparece uma linha `perf: drag`.

Sem a variável `VHDLSIM_PERF=1`, nenhuma linha `perf:` aparece.

## Detalhes

| Linha | O que mede |
|---|---|
| `perf: gpu … · compositing …` | aparece ao abrir; `compositing enabled` quer dizer que a placa de vídeo está em uso, `disabled_software` que a tela é desenhada pelo processador |
| `perf: compile … ms (n files)` | tempo de compilar os arquivos |
| `perf: … elaborate … ms · run … ms` | tempo de montar o executável da simulação e de executá-lo; `elaborate` some quando o app reaproveita o executável da simulação anterior |
| `perf: read … ms · parse … ms` | tempo de ler o arquivo de ondas e de interpretá-lo |
| `perf: first-draw … ms` | tempo da primeira pintura da onda |
| `perf: drag n moves · r renders · draw avg … ms · max … ms` | arrasto do cursor: quantos movimentos, e quanto demorou cada pintura |

O que esperar:

- Simular de novo sem mudar o código é mais rápido que a primeira vez, porque o executável é reaproveitado.
- Enquanto uma onda grande é carregada, a barra de status mostra `Loading waveform…` e a janela continua respondendo.

### Placa de vídeo no WSL

Se a linha `perf: gpu` mostrar `compositing disabled_software`, o app está sendo desenhado sem a placa de vídeo. Para pedir ao Ubuntu que use a placa de vídeo do Windows:

```bash
GALLIUM_DRIVER=d3d12 VHDLSIM_PERF=1 npm run dev
```

Nos testes feitos neste projeto a linha passou a mostrar `compositing enabled`, mas a diferença de tempo no arrasto do cursor ficou dentro da variação normal entre execuções. Vale testar na sua máquina antes de adotar.

## Ver também

- [Janela e menus](janela-e-menus.md)

[⬆️ Voltar ao README](../README.md)
