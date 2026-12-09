---
name: pwdev-design-system
description: >
  Use na etapa de design system de um site — 'definir os tokens', 'paleta e tipografia finais',
  'mapear tokens no Tailwind', 'documentar componentes no Storybook', 'conferir contraste'. Escreve
  DESIGN.md com tokens primitivos, semânticos e de componente (inclusive movimento), estados de cada
  componente e o mapeamento para a stack, reaproveitando o que o projeto já tem. Não use para direção
  criativa (pwdev-creative-direction) nem para implementar páginas (pwdev-vue-engineering).
metadata:
  version: 0.3.3
---

# Design system

Runtime: `<plugin-root>/references/runtime.md`. Modelo: `<plugin-root>/templates/design.md`.

## 1. Partir do que existe

Procure tokens e temas no projeto (CSS custom properties, configuração ou `@theme` do Tailwind,
biblioteca de componentes, Storybook). Reaproveite; não imponha biblioteca nova sem justificativa e
aprovação (mudança de dependência).

## 2. Tokens

Em `.pwdev/creative/docs/DESIGN.md`, três camadas:

- **Primitivos**: escala de cor, tipografia, espaçamento, raio, sombra, duração.
- **Semânticos**: `--color-text`, `--color-surface`, `--color-action`, `--color-danger`, foco, etc.
- **Componente**: só quando um componente precisa de exceção documentada.

Light e dark só quando o PRD pedir. Inclua os tokens de movimento definidos por `pwdev-motion-design`.

## 3. Contraste

Para cada par texto/fundo semântico, calcule a razão de contraste WCAG
(`(L1 + 0.05) / (L2 + 0.05)` com luminância relativa) e registre na tabela de `DESIGN.md`. Mínimo
4,5:1 para texto normal, 3:1 para texto grande e componentes de interface. Par reprovado: ajuste o
token antes de seguir.

## 4. Estados

Para cada componente relevante: default, hover, focus (visível), active, disabled, loading, error e
success quando aplicáveis, com o comportamento de teclado.

## 5. Mapeamento

Mapeie os tokens para a versão de Tailwind instalada (`tailwind.config` na v3, `@theme` na v4) e,
havendo Storybook, documente os componentes com estados e teclado. Não trate a paleta de exemplo do
modelo como identidade oficial de nenhuma marca.
