# Changelog

## 0.3.4 — 2026-12-08

Segunda rodada da revisão automática de segurança.

- Q01 e Q02 não confiam mais no modo gravado no projeto, que o próprio projeto controla. Os comandos só
  rodam depois de autorizados com `gates rodar --confirmar`, em qualquer modo. A autorização fica fora do
  projeto (`~/.pwdev/creative/trusted-commands.json`, ou `PWDEV_CREATIVE_TRUST`), presa à impressão
  digital dos comandos e dos scripts do `package.json`; qualquer mudança pede de novo. Sem registro, o
  gate fica `not_run` e lista os comandos.
- `subject` e `invariants` sem `<<<` e `>>>` agora valem no schema do manifesto (conferido a cada
  leitura e gravação, inclusive de um manifesto editado à mão) e no `buildPrompt`, não só ao planejar.

## 0.3.3 — 2026-12-08

Correções de segurança apontadas pela revisão automática do commit da 0.3.2.

- Referências de imagem: o link simbólico é resolvido antes de conferir se o arquivo está dentro do
  projeto, e só PNG, JPEG ou WebP de até 50 MB (pela assinatura do arquivo, não pelo nome) são
  copiados para a pasta do Codex. Antes, um link dentro do projeto podia entregar ao Codex um arquivo de
  fora, como uma chave.
- Gates: cada página de `quality.pages` ou `--paginas` precisa ser um caminho no host da `--url`.
  `//host`, `/\host` e URLs completas são recusados (código 2) antes de abrir o navegador; o schema da
  configuração também recusa. Antes, essas páginas saíam da lista de hosts permitidos.
- Gates nos modos `audit` e `study`: Q01 e Q02 ficam `not_run` e só executam os scripts do projeto com
  `gates rodar --confirmar`, porque o projeto avaliado pode não ser confiável.
- Prompt do Codex: `subject` e `invariants` não aceitam `<<<` nem `>>>`, e as invariantes também vão
  cercadas como dados.

## 0.3.2 — 2026-12-08

Migração das aprovações de imagem da 0.3.0.

- `imagem conferir` e os gates Q10 e Q14 dizem por que um ativo gerado (`chosen` ou `final`) não conta
  como aprovado: nunca aprovado, aprovação anterior à 0.3.1 (sem impressão digital do plano) ou plano
  mudado depois da aprovação. Cada problema traz o comando de renovação com o id do ativo.
- `imagem conferir` junta os ids pendentes num único `imagem aprovar --por <nome> --ativos a,b` e devolve
  a lista em `data.renew` (com `--json`).
- `imagem gerar` recusa (código 3) com a mesma explicação.
- Novo `approvalStatus(manifest, id)` em `engine/assets.mjs`; `isApproved` passa a usá-lo.

## 0.3.1 — 2026-12-08

Correções da revisão da 0.3.0.

- Aprovação de ativo presa ao plano: `imagem aprovar` grava a impressão digital (SHA-256) do assunto,
  tamanho, fundo, papel, invariantes e referências de cada ativo. Replanejar qualquer um desses campos
  anula a aprovação e o motor recusa gerar (código 3). Aprovações gravadas sem impressão digital
  precisam ser renovadas.
- Execução bloqueada duas vezes seguidas mantém o ponto de retomada original (antes ficava presa).
- CLI: `--json`, `--forcar`, `--estrito`, `--confirmar`, `--instalar` e `--sem-codex` não consomem o
  argumento seguinte (`provedores atualizar --forcar hallmark` forçava todos os provedores).
- Motor de imagem: a cota só é verificada quando nenhuma imagem foi entregue, já que a transcrição do
  Codex repete o prompt; com mais de uma imagem nova em `$CODEX_HOME`, nada é recuperado (código 5,
  entregue com `imagem registrar`).
- Gates: uma página que não abre marca os gates de navegador como `blocked` e o `qa.json` é gravado
  (antes a execução terminava com erro interno); dispensa de gate que não falhou fica anotada.
- `provedores atualizar`, `aprovar` e `rejeitar` só rodam num checkout do repositório (código 7 na
  cópia instalada).

## 0.3.0 — 2026-12-07

