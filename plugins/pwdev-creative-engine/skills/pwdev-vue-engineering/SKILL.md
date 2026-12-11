---
name: pwdev-vue-engineering
description: >
  Use na etapa de implementação de um site do Creative Engine — 'implementar a home', 'executar a
  issue CE-03 do plano', 'criar os componentes da página de serviços', 'corrigir o que o gate
  reprovou'. Implementa em Laravel, Vue 3 e Tailwind (ou na stack existente), com componentes,
  testes, lint e build, dentro do escopo autorizado e do limite de ciclos de correção. Não use para
  decidir direção ou tokens (pwdev-creative-direction, pwdev-design-system).
metadata:
  version: 0.3.4
---

# Engenharia

Runtime e CLI: `<plugin-root>/references/runtime.md`.

## 1. Antes de editar

- Detecte stack e convenções (gerenciador de pacotes, estrutura de pastas, lint, testes). Laravel,
  Vue 3 e Tailwind são a preferência, não exigência: respeite a stack que existe.
- Leia `IMPLEMENTATION-PLAN.md`, `DESIGN.md`, `MOTION.md` e o manifesto de ativos.
- Confira `git status`. Mudanças locais da pessoa nunca são sobrescritas; nada de reset destrutivo.
- Branch ou worktree por issue só com autorização da pessoa.

## 2. Implementar

- Uma issue por vez, na ordem do plano; não comece issue cujo pré-requisito está bloqueado.
- Preserve contratos de API, autenticação, autorização, rotas e acessibilidade existentes.
- MVC e serviços conforme a complexidade real; sem camadas vazias.
- Use os tokens de `DESIGN.md`; nada de cor ou espaçamento solto no componente.
- Imagens só do manifesto de ativos (`chosen` ou `final`), com `alt` do manifesto e
  `width`/`height` definidos.
- Dependência nova, permissão ou infraestrutura: pare e peça aprovação.
- Segredos só em variáveis de ambiente; fixtures sintéticas.

## 3. Verificar

Rode os comandos do próprio projeto (lint, build, testes unitários e E2E se houver) e guarde a saída
em `.pwdev/creative/runs/<run-id>/evidence/`. Registre:

```bash
pwdev-creative run transicao <run-id> implemented --etapa implementation --skill pwdev-vue-engineering --codigo <saída>
```

## 4. Correções

Ao voltar de um gate reprovado, corrija só o que o gate apontou e não regrida o que já passou. A CLI
limita a 4 ciclos; no limite, pare e explique.

Nunca faça merge, deploy, publicação ou mudança de proteção de branch.
