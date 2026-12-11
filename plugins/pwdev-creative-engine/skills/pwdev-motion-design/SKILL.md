---
name: pwdev-motion-design
description: >
  Use na etapa de motion de um site ou quando a pessoa pedir animação ou vídeo de apoio — 'animar a
  entrada das seções', 'microinterações dos botões', 'hero com vídeo em loop', 'scroll animado',
  'respeitar movimento reduzido'. Define tokens de movimento, escolhe o runtime (CSS, Motion, GSAP),
  escreve a especificação dentro do orçamento do perfil e produz vídeos de apoio com HyperFrames. Não
  use para imagens estáticas (pwdev-visual-assets) nem para editar vídeo gravado.
metadata:
  version: 0.3.3
---

# Motion design

Runtime e CLI: `<plugin-root>/references/runtime.md`. Precedência:
`<plugin-root>/references/precedencia.md`. Modelo: `<plugin-root>/templates/motion.md`.

## 1. Orçamento

Rode `pwdev-creative plano --json` e leia as políticas da etapa `motion`: microinterações, rolagem,
vídeo automático e parallax permitidos pelo perfil. O orçamento do perfil vence a preferência de
qualquer skill externa.

## 2. Tokens

Acrescente ao `DESIGN.md` os tokens de movimento (ponto de partida, ajuste à marca):

```css
:root {
  --motion-duration-fast: 120ms;
  --motion-duration-base: 200ms;
  --motion-duration-slow: 320ms;
  --motion-ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --motion-ease-exit: cubic-bezier(0.3, 0, 1, 1);
  --motion-distance-sm: 8px;
}
@media (prefers-reduced-motion: reduce) {
  :root { --motion-duration-fast: 0ms; --motion-duration-base: 0ms; --motion-duration-slow: 0ms; --motion-distance-sm: 0px; }
}
```

## 3. Especificação

Escreva `.pwdev/creative/docs/MOTION.md` pelo modelo: o que se move, gatilho, token de duração e
curva, comportamento com movimento reduzido e se é essencial.

## 4. Runtime

| Camada | Padrão | Escalar para |
|---|---|---|
| Microinterações | CSS/Tailwind com tokens; `<Transition>` do Vue | Motion for Vue (molas, layout) |
| Entrada e rolagem | CSS scroll-driven animations com fallback | GSAP + ScrollTrigger |
| Ilustração animada | SVG animado por CSS | Lottie só com arquivo autorizado |
| Vídeo de apoio | HyperFrames (HTML → MP4/WebM) | Remotion, se o projeto já usa |

Carregue a skill externa (GSAP, Motion, HyperFrames, Remotion) só se ela estiver `approved` no plano;
senão, fique no padrão CSS e registre a limitação.

## 5. Vídeo de apoio

Só se o perfil permitir vídeo automático. Com HyperFrames aprovado e FFmpeg disponível: crie a
composição em `.pwdev/creative/video/<id>/`, renderize MP4 e WebM mudos e um poster, e registre os
arquivos em `MOTION.md`. Use como base imagens já aprovadas no manifesto de ativos.

## Regras fixas

- Animar só `transform` e `opacity`.
- Movimento reduzido desliga o não essencial ou troca por fade curto.
- Movimento automático acima de 5 s tem controle de pausa (WCAG 2.2.2); nada pisca mais de 3 vezes
  por segundo (WCAG 2.3.1).
- Animação nunca bloqueia clique, foco ou leitura; o conteúdo aparece sem JavaScript.
- Biblioteca de animação é carregada sob demanda.
- Vídeo de fundo: `muted`, `playsinline`, `poster`, sem áudio; troca pelo poster com movimento reduzido.
