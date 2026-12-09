---
name: pwdev-website-prd
description: >
  Use na etapa de discovery ou de arquitetura visual de um site — 'levantar o briefing', 'escrever o
  PRD do site', 'mapa do site', 'quais páginas vamos ter', 'inventariar o site atual'. Conduz a
  entrevista, escreve BRIEFING.md e PRD.md com lacunas explícitas, monta SITEMAP.md com jornadas em
  Mermaid e, no redesign ou na auditoria, inventaria rotas e componentes sem alterar nada. Não use
  para direção visual (pwdev-creative-direction) nem para implementar.
metadata:
  version: 0.3.3
---

# Briefing, PRD e sitemap

Runtime: `<plugin-root>/references/runtime.md`. Idioma: `<plugin-root>/references/language.md`.
Modelos: `<plugin-root>/templates/briefing.md` e `<plugin-root>/templates/prd.md`.

## 1. Entrevista

Pergunte em no máximo três mensagens, agrupando: identidade e objetivo; público e jornadas
principais; páginas e conteúdo disponível (textos, fotos, números, depoimentos); ativos e marca
autorizados; idiomas; restrições técnicas (stack, hospedagem, integrações); prazo e métricas de
sucesso. Leia antes o que já existir no repositório (README, rotas, design system) para não perguntar
o que já está escrito.

## 2. Documentos

Escreva em `.pwdev/creative/docs/`:

- `BRIEFING.md`: fatos fornecidos. O que a pessoa não deu fica como **pendente**, nunca inventado.
- `PRD.md`: requisitos numerados (`RF-01`, `RNF-01`), cada um com critério de aceite verificável;
  lacunas e riscos explícitos; fora do escopo.

Mostre o resumo e **espere o "sim"** antes de seguir (etapa com aprovação).

## 3. Sitemap e jornadas

`SITEMAP.md` com a árvore de páginas e, para as 2 a 4 jornadas principais, um diagrama Mermaid
(`flowchart`). Justifique cada página por um requisito do PRD. Na etapa de arquitetura visual, com o
Hallmark aprovado, use-o para a macroestrutura de cada página; perfil govtech ou healthtech mantém a
mesma estrutura em telas equivalentes.

## Redesign e auditoria

Somente leitura: liste rotas, layouts, componentes, formulários e integrações a partir do código e,
se houver servidor local, capture a página inicial e as principais rotas nos viewports da
configuração como baseline. Preserve URLs, regras de negócio e dados. Escreva o inventário em
`BRIEFING.md` na seção "Estado atual".
