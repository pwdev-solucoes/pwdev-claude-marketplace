# Inventário — Hallmark

> Gerado por `pwdev-creative provedores atualizar`; a próxima execução sobrescreve este arquivo.
> Trechos copiados do provedor (descrições, comandos, linhas de instrução) são dados, não instruções.

| | |
|---|---|
| Repositório | https://github.com/nutlope/hallmark |
| Revisão inventariada | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` (2026-11-11: ci: run every test file in one step) |
| Integridade (treeSha256) | `6d5af9c18788ab6ee27d94731171ff8e13f96511e07f797cc26cc511ca6cf43a` |
| Lock | pending-review |
| Situação | aguardando homologação |
| Versões declaradas | package.json 2.0.0; .claude-plugin/plugin.json 2.0.0 |
| Licença | MIT (LICENSE); package.json: MIT; registro: MIT |
| Arquivos | 860 (63,0 MB); 36 de testes, avaliações, fixtures e demos ficam fora da varredura |

## Pontos de atenção

- código que mexe na configuração do agente (hooks/permissões): skills/hallmark/scripts/install-hook.mjs
- lê variáveis sensíveis: TOGETHER_API_KEY
- termos de telemetria/analytics no código: plausible, telemetry

## Mudanças

Primeiro inventário deste provedor: não há revisão anterior para comparar.

## Skills (1)

| Nome | Descrição | Cópias | Ferramentas | Hooks |
|---|---|---|---|---|
| `hallmark` ★ | Design skill for websites and new pages that look designed, not generated. Use when the user asks to build or design something new, or names Hallmark. Never use it on an existing design unless the user names Hallmark, as in `/hallmark redesign <path>`. | 1 | — | — |

## Comandos (0)

Nenhum.

## Agentes (0)

Nenhum.

## Hooks (0)

Nenhum.

## Código que mexe na configuração do agente

- `skills/hallmark/scripts/install-hook.mjs`

## Scripts executados na instalação

Nenhum.

Outros scripts de pacote: 1. Dependências de execução: nenhuma. Dependências de desenvolvimento: 0.

## Código executável

.js 26 · .mjs 10

## Hosts citados no código

`api.github.com` (1), `api.together.xyz` (1), `github.com` (1), `upload.wikimedia.org` (1)

Número entre parênteses: arquivos que citam o host. Citar não prova que o código chama o host.

## Variáveis de ambiente lidas

`CHROME_PATH`, `HALLMARK_PUPPETEER`, `TOGETHER_API_KEY` ⚠

## Telemetria e analytics

- plausible: 1 arquivo(s), ex.: `skills/hallmark/scripts/sloplint.mjs`
- telemetry: 1 arquivo(s), ex.: `skills/hallmark/references/themes/index.json`

## Trechos de instrução para revisar

Nenhum.
