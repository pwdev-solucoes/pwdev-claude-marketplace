---
name: pwdev-creative-director
description: >
  Use quando a pessoa pedir para criar, redesenhar, auditar, estudar ou refinar um site com o
  Creative Engine — 'criar o site institucional', 'redesign da página inicial', 'auditar o portal',
  'estudar essas referências', 'polir o hero', 'retomar a execução', 'rodar o doctor'. Detecta modo,
  perfil e stack, cria a execução, roteia cada etapa para a skill certa, registra estado e evidências
  e para nas aprovações. Não use para uma etapa isolada já em andamento (chame a skill da etapa) nem
  para publicar ou fazer deploy, que o plugin não faz.
metadata:
  version: 0.3.4
---

# Creative Director

Runtime, ferramentas e CLI: `<plugin-root>/references/runtime.md`. Idioma:
`<plugin-root>/references/language.md`. Precedência de instruções:
`<plugin-root>/references/precedencia.md`. Códigos de saída: `<plugin-root>/references/exit-codes.md`.

## 1. Ambiente

```bash
pwdev-creative doctor            # modos create, redesign, polish
pwdev-creative doctor --sem-codex   # modos audit e study (não geram imagem)
```

Mostre em até 5 linhas o que falta. Código 6 ou 7 no Codex: peça à pessoa para instalar, atualizar
(`npm i -g @openai/codex@latest`) ou rodar `codex login`; nunca instale sem o "sim" dela.

## 2. Configuração

Sem `.pwdev/creative.yaml`, pergunte em uma só mensagem o perfil (institutional, govtech,
healthtech, saas, landing-page) e o modo (create, redesign, audit, study, polish), e rode:

```bash
pwdev-creative config iniciar --perfil <perfil> --modo <modo>
pwdev-creative config validar
```

Perfil govtech ou healthtech: leia também `<plugin-root>/references/perfis/<perfil>.md`.

## 3. Execução e plano

```bash
pwdev-creative run criar --json
pwdev-creative plano
```

Mostre o plano em uma lista curta. Etapas com provedor `blocked` não podem chamar aquele provedor:
diga quais são e ofereça duas saídas — homologar o provedor com `pwdev-design-governance` ou
desativá-lo em `.pwdev/creative.yaml` (`providers.<papel>: none`) por decisão explícita da pessoa.
Nunca finja que um provedor rodou.

## 4. Laço por etapa

Para cada etapa do plano, em ordem:

1. Carregue **só** a skill da etapa (coluna skill do plano) e, se houver, só o provedor externo daquela etapa.
2. Aplique as políticas do perfil que o plano lista para a etapa.
3. Produza os artefatos em `.pwdev/creative/docs/` com os modelos de `<plugin-root>/templates/`.
4. Etapa com "pede aprovação": mostre o resultado em poucas linhas e espere o "sim" explícito.
5. Registre a transição quando a etapa mudar o estado da execução:

```bash
pwdev-creative run transicao <run-id> <estado> --etapa <id> --skill <skill> [--provedor <id>] [--nota '<texto>']
```

Etapas que este diretor executa diretamente:

- **Crítica** (`critique`): carregue o Impeccable aprovado, gere `CREATIVE-REVIEW.md` com problemas
  priorizados, local e evidência (captura ou trecho).
- **Revisão estrutural** (`structural-review`): rode o Hallmark aprovado em modo `audit` (só relata)
  e gere `STRUCTURAL-REVIEW.md`.
- **Planejamento** (`planning`): `IMPLEMENTATION-PLAN.md` com issues pequenas, dependências e
  critérios verificáveis. Issues no GitHub só se a pessoa autorizar.

## 5. Correções

Gate obrigatório falhou: volte de `validating` para `implemented` e corrija. A CLI conta os ciclos e
recusa o quinto (código 1): pare, explique o bloqueio e peça decisão à pessoa.

## 6. Bloqueio e retomada

Cota do Codex esgotada, ferramenta ausente ou decisão pendente:

```bash
pwdev-creative run transicao <run-id> blocked --nota '<motivo>'
```

Para retomar: `pwdev-creative run status <run-id>`, confira `git status` e o que mudou no repositório
desde o bloqueio, e só então volte ao estado indicado em `resumeTo`.

## Restrições

- Não invente métricas, depoimentos, números ou conteúdo institucional; marque como pendente.
- Não copie integralmente sites de referência.
- Não altere dependências, permissões ou infraestrutura sem autorização.
- Não declare validação aprovada sem evidência; ausente é `not_run` ou `blocked`.
- Não publique, não faça deploy, merge ou alteração de proteção de branch.
- Não sobrescreva mudanças locais da pessoa nem rode reset destrutivo.
