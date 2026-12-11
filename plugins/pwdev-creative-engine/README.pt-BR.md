# PWDEV Creative Engine

Direção criativa e engenharia web para Claude Code, Codex e Hermes Agent. Transforma um briefing num
site autoral, acessível, responsivo e documentado, sem a estética genérica de IA e sem repetir
estruturas de página por hábito.

O plugin é autônomo: 11 skills próprias com prefixo `pwdev-` e uma CLI em Node sem dependências
(`engine/cli.mjs`). Ferramentas de terceiros (Hallmark, Taste, Impeccable, GSAP, Motion, HyperFrames,
Remotion) só entram depois de homologadas no lock de provedores. Imagens raster são geradas pelo
Codex (`codex exec` + `$imagegen`, gpt-image-2), com a cota do seu plano.

## Instalação

```bash
claude plugin install pwdev-creative-engine@pwdev-claude-marketplace
```

Requisitos: Node 22+. Para gerar imagens: Codex CLI na versão estável mais recente
(`npm i -g @openai/codex@latest`) e `codex login`. FFmpeg só para vídeos de apoio.

Confira o ambiente: `/pwdev-creative-engine:doctor` (Codex: `$pwdev-creative-director`; Hermes:
`skill_view("pwdev-creative-engine:pwdev-creative-director")`).

## Comandos

| Claude Code | Skill | O que faz |
|---|---|---|
| `/pwdev-creative-engine:create` | `pwdev-creative-director` | briefing até entrega para revisão |
| `/pwdev-creative-engine:redesign` | `pwdev-creative-director` | auditoria inicial, plano e melhoria incremental |
| `/pwdev-creative-engine:audit` | `pwdev-creative-director` | avaliação sem modificar o site |
| `/pwdev-creative-engine:study` | `pwdev-creative-director` | princípios de referências autorizadas |
| `/pwdev-creative-engine:polish` | `pwdev-creative-director` | refina um escopo visual existente |
| `/pwdev-creative-engine:validate` | `pwdev-visual-quality-gate` | quality gates sem redesenhar |
| `/pwdev-creative-engine:report` | `pwdev-release-audit` | relatório e parecer |
| `/pwdev-creative-engine:resume` | `pwdev-creative-director` | retoma uma execução |
| `/pwdev-creative-engine:doctor` | `pwdev-creative-director` | Node, Codex, configuração e provedores |

## Skills

| Skill | Responsabilidade |
|---|---|
| `pwdev-creative-director` | modo, perfil, roteamento, estado, aprovações, retomada |
| `pwdev-design-governance` | homologação de provedores, precedência, ADRs |
| `pwdev-website-prd` | entrevista, briefing, PRD, sitemap, inventário |
| `pwdev-reference-study` | estudo de referências autorizadas |
| `pwdev-creative-direction` | conceito, voz, copy, protótipo |
| `pwdev-design-system` | tokens, contraste, estados, Tailwind |
| `pwdev-visual-assets` | plano de ativos, aprovação, geração pelo Codex, manifesto |
| `pwdev-motion-design` | tokens de movimento, runtime, vídeos de apoio |
| `pwdev-vue-engineering` | implementação na stack existente |
| `pwdev-visual-quality-gate` | gates Q01–Q14 com evidência |
| `pwdev-release-audit` | relatório e parecer de release |

Perfis: `institutional`, `govtech`, `healthtech`, `saas`, `landing-page` (`profiles/`).

## CLI

```bash
node <plugin>/engine/cli.mjs ajuda
node <plugin>/engine/cli.mjs config iniciar --perfil govtech --modo create
node <plugin>/engine/cli.mjs plano
node <plugin>/engine/cli.mjs imagem planejar --arquivo .pwdev/creative/assets/plano.json
node <plugin>/engine/cli.mjs imagem aprovar --por 'Nome'
node <plugin>/engine/cli.mjs imagem gerar --ativo home-hero --variacoes 2
```

