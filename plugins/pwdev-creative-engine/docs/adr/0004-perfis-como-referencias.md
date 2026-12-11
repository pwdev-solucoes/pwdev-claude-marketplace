# ADR 0004 — Perfis GovTech e HealthTech como referências, não skills

Data: 2026-12-07 · Status: aceito

## Decisão

O guia 0.1.0 previa `pwdev-govtech-design` e `pwdev-healthtech-design` como skills. Eles viram perfis
em `profiles/` (dados lidos pelo roteador) e políticas em `references/perfis/`, carregadas pelo
diretor só quando o perfil está ativo.

## Consequências

- Menos descrições sempre carregadas no contexto do agente.
- As políticas do perfil chegam às etapas pelo plano (`pwdev-creative plano`), testadas.
