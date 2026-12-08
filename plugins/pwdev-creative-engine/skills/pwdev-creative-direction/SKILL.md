---
name: pwdev-creative-direction
description: >
  Use nas etapas de direção e concepção de um site — 'definir a direção criativa', 'conceito visual',
  'voz e tom do site', 'escrever a copy da home', 'protótipo da página'. Escreve CREATIVE-DIRECTION.md
  com conceito, paleta, tipografia, grid, voz e anti-patterns, aciona Impeccable e Taste quando
  aprovados e produz o rascunho de DESIGN.md e o protótipo dentro da política do perfil. Não use para
  tokens finais (pwdev-design-system) nem para imagens (pwdev-visual-assets).
metadata:
  version: 0.3.2
---

# Direção criativa e concepção

Runtime: `<plugin-root>/references/runtime.md`. Precedência:
`<plugin-root>/references/precedencia.md`. Modelo: `<plugin-root>/templates/creative-direction.md`.

## Direção (etapa `direction`)

1. Leia `BRIEFING.md`, `PRD.md` e `RESEARCH.md` e as políticas do perfil no plano.
2. Escreva `.pwdev/creative/docs/CREATIVE-DIRECTION.md` pelo modelo: conceito central e
   justificativa; princípios aproveitados das referências (com fonte); paleta semântica; tipografia;
   grid, espaçamento e densidade; fotografia, ilustração e iconografia; movimento; estrutura por
   página; anti-patterns e exceções do perfil; decisões aprovadas e questões abertas.
3. Com o Impeccable aprovado, use-o para criticar a direção antes de mostrar à pessoa.
4. **Espere o "sim"** da pessoa.

## Voz e copy

- Frases concretas, verbos de ação, termos do público. Nada de copy vaga ("soluções inovadoras").
- Nenhum número, depoimento, cliente, prêmio ou certificação que a pessoa não forneceu: use
  marcador visível `[PENDENTE: ...]`.
- Conteúdo médico ou jurídico fica marcado para revisão humana qualificada.

## Concepção (etapa `conception`)

Com o Taste aprovado, use-o para o protótipo e o rascunho de `DESIGN.md`, aplicando a precedência:
política do perfil vence preferência de layout do Taste (perfil govtech e healthtech priorizam
densidade e localização rápida). Sem o Taste, faça o protótipo pela direção aprovada.

## Anti-AI-slop

Evite cards indiscriminados, gradientes sem propósito, sombras excessivas, hero repetitivo, ícones
decorativos e animação que atrapalha a tarefa. Não proíba um padrão útil por gosto: cada decisão
precisa servir à narrativa ou à tarefa real do usuário.