Atualização dos provedores externos com inventário.

- `provedores novidades`: consulta a revisão mais recente de cada provedor no GitHub (`git ls-remote`);
  saída 3 quando há revisão ainda não inventariada.
- `provedores atualizar [<id>...] [--forcar]`: baixa a revisão em quarentena
  (`~/.pwdev/creative/providers/`, ou `PWDEV_CREATIVE_QUARANTINE`), calcula o `treeSha256` pelo tar do
  `git archive`, faz o inventário estático e grava `providers/inventario/<id>.md`, `<id>.json` e o
  índice `README.md`, com as mudanças desde a revisão homologada ou o inventário anterior.
  Testes, avaliações, fixtures e demos ficam fora da varredura.
- `provedores aprovar <id> --revisao <sha> --por <nome> [--condicoes 'a; b']` e `provedores rejeitar`:
  gravam o lock depois de conferir de novo a integridade da cópia em quarentena.
- Lock: campo opcional `conditions` com as condições de uso aprovadas.
- Registro: licenças do Taste (MIT) e do Impeccable (Apache-2.0) conferidas no inventário.
- Scripts `npm run provedores:novidades` e `npm run provedores:atualizar`.

## 0.2.0 — 2026-12-07

Gates de navegador (CE-09 e CE-10 do projeto do plugin).

- Comando `gates rodar`: executa Q01 a Q14 e grava `qa.json` validado pelo schema, com evidências
  (logs, capturas, relatórios do axe e do Lighthouse). Saída 0 aprovado, 1 reprovado ou gate
  obrigatório não executado, 2 ferramenta ou configuração ausente.
- Q01 e Q02 rodam os comandos do projeto (scripts do `package.json`, `php artisan test`,
  `vendor/bin/pint --test` ou `quality.commands`), com timeout e log por comando.
- Q03 (rolagem horizontal por viewport, com captura), Q04 (axe-core, WCAG 2.0 a 2.2 A/AA; reprova
  crítico e grave), Q06 (Lighthouse móvel, nota mínima configurável), Q07 (title, description, lang,
  um h1), Q10 (texto provisório na página e licenças do manifesto), Q13 (só transform e opacity,
  movimento reduzido, vídeo automático mudo, com poster e pausa) e Q14 (alt nas imagens e manifesto).
- Gates manuais registrados com evidência (`--manual`) e exceção aprovada com nome e justificativa
  (`--dispensar`).
- Comando `gates ferramentas`: Playwright, axe-core e Lighthouse vêm do projeto ou de uma pasta de
  ferramentas do plugin, instalada só com `--confirmar`. As dependências do site não são tocadas.
- Os gates só rodam em hosts locais ou em `quality.allowedHosts`; serviços de metadata são recusados.
- Novos campos de configuração: `quality.pages`, `quality.commands`, `quality.commandTimeoutSeconds`,
  `quality.allowedHosts`.

## 0.1.0 — 2026-12-07

Primeira versão (fundação: CE-01 a CE-05 e CE-15 do projeto do plugin).

- Manifestos para Claude Code, Codex e Hermes Agent; 9 comandos; 11 skills próprias com prefixo `pwdev-`.
- CLI `engine/cli.mjs` em Node 22, sem dependências: configuração (`.pwdev/creative.yaml`) com
  schema e perfis, roteador por modo com precedência de instruções, máquina de estados da execução
  com limite de 4 ciclos de correção, registro e lock de provedores externos.
- Motor `codex-image`: `codex exec` isolado com `$imagegen` (gpt-image-2), aprovação por etapa,
  verificação de PNG (assinatura, CRC, tamanho, alfa), recuperação em `$CODEX_HOME/generated_images`,
  versões sem sobrescrita, ledger; rota para quando o hospedeiro é o próprio Codex.
- Codex aprovado no lock com política de versão `latest`; demais provedores em `pending-review`.
- Partes adaptadas de plugins de referência do marketplace: interface de provedor e códigos de saída
  (pwdev-media 0.5.0), triagem e variações de ativos (pwdev-social-media 3.0.0), estados `not_run` e
  `blocked` (pwdev-qa 0.1.0), adaptador Hermes (pwdev-media 0.5.0).