Estado do projeto fica em `.pwdev/creative.yaml` e `.pwdev/creative/` (execuções, artefatos,
manifesto de ativos, ledger). Códigos de saída: `references/exit-codes.md`.

## Segurança

- Nenhum provedor externo é instalado ou executado pelo plugin; revisões novas são baixadas em
  quarentena e inventariadas, e o lock só muda com aprovação.
- O Codex roda numa pasta temporária fora do projeto, com `--sandbox workspace-write`; nunca com
  bypass de sandbox. O prompt trata o assunto da imagem como dado.
- Geração de imagem exige o plano de ativos aprovado e registrado com o nome de quem aprovou.
- Sem deploy, merge ou publicação; aprovação de release é sempre humana.
- Resultado ausente é `not_run` ou `blocked`, nunca `passed`.

## Quality gates

```bash
node <plugin>/engine/cli.mjs gates ferramentas                      # o que está disponível
node <plugin>/engine/cli.mjs gates ferramentas --instalar --confirmar # só com aprovação
node <plugin>/engine/cli.mjs gates rodar --url http://localhost:5173
```

Q01 e Q02 rodam os comandos do projeto depois de autorizados com `--confirmar` (a autorização fica fora do
projeto, em `~/.pwdev/creative/trusted-commands.json`, e cai quando os comandos ou os scripts do
`package.json` mudam); Q03, Q04, Q06, Q07, Q10, Q13 e Q14 abrem cada página no
Chromium (Playwright, axe-core e Lighthouse); Q05, Q08, Q09, Q11 e Q12 são registrados com evidência
(`--manual`). O resultado vai para `qa.json` com as evidências ao lado. As páginas são caminhos no host
da `--url`; uma página que aponta para outro host é recusada.

## Atualização dos provedores externos

Hallmark, Taste, Impeccable, GSAP, Motion, HyperFrames e Remotion mudam com frequência. O plugin
confere se há revisão nova e baixa essa revisão sem executar nada dela. Depois gera um inventário do
que ela traz e mostra o que mudou desde a revisão aprovada. A decisão de aprovar continua humana: o
lock (`providers/skills.lock.json`) só muda com o comando `aprovar` e o nome de quem revisou.

```
novidades ─▶ atualizar ─▶ revisar o inventário ─▶ aprovar ou rejeitar ─▶ verificar
(GitHub)     (quarentena    (providers/inventario/)  (grava o lock)        (lock consistente)
              + inventário)
```

### Comandos

Rode de dentro de `plugins/pwdev-creative-engine`, num checkout do repositório do marketplace.
`novidades` e `verificar` também funcionam no plugin instalado (troque `node engine/cli.mjs` pelo
caminho dele). `atualizar`, `aprovar` e `rejeitar` gravam o lock e o inventário que acompanham o
plugin: são comandos de mantenedor e recusam rodar na cópia instalada (código 7), porque a próxima
atualização do plugin substituiria a mudança. A homologação entra no repositório por commit.

| Comando | O que faz | Muda o lock? |
|---|---|---|
| `npm run provedores:novidades`<br>`node engine/cli.mjs provedores novidades [<id>...]` | Pergunta ao GitHub (`git ls-remote`) a revisão mais recente de cada provedor e compara com a última inventariada. Não baixa nada. | Não |
| `npm run provedores:atualizar`<br>`node engine/cli.mjs provedores atualizar [<id>...] [--forcar]` | Baixa a revisão nova para a quarentena, calcula a integridade e regera o inventário com as mudanças. `--forcar` refaz o inventário mesmo sem novidade. | Não |
| `node engine/cli.mjs provedores aprovar <id> --revisao <sha> --por '<nome>' [--condicoes 'a; b']` | Registra a revisão como homologada, com as condições de uso. | Sim |
| `node engine/cli.mjs provedores rejeitar <id> --por '<nome>' [--revisao <sha>] [--motivo '<texto>']` | Registra a rejeição e o motivo. | Sim |
| `node engine/cli.mjs provedores verificar [--estrito]` | Confere se o lock está consistente com o registro. | Não |

