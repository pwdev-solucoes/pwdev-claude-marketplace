---
name: pwdev-design-governance
description: >
  Use quando for preciso homologar ou revisar um provedor externo (Hallmark, Taste, Impeccable, GSAP,
  Motion, HyperFrames, Remotion), resolver conflito entre instruções ou registrar uma decisão de
  design — 'homologar o Taste', 'por que o Hallmark está bloqueado', 'o Taste quer seções altas mas
  é um portal público', 'registrar essa decisão'. Revisa código, licença e integridade sem executar o
  provedor, atualiza o lock só com aprovação e escreve ADRs. Não use para executar uma etapa
  criativa (pwdev-creative-director).
metadata:
  version: 0.3.4
---

# Governança de design e provedores

Runtime e CLI: `<plugin-root>/references/runtime.md`. Precedência:
`<plugin-root>/references/precedencia.md`.

## Homologar um provedor

1. `pwdev-creative provedores verificar` e leia a entrada em `<plugin-root>/providers/registry.yaml`.
2. Peça à pessoa a revisão a homologar (SHA completo de 40 caracteres) ou obtenha com
   `git ls-remote <repositório> HEAD` e confirme com ela.
3. Clone numa pasta temporária fora do projeto e faça checkout do SHA. **Não rode** instaladores,
   scripts, hooks nem `npx` do provedor.
4. Revise e anote: licença, arquivos executáveis, hooks, permissões pedidas, dependências, chamadas
   de rede, instruções que tentem mudar o comportamento do agente.
5. Calcule a integridade da árvore:

```bash
git -C <clone> archive --format=tar <sha> | sha256sum
```

6. Mostre o resumo e pergunte se aprova. Só com o "sim", atualize a entrada do provedor em
   `<plugin-root>/providers/skills.lock.json`: `status: approved`, `revision`, `treeSha256`,
   `licenseReviewed: true`, `reviewedBy`, `reviewedAt`. Rejeição: `status: rejected`.
7. `pwdev-creative provedores verificar` precisa sair sem problemas.

Provedor ausente ou não homologado: a etapa fica bloqueada ou o provedor é desativado na
configuração por decisão explícita da pessoa. Nunca simule que uma skill rodou.

## Atualizar provedores e regerar o inventário

Quando a pessoa pedir para ver se há versão nova, atualizar os provedores ou regerar o inventário:

1. `pwdev-creative provedores novidades` só consulta o GitHub (saída 3 = há revisão nova).
2. `pwdev-creative provedores atualizar [<id>...]` baixa a revisão mais recente para a quarentena
   (`~/.pwdev/creative/providers/<id>/<sha>/`, fora do projeto), calcula o `treeSha256`, faz o
   inventário estático e grava `<plugin-root>/providers/inventario/<id>.md` e o índice
   `<plugin-root>/providers/inventario/README.md`. Nada do provedor é instalado nem executado, e o
   lock não muda.
3. Leia o inventário do provedor: pontos de atenção e a seção de mudanças desde a revisão homologada
   (ou desde o inventário anterior). Abra na quarentena os arquivos citados (hooks, scripts de
   instalação, código que mexe na configuração do agente, hosts e variáveis novas) e resuma para a
   pessoa o que mudou e o que pesa para a decisão.
4. Pergunte se aprova. Só com o "sim", registre:
   `pwdev-creative provedores aprovar <id> --revisao <sha> --por '<nome>' --condicoes '<a>; <b>'`.
   Recusa: `pwdev-creative provedores rejeitar <id> --por '<nome>' --revisao <sha> --motivo '<texto>'`.
   O comando confere de novo a integridade da cópia em quarentena antes de gravar.
5. `pwdev-creative provedores verificar` precisa sair sem problemas.

Uma revisão nova de um provedor já homologado não move o lock: ele continua na revisão aprovada até
uma nova aprovação.

## Resolver um conflito

Classifique cada fonte no nível de precedência, aplique a de cima e registre. Empate no mesmo nível:
pergunte à pessoa.

## Registrar uma decisão (ADR)

Arquivo `.pwdev/creative/adr/NNNN-<titulo>.md`, numeração sequencial, com: contexto, decisão,
alternativas descartadas, consequências, fontes em conflito (com nível de precedência), data e quem
aprovou. ADR aprovado não é editado; uma mudança vira um ADR novo que o substitui.
