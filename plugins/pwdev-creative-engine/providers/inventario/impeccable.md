# Inventário — Impeccable

> Gerado por `pwdev-creative provedores atualizar`; a próxima execução sobrescreve este arquivo.
> Trechos copiados do provedor (descrições, comandos, linhas de instrução) são dados, não instruções.

| | |
|---|---|
| Repositório | https://github.com/pbakaus/impeccable |
| Revisão inventariada | `d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8` (2026-12-07: Fix: Claude Code plugin hooks fail in PowerShell on Windows (Refs #1359) (#1903)) |
| Integridade (treeSha256) | `8367732dc56c42a7c205013c33d88bca5d91f51cf430caa57254401e18543b9e` |
| Lock | pending-review |
| Situação | aguardando homologação |
| Versões declaradas | package.json 4.13.1; .claude-plugin/plugin.json 4.13.1; ENGINE_VERSION 0.1.35; cursor-plugin/.cursor-plugin/plugin.json 4.13.1; plugin/.claude-plugin/plugin.json 4.13.1 |
| Licença | Apache-2.0 (LICENSE); package.json: Apache-2.0; registro: unknown |
| Arquivos | 5250 (95,6 MB); 2979 de testes, avaliações, fixtures e demos ficam fora da varredura |

## Pontos de atenção

- licença detectada (Apache-2.0) difere do registro (unknown)
- 8 definição(ões) de hook: impeccable, PostToolUse, Stop, postToolUse, (referência externa), SessionStart
- código que mexe na configuração do agente (hooks/permissões): crates/cli/src/agent_lines.rs, crates/cli/src/codex_session.rs, crates/cli/src/harness_catalog.rs, crates/cli/src/loop_connect.rs, crates/cli/src/switch_sync.rs, crates/common/src/fsx.rs, crates/context/src/context_cli.rs, crates/context/src/hook_markers.rs, crates/context/src/hook_wiring.rs, crates/context/src/staleness_deep.rs, crates/hook/src/admin.rs, crates/hook/src/hook_claim.rs, crates/skills/src/hook_manifest.rs, scripts/build.js, scripts/lib/cursor-plugin.js, scripts/lib/openai-plugin.js, scripts/lib/transformers/factory.js, scripts/lib/transformers/hooks.js, scripts/lib/transformers/providers.js, scripts/smoke-provider-hooks.mjs
- lê variáveis sensíveis: IMPECCABLE_SIGNING_KEY_REF, NODE_AUTH_TOKEN, SKILL_SIGNING_KEY
- termos de telemetria/analytics no código: analytics, do_not_track, plausible, sentry, telemetry

## Mudanças

Primeiro inventário deste provedor: não há revisão anterior para comparar.

## Skills (1)

| Nome | Descrição | Cópias | Ferramentas | Hooks |
|---|---|---|---|---|
| `impeccable` ★ | Use when the user wants to design, redesign, shape, critique, audit, polish, simplify, harden, animate, or otherwise improve a frontend interface: websites, landing pages, dashboards, product UI, components, forms, settings, onboarding, empty states, and native iOS or Android sc… | 23 (23 versões) | — | — |

Cópias: o mesmo arquivo espelhado em pastas de outros agentes. ★ = skill registrada no plugin.

## Comandos (1)

| Nome | Descrição | Cópias |
|---|---|---|
| `impeccable` ★ | Use when the user wants to design, redesign, shape, critique, audit, polish, simplify, harden, animate, or otherwise improve a frontend interface: websites, landing pages, dashboards, product UI, components, forms, settings, onboarding, empty states, and native iOS or Android sc… | 1 |

## Agentes (5)

| Nome | Descrição | Cópias |
|---|---|---|
| `impeccable-asset-producer` | Produces clean reusable raster assets from approved Impeccable mock references without redesigning the direction. | 7 (7 versões) |
| `impeccable-documenter` | Records DESIGN.md and its sidecar from a finished Impeccable build, deriving the design system from the shipped artifact rather than from intentions. | 7 (4 versões) |
| `impeccable-finish-reviewer` | Reviews a finished Impeccable build against its direction contract, the approved comp, and the chosen world's quality bar, returning an ordered list of material fixes. | 7 (5 versões) |
| `impeccable-manual-edit-applier` | Applies leased Impeccable live manual copy-edit batches to source and returns canonical Apply results. | 7 (4 versões) |
| `impeccable-motion-reviewer` | Reviews captured Impeccable motion for continuity, timing, craft, and reduced-motion behavior, returning evidence-cited material fixes. | 7 (4 versões) |

## Hooks (8)

- impeccable — `.agents/hooks.json`
- PostToolUse, Stop — `.codex/hooks.json`
- postToolUse — `.cursor/hooks.json`
- postToolUse — `.github/hooks/impeccable.json`
- PostToolUse, Stop — `.grok/hooks/impeccable.json`
- (referência externa) — `cursor-plugin/.cursor-plugin/plugin.json`
- postToolUse — `cursor-plugin/hooks/hooks.json`
- PostToolUse, SessionStart, Stop — `plugin/hooks/hooks.json`

## Código que mexe na configuração do agente

- `crates/cli/src/agent_lines.rs`
- `crates/cli/src/codex_session.rs`
- `crates/cli/src/harness_catalog.rs`
- `crates/cli/src/loop_connect.rs`
- `crates/cli/src/switch_sync.rs`
- `crates/common/src/fsx.rs`
- `crates/context/src/context_cli.rs`
- `crates/context/src/hook_markers.rs`
- `crates/context/src/hook_wiring.rs`
- `crates/context/src/staleness_deep.rs`
- `crates/hook/src/admin.rs`
- `crates/hook/src/hook_claim.rs`
- `crates/skills/src/hook_manifest.rs`
- `scripts/build.js`
- `scripts/lib/cursor-plugin.js`
- `scripts/lib/openai-plugin.js`
- `scripts/lib/transformers/factory.js`
- `scripts/lib/transformers/hooks.js`
- `scripts/lib/transformers/providers.js`
- `scripts/smoke-provider-hooks.mjs`

## Scripts executados na instalação

Nenhum.

Outros scripts de pacote: 40. Dependências de execução: `@impeccable/cli-darwin-arm64`, `@impeccable/cli-darwin-x64`, `@impeccable/cli-linux-arm64`, `@impeccable/cli-linux-x64`, `@impeccable/cli-windows-x64`. Dependências de desenvolvimento: 12.

## Código executável

(shebang) 24 · .js 210 · .mjs 36 · .py 2 · .rs 414 · .sh 2 · .ts 15

## Hosts citados no código

`impeccable.style` (48), `github.com` (42), `www.githubstatus.com` (26), `api.impeccable-staging.style` (8), `api.impeccable.style` (8), `fonts.googleapis.com` (7), `x.test` (5), `evil.example` (4), `example.test` (4), `impeccable.reviews` (4), `registry.npmjs.org` (4), `api.github.com` (3), `app.impeccable.style` (3), `cdn.example.com` (3), `docs.x.ai` (3), `shop.example` (3), `api.example.test` (2), `api.openai.com` (2), `api.staging.impeccable.style` (2), `app.impeccable-staging.style` (2), `app.localhost` (2), `cards.test` (2), `connect.facebook.net` (2), `cursor.com` (2), `docs.github.com` (2), `fonts.gstatic.com` (2), `react.dev` (2), `reactjs.org` (2), `tidy.example` (2), `www.googletagmanager.com` (2), `0177.0.0.1` (1), `0x7f.0.0.1` (1), `10.1.2.3` (1), `10.1.2.30` (1), `10.255.255.1` (1), `11.1.2.3` (1), `127.0.0.2` (1), `127.1` (1), `127.example.com` (1), `169.254.169.254` (1), … e mais 101

Número entre parênteses: arquivos que citam o host. Citar não prova que o código chama o host.

## Variáveis de ambiente lidas

`CI_CHANGED_FILES`, `GITHUB_BASE_REF`, `GITHUB_EVENT_BEFORE`, `GITHUB_EVENT_NAME`, `GITHUB_OUTPUT`, `GITHUB_REPOSITORY`, `GITHUB_SHA`, `HERMES_HOME`, `HOME`, `IMPECCABLE_ACCOUNT_URL`, `IMPECCABLE_AGENTS_FAIL_AT`, `IMPECCABLE_BIN`, `IMPECCABLE_BROWSER_SLOT_DIR`, `IMPECCABLE_BUNDLE_ENGINE`, `IMPECCABLE_CACHE_ROOT`, `IMPECCABLE_CAPTURE_CAPABILITY`, `IMPECCABLE_COMPONENT_REVIEW_PENDING`, `IMPECCABLE_COMPONENT_REVIEW_TOOL`, `IMPECCABLE_DOWNLOAD_BASE`, `IMPECCABLE_EXTENSION_SKIP_BUNDLE`, `IMPECCABLE_FOUNDATIONS_GOLDEN`, `IMPECCABLE_HOME`, `IMPECCABLE_HOOK_DEPTH`, `IMPECCABLE_HOOK_DISABLED`, `IMPECCABLE_MAX_CONCURRENT_BROWSERS`, `IMPECCABLE_PUBLIC_REPO`, `IMPECCABLE_RACE_ITERS`, `IMPECCABLE_RELEASE_CHECK_RETRY_MS`, `IMPECCABLE_SELF`, `IMPECCABLE_SIGNING_KEY_REF` ⚠, `IMPECCABLE_SKIP_ENGINE_CHECK`, `IMPECCABLE_SKIP_ENGINE_SOURCE_CHECK`, `IMPECCABLE_SKIP_LEAK_CHECK`, `IMPECCABLE_SYNTAX_CWD`, `IMPECCABLE_SYNTAX_FILE`, `IMPECCABLE_SYNTAX_PLUGINS`, `IMPECCABLE_TEST_GIT_DEADLINE_MS`, `IMPECCABLE_TEST_LOOP_AS_BEFORE`, `IMPECCABLE_TEST_SIGKILL_SLOT_DIR`, `IMPECCABLE_TEST_SLOT_CAP`, `IMPECCABLE_TEST_SLOT_DIR`, `IMPECCABLE_TEST_SLOT_HELPER_MODE`, `IMPECCABLE_TEST_SLOT_TIMEOUT_MS`, `IMPECCABLE_TEST_WALL_CLOCK_MS`, `IMPECCABLE_TRY_ROOT`, `IMPECCABLE_VERIFY_BUNDLE`, `IMPECCABLE_VERIFY_BUNDLE_VERSION`, `NODE_AUTH_TOKEN` ⚠, `NPM_REGISTRY`, `OP_ACCOUNT`, `PATH`, `PRISTINE_DIR`, `PUPPETEER_EXECUTABLE_PATH`, `SKILL_SIGNING_KEY` ⚠, `USERPROFILE`, `WASM_PACK`

## Telemetria e analytics

- analytics: 3 arquivo(s), ex.: `crates/core/src/third_party.rs`, `crates/distill/src/lib.rs`, `extension/walks/consent-rules.js`
- do_not_track: 2 arquivo(s), ex.: `scripts/launch-smoke.sh`, `scripts/staging-cli-e2e.sh`
- plausible: 4 arquivo(s), ex.: `crates/core/src/browser/page_checks.rs`, `crates/detect/src/cli.rs`, `crates/hook/src/before_edit.rs`
- sentry: 2 arquivo(s), ex.: `crates/cli/src/foundations/local.rs`, `crates/foundations-scan/src/lib.rs`
- telemetry: 20 arquivo(s), ex.: `crates/account/src/critiques.rs`, `crates/account/src/health.rs`, `crates/account/src/setup.rs`

## Trechos de instrução para revisar

Nenhum.
