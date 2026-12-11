# Guia de atualização — pwdev-creative-engine e pwdev-motion-engine

Revisão de 2026-12-08 (atualizada na 0.3.4) na branch `soarescbm/pwdev-media`. O guia tem três partes:

1. como atualizar a instalação e os projetos que já usam os plugins;
2. o que melhorar nas próximas versões, por prioridade;
3. a lista de conferência para publicar uma versão nova.

| Plugin | Versão nesta branch | Situação | Próxima versão sugerida |
|---|---|---|---|
| pwdev-creative-engine | 0.3.4 | Correções da revisão, mensagens de migração e correções de segurança aplicadas, suíte verde | 0.4.0 |
| pwdev-motion-engine | 0.1.0 | Primeira versão empacotada e documentada | 0.2.0, antes do primeiro uso real |

---

## Parte 1 — Atualizar

### 1.1 Atualizar a instalação

**Claude Code**

```bash
claude plugin marketplace update pwdev-claude-marketplace
claude plugin install pwdev-creative-engine@pwdev-claude-marketplace
claude plugin install pwdev-motion-engine@pwdev-claude-marketplace
```

Abra uma sessão nova e rode `/pwdev-creative-engine:doctor`.

**Codex**

Atualize o checkout do marketplace com `git pull` e rode de novo:

```bash
codex plugin add pwdev-creative-engine@pwdev-claude-marketplace
codex plugin add pwdev-motion-engine@pwdev-claude-marketplace
```

Em seguida, abra uma sessão nova e peça `$pwdev-creative-director` para rodar o doctor.

**Hermes Agent**

Só o creative-engine tem adaptador Hermes. Para atualizá-lo, siga a seção Hermes do
[README do plugin](../plugins/pwdev-creative-engine/README.pt-BR.md).

Atualizar o plugin não altera nada no projeto. A pasta `.pwdev/creative/` e a pasta `.motion/` ficam como
estão; os passos abaixo dizem quando é preciso agir nelas.

### 1.2 creative-engine 0.3.0 → 0.3.4 em projetos existentes

Nos comandos abaixo, `<plugin>` é a pasta do plugin instalado e o comando roda na pasta do projeto, ou com
`--projeto <dir>`.

| Mudança | Afeta você se | O que fazer |
|---|---|---|
| A aprovação de imagem agora guarda uma impressão digital (SHA-256) do plano do ativo | O projeto tem imagens geradas aprovadas na 0.3.0 | Renovar as aprovações (passo a passo abaixo) |
| `--forcar`, `--json`, `--estrito`, `--confirmar`, `--instalar` e `--sem-codex` não consomem mais o argumento seguinte | Algum script põe uma dessas opções antes de um id ou subcomando | Conferir o script. `provedores atualizar --forcar hallmark` agora força só o `hallmark`, e não mais todos os provedores |
| `provedores atualizar`, `aprovar` e `rejeitar` recusam com código 7 fora de um checkout git | Você homologava provedores na cópia instalada | Rodar esses comandos no checkout do marketplace e commitar o lock e o inventário |
| Com mais de uma imagem nova em `$CODEX_HOME`, a recuperação não escolhe nenhuma (código 5) | Duas sessões do Codex geraram imagens ao mesmo tempo | Rodar `imagem registrar --ativo <id> --arquivo <png>` com a imagem certa |
| Referências precisam estar dentro do projeto pelo caminho real (sem link simbólico para fora) e ser PNG, JPEG ou WebP de até 50 MB | Um plano usa referência por link simbólico ou em outro formato | Copiar a imagem para dentro do projeto, ou convertê-la, e replanejar o ativo |
| `subject` e `invariants` recusam `<<<` e `>>>` | Um plano usa esses caracteres | Reescrever o texto e replanejar |
| Páginas dos gates precisam ser caminhos no host da `--url` | `quality.pages` ou `--paginas` tem `//host` ou URL completa | Trocar por caminhos como `/servicos` |
| Q01 e Q02 só rodam os comandos do projeto depois de autorizados (registro em `~/.pwdev/creative/trusted-commands.json`) | Todo projeto, na primeira execução dos gates e a cada mudança nos comandos ou nos scripts do `package.json` | Revisar os comandos listados no `reason` e rodar `gates rodar --confirmar` |
| A cota esgotada só é acusada quando nenhuma imagem foi entregue | Ninguém precisa agir | — |
| Uma página que não abre deixa os gates de navegador em `blocked`, e o `qa.json` é gravado | Automações tratavam o código 2 como falha de página | Ler o `qa.json` e o `reason` de cada gate |

**Renovar as aprovações de imagem**

1. Liste os ativos afetados.

   ```bash
   node <plugin>/engine/cli.mjs imagem conferir
   ```

   Depois da atualização, cada ativo gerado com status `chosen` ou `final` aprovado na 0.3.0 aparece como
   "aprovação anterior à 0.3.1, sem impressão digital do plano". Isso é esperado. A última linha da saída
   traz um único comando `imagem aprovar` com todos os ids pendentes, inclusive os `final`.