Sem `<id>`, os comandos valem para todos os provedores do tipo skill. O Codex fica de fora: por
decisão de projeto, ele segue sempre a versão estável mais recente (ADR 0002). Acrescente `--json`
para ler a saída num script.

### O que o `atualizar` faz

1. Consulta a revisão `HEAD` do repositório registrado em `providers/registry.yaml`.
2. Baixa só essa revisão (`git fetch --depth 1`, sem tags nem submódulos) para um repositório
   em quarentena fora do projeto.
3. Gera o tar com `git archive` e calcula o SHA-256 dele. Esse valor é o `treeSha256` gravado no
   lock na aprovação, o mesmo cálculo da homologação manual.
4. Lê os arquivos direto do tar e extrai uma cópia navegável em `tree/`, só para revisão humana.
   Nenhum script, hook, instalador ou `npx` do provedor roda.
5. Faz o inventário estático e grava `providers/inventario/<id>.md`, `<id>.json` e o índice
   `providers/inventario/README.md`.
6. Quando o provedor já tem revisão homologada, compara com ela; senão, com o inventário anterior.
   A comparação inclui o link do GitHub (`compare/<antes>...<depois>`).

Uma cópia já baixada é reaproveitada depois de ter o hash conferido de novo. Se o tar em quarentena
tiver sido alterado, o comando para com erro.

### O que o inventário mostra

| Seção | Conteúdo |
|---|---|
| Cabeçalho | repositório, revisão e data do commit, `treeSha256`, situação no lock, condições de uso, versões declaradas (`package.json`, manifestos de plugin, arquivos `VERSION`), licença detectada comparada com o registro, total de arquivos |
| Pontos de atenção | resumo do que pede revisão: hooks, scripts de instalação, código que altera a configuração do agente, variáveis sensíveis, telemetria, trechos de instrução suspeitos, licença divergente, skill registrada ausente |
| Mudanças | skills, comandos e agentes novos, removidos ou com descrição alterada; hooks, scripts de instalação, dependências, hosts, variáveis e termos de telemetria novos; lista de arquivos novos, removidos e alterados |
| Skills, comandos, agentes | nome, descrição, cópias espelhadas para outros agentes, ferramentas permitidas e hooks declarados no frontmatter; ★ marca a skill registrada no plugin |
| Hooks | arquivos `hooks.json`, manifestos de plugin e frontmatter de skills, com os eventos (`Stop`, `SessionStart`, `PostToolUse`…) |
| Código que altera a configuração do agente | arquivos que leem ou escrevem as configurações do Claude Code, Codex ou Cursor (instaladores de hook, permissões) |
| Scripts executados na instalação | `preinstall`, `install`, `postinstall`, `prepare` de cada `package.json` |
| Dependências e código executável | dependências de execução e a contagem de arquivos de código por extensão |
| Hosts, variáveis e telemetria | hosts citados no código, variáveis de ambiente lidas (⚠ nas que parecem chave ou token) e termos de telemetria ou analytics |
| Trechos de instrução | linhas dos arquivos de texto que tentam mudar o comportamento do agente (ignorar instruções, esconder algo da pessoa, pular permissões, `curl … \| sh`) |

Situações possíveis: **aguardando homologação** (nunca aprovado), **homologado nesta revisão**,
**nova versão aguarda revisão** (o lock continua na revisão aprovada) e **rejeitado**.

### Aprovar ou rejeitar

Leia o inventário, abra na quarentena os arquivos apontados e decida. Exemplos:

```bash
node engine/cli.mjs provedores aprovar taste \
  --revisao 952435f63acece7d2fcb4b4d3c1786c1c43603e0 \
  --por 'Paulo Soares' \
  --condicoes 'não armar o hook Stop; nunca publicar as fotos de exemplo'

node engine/cli.mjs provedores rejeitar impeccable --por 'Paulo Soares' \
  --revisao d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8 --motivo 'telemetria ligada por padrão'
```

