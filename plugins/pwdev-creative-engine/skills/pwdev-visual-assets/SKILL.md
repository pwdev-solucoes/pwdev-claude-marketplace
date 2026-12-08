---
name: pwdev-visual-assets
description: >
  Use na etapa de ativos visuais de um site, ou quando a pessoa pedir imagens para páginas —
  'precisamos de uma imagem para o hero', 'gerar ilustrações do site', 'imagem Open Graph',
  'refazer a imagem da página de serviços'. Lista os ativos por página, faz a triagem (real, banco,
  código ou gerado), mostra o plano, registra a aprovação, gera pelo Codex com o motor codex-image,
  deixa a pessoa escolher a variação e registra tudo no manifesto. Não use para animação ou vídeo
  (pwdev-motion-design) nem para ícones de interface, que vêm de biblioteca.
metadata:
  version: 0.3.2
---

# Ativos visuais

Runtime e CLI: `<plugin-root>/references/runtime.md`. Motor de imagem:
`<plugin-root>/references/codex-image.md`. Idioma: `<plugin-root>/references/language.md`.

## 1. Inventário

Leia `CREATIVE-DIRECTION.md` e `SITEMAP.md` em `.pwdev/creative/docs/` e liste, por página, cada
ativo: id (minúsculas e hífens), papel (`hero`, `illustration`, `texture`, `og-image`,
`background`, `photo`, `logo-concept`, `other`), tamanho e onde será usado.

## 2. Triagem

Para cada ativo, nesta ordem, fique com a primeira opção que serve:

1. **provided** — a pessoa já tem o arquivo (registre a licença).
2. **stock** — banco com licença e URL de origem registradas.
3. **code** — dá para desenhar em SVG, CSS ou gráfico (formas, padrões, diagramas, ícones).
4. **generated** — só o que exige imagem raster nova.

Respeite o perfil: govtech e healthtech não geram pessoas nem imagem fotorrealista; logotipo final
nunca é gerado (`logo-concept` só como rascunho de ideia); ícones de interface vêm de biblioteca.

## 3. Plano e aprovação

Escreva `.pwdev/creative/assets/plano.json` com `{"assets": [...]}`. Cada ativo gerado precisa de
`subject` (descrição aprovada, em pt-BR para a pessoa ler), `size` válido para gpt-image-2,
`background` (`opaque` ou `transparent`) e `alt`. Referências, se houver: `references` com `file`
dentro do projeto e `role` (`reference`, `edit-target`, `insert`).

```bash
pwdev-creative imagem planejar --arquivo .pwdev/creative/assets/plano.json
```

Mostre o plano: quantos ativos serão gerados, quais, em que tamanho, e que cada geração consome a
cota do plano Codex (de 3 a 5 vezes um turno comum). **Pare e espere o "sim".** Depois:

```bash
pwdev-creative imagem aprovar --por '<nome de quem aprovou>'
```

Sem esse registro, o motor recusa gerar (código 3).

## 4. Rascunhos, escolha e versão final

Para cada ativo aprovado:

```bash
pwdev-creative imagem gerar --ativo <id> --qualidade rascunho --variacoes 2
```

Hospedeiro Codex: siga a rota de `<plugin-root>/references/codex-image.md` (prompt + `$imagegen` +
`imagem registrar`). Mostre as variações quando o runtime permitir, a pessoa escolhe, e:

```bash
pwdev-creative imagem escolher --ativo <id> --versao <arquivo>
pwdev-creative imagem gerar --ativo <id> --qualidade final
```

Avisos do motor (tamanho recebido diferente do pedido) vão para a pessoa em uma linha.

## 5. Erros

- Código 5 com cota esgotada: marque a execução como `blocked` (skill `pwdev-creative-director`) e
  diga que ela retoma do próximo ativo.
- Código 5 sem cota: mostre a mensagem; não troque de modelo nem use a CLI de fallback do Codex.
- Código 6 ou 7: rode o doctor e peça à pessoa a ação indicada.

## 6. Conferência

```bash
pwdev-creative imagem conferir
```

Corrija o que aparecer (licença, URL de origem, `alt`, aprovação). Imagem gerada é sempre
`aiGenerated: true`: lembre a pessoa de sinalizar conteúdo gerado por IA onde for exigido.

As variantes web (AVIF, WebP, `srcset`) entram numa próxima versão do motor; até lá, use o original
escolhido e registre em `variants` os arquivos que a engenharia gerar.
