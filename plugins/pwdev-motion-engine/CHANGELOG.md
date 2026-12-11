# Changelog — pwdev-motion-engine

## 0.1.0 — 2026-12-08

Primeira versão.

- CLI `packages/cli/motion.ts` (Node 22.18+, sem dependências próprias): `init`, `doctor`, `plan`,
  `storyboard`, `approve`, `animatic`, `build`, `preview`, `audit`, `render`, `export` e `resume`.
- Estado em `.motion/state.json`: cada etapa guarda o SHA-256 das entradas e do artefato; uma edição
  invalida as etapas seguintes. Aprovações de storyboard, animatic, preview e master presas ao hash
  e à revisão.
- Render com Remotion local e navegador indicado em `PWDEV_MOTION_BROWSER`, só depois do aceite da
  licença em `motion.json`.
- QA com FFprobe e FFmpeg: codec H.264/AAC, resolução, FPS, contagem de frames, decodificação completa
  e folhas de contato.
- Entrega em `dist/` com MP4, legendas SRT e VTT, fontes editáveis, manifesto de ativos, relatórios de
  QA e `checksums.json`.
- 13 skills `pwdev-motion-*` para Claude Code e Codex.