- A aprovação exige `--por` e uma revisão já baixada em quarentena; antes de gravar, confere de novo
  o hash do tar.
- O lock recebe `status: approved`, `revision`, `treeSha256`, `licenseReviewed: true`,
  `reviewedBy`, `reviewedAt` e, se informadas, `conditions`. As condições valem até uma nova
  aprovação que as substitua.
- Uma revisão nova de um provedor já homologado não move o lock: o plugin continua usando a revisão
  aprovada até a próxima aprovação.
- Depois de aprovar ou rejeitar, o inventário e o índice são regerados com a nova situação.

### Onde ficam os arquivos

| O quê | Onde |
|---|---|
| Registro dos provedores (repositório, skill, licença) | `providers/registry.yaml` |
| Revisões aprovadas | `providers/skills.lock.json` |
| Inventário gerado (versionado no repositório) | `providers/inventario/README.md`, `<id>.md`, `<id>.json` |
| Quarentena (fora do projeto) | `~/.pwdev/creative/providers/<id>/<sha>/` com `tree.tar`, `tree/`, `meta.json`, `inventory.json` e `files.json` |
| Decisão de arquitetura | `docs/adr/0005-atualizacao-de-provedores-em-quarentena.md` |

Os arquivos de `providers/inventario/` são gerados: não edite à mão, a próxima execução sobrescreve.

### Variáveis de ambiente

| Variável | Uso |
|---|---|
| `PWDEV_CREATIVE_QUARANTINE` | troca a pasta de quarentena (padrão `~/.pwdev/creative/providers`) |
| `PWDEV_CREATIVE_GIT` | caminho de outro binário do git |

### Códigos de saída

| Código | Em `novidades` e `atualizar` | Em `aprovar` e `rejeitar` |
|---|---|---|
| 0 | nenhuma revisão nova | gravado |
| 1 | — | gravado, mas `verificar` achou problema no lock |
| 2 | provedor desconhecido ou argumento errado | revisão fora da quarentena, argumento errado ou falta `--por` em `rejeitar` |
| 3 | há revisão nova aguardando revisão | falta `--por` em `aprovar` |
| 5 | o git falhou (rede, repositório) | integridade da quarentena não confere |
| 6 | git não instalado | — |

### Limites

- O inventário é estático. Citar um host, uma variável ou um termo de telemetria não prova que o
  código usa esse recurso; prova que vale a pena olhar.
- Pastas de testes, avaliações, fixtures, demos e exemplos (e arquivos `*.test.*`, `*.spec.*`) são
  contadas, mas não varridas. Uma pasta logo abaixo de `skills/` é tratada como nome de skill, não
  como pasta de teste.
- O comando não instala nem atualiza a skill no seu agente. Depois de aprovar, a instalação continua
  manual, na revisão aprovada.
- Precisa de git e de acesso ao GitHub. A primeira execução baixa a árvore inteira de cada provedor
  (o Impeccable tem cerca de 100 MB).

### Checagem periódica

`novidades` sai com código 3 quando há revisão nova, então serve para um agendamento. Exemplo com
cron, toda segunda às 8h:

```bash
0 8 * * 1 cd /caminho/pwdev-claude-marketplace/plugins/pwdev-creative-engine && node engine/cli.mjs provedores novidades || echo "Há revisão nova de provedor"
```

Quando aparecer novidade, rode `provedores atualizar`, revise o inventário e decida.

## Estado desta versão (0.3.4)

Pronto: configuração e perfis, roteador e precedência, estado da execução, provedores, motor de
imagem pelo Codex, 11 skills, adaptadores para os três agentes, os gates automáticos e a atualização
dos provedores com inventário. Em seguida:
variantes web AVIF/WebP das imagens, baseline de regressão visual (Q09) e vídeos de apoio.

## Testes

```bash
cd plugins/pwdev-creative-engine && npm test
```