2. Mostre o plano de cada ativo a quem aprova (assunto, tamanho, fundo, papel, invariantes e referências)
   e registre a aprovação com o nome dessa pessoa.

   ```bash
   node <plugin>/engine/cli.mjs imagem aprovar --por 'Nome' --ativos home-hero,sobre-equipe
   ```

   Use a lista de ids que o `imagem conferir` sugeriu. Sem `--ativos`, o comando aprova só os ativos que
   ainda não são `final`.

3. Rode `imagem conferir` de novo. A resposta esperada é "manifesto sem problemas". Em seguida rode os
   gates.

### 1.3 motion-engine 0.1.0 (primeira instalação)

Não há migração. Siga o [README](../plugins/pwdev-motion-engine/README.pt-BR.md) do passo 1 ao 6. Antes de
usar, confira estes pontos:

- O render exige Node 22.18 ou mais novo, FFmpeg, FFprobe, um Chrome local apontado por
  `PWDEV_MOTION_BROWSER` e `remotionLicenseAccepted: true` no `motion.json`.
- Se o processo morrer no meio de um comando, a pasta `.motion/lock` fica para trás. Confirme que nenhum
  `motion.ts` está rodando e apague essa pasta.
- O alvo `social` (vertical) ainda não está implementado. O único alvo é `master`.
- Os códigos de saída do motion-engine não são os mesmos do creative-engine. Veja a melhoria M2.

---

## Parte 2 — Pontos de melhoria

Prioridades: **P1** deve entrar na próxima versão; **P2** na versão seguinte; **P3** quando houver espaço.

### creative-engine

| # | P | Ponto | Onde | Proposta |
|---|---|---|---|---|
| C1 | — | **Feito na 0.3.2.** `imagem conferir`, os gates Q10/Q14 e `imagem gerar` distinguem nunca aprovado, aprovação anterior à 0.3.1 e plano mudado, e mostram o comando de renovação | `engine/assets.mjs` (`approvalStatus`) | — |
| C2 | P2 | A skill `pwdev-motion-design` diz que "produz vídeos de apoio com HyperFrames" e dispara com "vídeo". Ela concorre com o motion-engine, o `pwdev-video-remotion` e o `pwdev-video-hyperframes` | `skills/pwdev-motion-design/SKILL.md` | Limitar a skill a motion de interface e a loops curtos dentro da página, e remeter vídeo autônomo ao motion-engine e vídeo gravado aos plugins de edição |
| C3 | P2 | `provider-updates.mjs` tem 872 linhas e junta consulta ao GitHub, quarentena, inventário e escrita do lock | `engine/provider-updates.mjs` | Dividir em `providers/fetch.mjs`, `inventory.mjs` e `lock.mjs`, sem mudar o comportamento. Os testes atuais cobrem a refatoração |
| C4 | P2 | Os gates de navegador e o Lighthouse ficam pulados quando falta o Playwright, então a suíte passa sem exercitá-los | `tests/gates.test.mjs:154,180` | Criar `npm run test:completo`, que instala as ferramentas em `PWDEV_CREATIVE_TOOLS`, e exigi-lo na lista de publicação |
| C5 | P3 | O campo `fingerprints` é opcional no schema por compatibilidade | `schemas/asset-manifest.schema.json` | Na 0.4.0, torná-lo obrigatório com `schemaVersion: 2` e oferecer uma migração que liste o que precisa ser reaprovado |
| C6 | P3 | A Remotion aparece em dois lugares, com licença e versão tratadas de forma diferente: como provedor no `registry.yaml` do creative-engine e como dependência fixada no README do motion-engine | `providers/registry.yaml`, README do motion-engine | Documentar num ADR quem é a fonte da versão e da nota de licença |

### motion-engine

