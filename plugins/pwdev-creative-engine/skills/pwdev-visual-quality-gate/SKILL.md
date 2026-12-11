---
name: pwdev-visual-quality-gate
description: >
  Use na etapa de validação de um site do Creative Engine ou quando a pessoa pedir para validar sem
  redesenhar — 'rodar os gates', 'validar responsividade e acessibilidade', 'o site passa no
  Lighthouse?', 'conferir os ativos'. Executa os quality gates Q01 a Q14 com timeout, guarda
  evidências e escreve qa.json sem nunca transformar resultado ausente em aprovação. Não use para
  corrigir (pwdev-vue-engineering) nem para dar o parecer de release (pwdev-release-audit).
metadata:
  version: 0.3.4
---

# Quality gates

Runtime e CLI: `<plugin-root>/references/runtime.md`. Schema do relatório:
`<plugin-root>/schemas/quality-report.schema.json`.

## Gates

| ID | Gate | Critério inicial | Tipo |
|---|---|---|---|
| Q01 | Build e lint | código de saída zero | bloqueante |
| Q02 | Testes unitários e E2E | cenários obrigatórios aprovados | bloqueante |
| Q03 | Responsividade | sem overflow indevido; tarefas executáveis nos viewports | bloqueante |
| Q04 | axe-core | zero violações críticas ou graves; demais triadas | bloqueante |
| Q05 | Acessibilidade manual | teclado, foco, leitura, contraste, formulários, movimento reduzido | bloqueante para release |
| Q06 | Lighthouse | performance ≥ meta da configuração em páginas críticas | meta com exceção aprovada |
| Q07 | SEO | metadados, indexabilidade, semântica, links | conforme perfil |
| Q08 | Segurança | sem achado crítico ou alto não tratado | bloqueante |
| Q09 | Regressão visual | nenhuma divergência não aprovada | bloqueante com baseline |
| Q10 | Conteúdo | sem placeholder indevido, afirmação inventada ou ativo sem licença | bloqueante |
| Q11 | Design system | tokens e componentes consistentes | conforme perfil |
| Q12 | Crítica criativa | score ≥ mínimo da configuração | qualitativo |
| Q13 | Motion | só transform/opacity; movimento reduzido; pausa acima de 5 s; vídeo mudo com poster | bloqueante para release |
| Q14 | Ativos | manifesto sem problemas; `alt` presente; `aiGenerated` marcado | bloqueante |

## 1. Ferramentas

```bash
pwdev-creative gates ferramentas
```

Playwright, axe-core e Lighthouse vêm do projeto, se ele já tiver, ou da pasta de ferramentas do
plugin (fora do projeto). Faltando algo, mostre o que será instalado e onde, **espere o "sim"** e só
então:

```bash
pwdev-creative gates ferramentas --instalar --confirmar
```

O navegador é o Chromium do Playwright ou o Google Chrome instalado. Nunca mexa nas dependências do
site para isso.

## 2. Servidor local

Os gates de navegador precisam do site rodando: use o servidor de desenvolvimento ou de preview do
projeto (por exemplo `npm run dev`, `php artisan serve`) e anote a URL. Só hosts locais
(`localhost`, `127.0.0.1`, `*.test`) ou os listados em `quality.allowedHosts`.

## 3. Rodar

```bash
pwdev-creative gates rodar --url http://localhost:5173 --run <run-id>
```

- Páginas: `quality.pages` da configuração, ou `--paginas /,/servicos`. Cada página é um caminho no
  host da `--url`; `//host` ou uma URL completa são recusados.
- Q01 e Q02 executam código do projeto. Na primeira vez, eles ficam `not_run` e a saída lista os
  comandos: mostre-os à pessoa e, só com o "sim" dela, rode de novo com `--confirmar`. A autorização
  fica em `~/.pwdev/creative/trusted-commands.json` e vale até os comandos ou os scripts do
  `package.json` mudarem.
- Subconjunto: `--somente Q01,Q03,Q04` (útil para CI e para conferir uma correção).
- Gates manuais (Q05, Q08, Q09, Q11, Q12): faça a revisão, escreva a evidência num arquivo e registre
  com `--manual Q05=passed:<arquivo>` (ou `failed`). Q12 usa a rubrica 0–3 inadequado, 4–6 parcial,
  7–8 consistente, 9–10 excelente, com evidência por dimensão.
- Exceção aprovada (por exemplo Lighthouse abaixo da meta por motivo justificado): só com o "sim" da
  pessoa, `--dispensar Q06 --justificativa '<motivo>' --por '<nome>'`.

O comando grava `qa.json` e as evidências (logs, capturas, relatórios do axe e do Lighthouse) em
`.pwdev/creative/runs/<run-id>/`.

| Saída | Significado | O que fazer |
|---|---|---|
| 0 | todo gate bloqueante passou | seguir para `pwdev-release-audit` |
| 1 | gate reprovado ou gate obrigatório não executado | corrigir (`pwdev-vue-engineering`) ou registrar o gate manual |
| 2 | ferramenta, navegador ou configuração ausente | resolver o ambiente; gates ficam `blocked` |

## 4. Mostrar o resultado

Liste em poucas linhas os gates reprovados com o motivo e o caminho da evidência. Não reescreva o
`qa.json` à mão: rode de novo depois da correção. `releaseApproved` é sempre `false` aqui.

O Lighthouse é medição de laboratório em perfil móvel; ele não comprova INP de campo. O axe-core não
substitui o Q05: teclado e leitor de tela continuam manuais.

Nunca escreva `passed` sem evidência.
