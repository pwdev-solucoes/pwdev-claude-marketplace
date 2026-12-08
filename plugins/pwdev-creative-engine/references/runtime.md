# Runtimes

O plugin traz skills portáveis (`skills/pwdev-*/SKILL.md`), adaptadores finos por agente e uma CLI
em Node, sem dependências externas, que faz o trabalho determinístico. As skills são a fonte de
verdade; não há subagentes nem servidores MCP.

| | Claude Code | Codex | Hermes Agent |
|---|---|---|---|
| Entrada | `commands/<nome>.md` + skills | `skills/<nome>/agents/openai.yaml` | `.hermes-plugin/` |
| Invocação | `/pwdev-creative-engine:<comando>` | `$pwdev-<skill>` | `skill_view("pwdev-creative-engine:pwdev-<skill>")` |
| Manifesto | `.claude-plugin/plugin.json` | `.codex-plugin/plugin.json` | `.hermes-plugin/plugin.yaml` |

## Caminhos relativos ao plugin

`<plugin-root>/...` numa skill é a raiz do plugin:

- Claude Code: `${CLAUDE_PLUGIN_ROOT}`.
- Codex e Hermes: a pasta instalada do plugin (a mãe de `skills/`).

## A CLI

Em todas as skills, `pwdev-creative` significa:

```bash
node <plugin-root>/engine/cli.mjs
```

Exige Node 22 ou mais novo e roda na pasta do projeto (ou com `--projeto <dir>`). Acrescente
`--json` quando precisar ler a saída. Códigos de saída: `<plugin-root>/references/exit-codes.md`.

## Ferramentas por runtime

| Ação | Claude Code | Codex | Hermes |
|---|---|---|---|
| Rodar a CLI, git, testes | `Bash` | `exec_command` | `terminal` |
| Ler arquivo | `Read` | `exec_command` (`sed`) | `read_file` |
| Escrever ou editar | `Write` / `Edit` | `apply_patch` | `write_file` / `patch` |
| Perguntar à pessoa | texto ou `AskUserQuestion` | encerrar o turno e esperar | encerrar o turno e esperar |

**Nunca invente uma chamada de ferramenta.** Toda aprovação (plano de ativos, PRD, direção, release)
precisa do "sim" explícito da pessoa nesta sessão, registrado pela CLI com o nome de quem aprovou.

## Geração de imagem por runtime

| Hospedeiro | Rota |
|---|---|
| Claude Code, Hermes | `pwdev-creative imagem gerar` (a CLI roda `codex exec` numa pasta isolada) |
| Codex | chame `$imagegen` direto com o texto de `pwdev-creative imagem prompt` e entregue o arquivo com `pwdev-creative imagem registrar`; nunca abra um Codex dentro do Codex |

Detalhes do motor: `<plugin-root>/references/codex-image.md`.

## Restrição do Hermes no corpo das skills

O Hermes descarta em silêncio qualquer skill cujo corpo cite o nome literal dos arquivos de
instruções do projeto. Os corpos das skills nunca citam esses nomes.

## Aspas

Texto vindo da pessoa (prompts, caminhos) vai entre aspas simples no bash, zsh e PowerShell. Uma
aspa simples dentro do texto vira `'\''` no bash/zsh e `''` no PowerShell. Texto longo vai num
arquivo.
