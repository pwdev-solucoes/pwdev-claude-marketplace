# ADR 0003 — Runtime em Node 22 sem dependências no núcleo

Data: 2026-12-07 · Status: aceito

## Decisão

A CLI usa só a biblioteca padrão do Node 22: subconjunto estrito de YAML, validador mínimo de JSON
Schema e leitura de PNG próprios, todos com testes. Ferramentas pesadas (Playwright, axe-core,
Lighthouse, conversão de imagem) entram nos gates, carregadas do projeto ou instaladas com aprovação.

## Consequências

- O plugin funciona logo após instalado, sem `npm install`.
- O YAML aceito é um subconjunto: âncoras, blocos multilinha e mapas em linha são recusados com o
  número da linha.