| # | P | Ponto | Onde | Proposta |
|---|---|---|---|---|
| M1 | P1 | As 13 skills têm 9 linhas cada. A `description` não traz frases de acionamento nem "Não use", falta `metadata.version`, falta `agents/openai.yaml` (que o creative-engine tem) e os arquivos do plugin são citados por caminho relativo puro, como `standards/review.md` | `skills/*/SKILL.md` | Reescrever no padrão do creative-engine: gatilhos, limites, versão e uma nota que localiza a raiz do plugin antes de citar arquivos. Isso vale para os quatro runtimes |
| M2 | P1 | Os códigos de saída diferem do creative-engine (aqui 3 é dependência ausente e 5 é estado ou aprovação; lá 3 é aprovação e 6 é ferramenta) e não estão documentados | `packages/cli/motion.ts`, `packages/media/process.ts` | Como a 0.1.0 ainda não foi publicada, alinhar com `references/exit-codes.md` do creative-engine agora, com custo baixo, e documentar no README |
| M3 | P1 | Quatro plugins tratam de vídeo e nenhuma descrição separa os casos | `.claude-plugin/marketplace.json`, `skills/pwdev-motion-director` | Na descrição: "motion design sem filmagem, de 10 a 60 s. Não use para editar vídeo gravado (pwdev-video-remotion/hyperframes) nem para motion de interface (pwdev-creative-engine)" |
| M4 | P2 | O lock `.motion/lock` não guarda o PID; depois de uma queda, só sai à mão | `packages/cli/motion.ts:41-45` | Gravar PID e horário dentro do lock e liberar o lock quando o processo dono não existir mais |
| M5 | P2 | O getter `State.valid` recalcula o SHA-256 de todos os arquivos a cada chamada. `render` lê o preview e o master várias vezes | `packages/core/state.ts:21-31` | Guardar os hashes uma vez por execução |
| M6 | P2 | O QA automático cobre só codec, resolução, FPS e contagem de frames. Folhas de contato de um render mais longo ficam na pasta e confundem a revisão | `packages/qa/audit.ts` | Acrescentar loudness (`ebur128`), `blackdetect` e `freezedetect`, legendas com caracteres por segundo, e apagar `*-contact-*.png` antes de gerar |
| M7 | P2 | O `profile` é gravado mas não tem efeito; o perfil `social` existe sem alvo vertical | `packages/core/project.ts`, `templates/entry.tsx` | Fazer o perfil definir dimensões, áreas seguras e duração padrão, ou remover `social` até existir o alvo |
| M8 | P2 | O TypeScript roda só com remoção de tipos; erro de tipo só aparece em execução. Os `schemas/*.json` não são testados contra a validação manual do código | `package.json`, `tests/` | Adicionar `tsc --noEmit` como script de desenvolvimento e um teste que valida os templates pelos schemas |
| M9 | P2 | A suíte tem 4 testes. Faltam o pacote de exportação, o lock, o caminho que sai do projeto e a invalidação da aprovação depois de uma edição | `tests/` | Cobrir esses fluxos com o storyboard pequeno da suíte |
| M10 | P3 | `--json` é aceito mas a saída já é sempre JSON. Concorrência (2) e timeout (15 min) do render são fixos | `packages/cli/motion.ts`, `packages/render-remotion/renderer.ts` | Remover `--json` ou dar a ele um formato legível; ler concorrência e timeout do `motion.json` |
| M11 | P3 | Falta paridade com o creative-engine: não há adaptador Hermes, comandos `/`, `THIRD_PARTY_NOTICES.md` (com a nota de licença da Remotion) nem verificação no `doctor` da versão da Remotion e do React | raiz do plugin, `doctor` | Acrescentar os três arquivos e as duas verificações |
| M12 | P3 | As skills `assets` e `sound` não citam o `pwdev-media`, que já gera imagem, áudio e narração com estimativa de custo | `skills/pwdev-motion-assets`, `skills/pwdev-motion-sound` | Indicar o `pwdev-media` para gerar e o `ASSET-MANIFEST.json` para registrar proveniência e hash |

### Roteiro sugerido

- **creative-engine 0.4.0:** C2, C3, C4 e C5.
- **motion-engine 0.2.0:** M1, M2 e M3 antes do primeiro uso real, mais M4 a M9.
- **motion-engine 0.3.0:** M10 a M12, e o alvo vertical se M7 mantiver o perfil `social`.

---

## Parte 3 — Lista de conferência para publicar uma versão

### Versão em todos os lugares

| Arquivo | creative-engine | motion-engine |
|---|---|---|
| `package.json` | ✓ | ✓ |
| `.claude-plugin/plugin.json` | ✓ | ✓ |
| `.codex-plugin/plugin.json` | ✓ | ✓ |
| `.hermes-plugin/plugin.yaml` | ✓ | — (sem adaptador) |
| `metadata.version` em cada `skills/*/SKILL.md` | ✓ (11) | não existe ainda (M1) |
| Linha da tabela em `README.md` e `README.pt-BR.md` da raiz | ✓ | ✓ |
| Entrada nova no `CHANGELOG.md` do plugin | ✓ | ✓ |

O `.claude-plugin/marketplace.json` da raiz não leva versão para esses dois plugins. Não acrescente.

### Testes

```bash
cd plugins/pwdev-creative-engine && node --test
```

```bash
cd plugins/pwdev-motion-engine && npm test
```

```bash
python3 -m unittest tests.test_pwdev_creative_engine tests.test_pwdev_motion_engine tests.test_marketplace_readmes tests.test_readme_marketplace
```

```bash
python3 scripts/validate_readme_plugins.py
```

```bash
python3 -m unittest discover tests
```

Na suíte completa, `test_qa_catalog` falha na `HEAD` por causa da posição do `pwdev-mods` no catálogo.
A falha não tem relação com estes plugins.

### Antes do commit

- `git status` não lista `Claude outputs/` nem `.playwright-cli/`.
- Os links `.agents/skills/pwdev-motion-*` e os do creative-engine resolvem.
- Se o lock de provedores mudou, o commit leva `providers/skills.lock.json` e `providers/inventario/`.
- Uma mudança que exige ação em projetos existentes vai para a seção 1.2 deste guia (ou para uma seção
  nova da versão) e para o `CHANGELOG.md`.
