---
name: pwdev-release-audit
description: >
  Use na entrega de uma execução do Creative Engine ou para consolidar resultados — 'gerar o
  relatório', 'está pronto para release?', 'parecer da entrega', 'resumo da auditoria', 'relatório do
  estudo'. Consolida artefatos, qa.json e evidências em QA-REPORT.md, emite um parecer separado da
  decisão humana e registra a aprovação só quando a pessoa aprova. Não use para rodar gates
  (pwdev-visual-quality-gate) nem para publicar, que o plugin não faz.
metadata:
  version: 0.3.3
---

# Relatório e parecer de release

Runtime e CLI: `<plugin-root>/references/runtime.md`. Modelo: `<plugin-root>/templates/qa-report.md`.

## 1. Consolidar

Leia o estado (`pwdev-creative run status <run-id> --json`), `qa.json`, os artefatos de
`.pwdev/creative/docs/`, o manifesto de ativos e o ledger. Escreva
`.pwdev/creative/runs/<run-id>/QA-REPORT.md` pelo modelo, com links relativos para cada evidência.
Gate sem evidência continua `not_run` ou `blocked` no relatório.

## 2. Parecer

Uma de três conclusões, com motivos:

- **Apto para revisão humana** — todo gate bloqueante passou ou tem exceção aprovada.
- **Apto com ressalvas** — gates não bloqueantes pendentes, listados.
- **Não apto** — algum gate bloqueante falhou, está `blocked` ou `not_run`.

Modos audit e study: o relatório é o entregável; não há parecer de release.

## 3. Aprovação

O parecer não aprova nada. Só quando a pessoa disser explicitamente que aprova a entrega:

```bash
pwdev-creative run transicao <run-id> ready_for_review --etapa delivery --skill pwdev-release-audit
pwdev-creative run transicao <run-id> approved --por '<nome>'
```

Sem o nome, a CLI recusa (código 3). PR para revisão só com autorização; merge, deploy e publicação
nunca.
