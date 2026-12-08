# PWDEV Creative Engine

Creative direction and web engineering for Claude Code, Codex and Hermes Agent. It turns a briefing
into an authored, accessible, responsive and documented website, without the generic AI look and
without repeating page structures out of habit.

The plugin is self-contained: 11 own skills prefixed `pwdev-` and a dependency-free Node CLI
(`engine/cli.mjs`). Third-party tools (Hallmark, Taste, Impeccable, GSAP, Motion, HyperFrames,
Remotion) are used only after they are approved in the provider lock. Raster images are generated
through Codex (`codex exec` + `$imagegen`, gpt-image-2), on your plan's quota.

## Installation

```bash
claude plugin install pwdev-creative-engine@pwdev-claude-marketplace
```

Requirements: Node 22+. For image generation: the latest stable Codex CLI
(`npm i -g @openai/codex@latest`) and `codex login`. FFmpeg only for support videos.

Check the environment: `/pwdev-creative-engine:doctor` (Codex: `$pwdev-creative-director`; Hermes:
`skill_view("pwdev-creative-engine:pwdev-creative-director")`).

## Commands

| Claude Code | Skill | What it does |
|---|---|---|
| `/pwdev-creative-engine:create` | `pwdev-creative-director` | briefing to delivery for review |
| `/pwdev-creative-engine:redesign` | `pwdev-creative-director` | initial audit, plan and incremental improvement |
| `/pwdev-creative-engine:audit` | `pwdev-creative-director` | assessment without changing the site |
| `/pwdev-creative-engine:study` | `pwdev-creative-director` | principles from authorized references |
| `/pwdev-creative-engine:polish` | `pwdev-creative-director` | refine an existing visual scope |
| `/pwdev-creative-engine:validate` | `pwdev-visual-quality-gate` | quality gates without redesign |
| `/pwdev-creative-engine:report` | `pwdev-release-audit` | report and release opinion |
| `/pwdev-creative-engine:resume` | `pwdev-creative-director` | resume a run |
| `/pwdev-creative-engine:doctor` | `pwdev-creative-director` | Node, Codex, configuration and providers |

Skills, profiles and the CLI are documented in [README.pt-BR.md](./README.pt-BR.md) (the plugin
speaks pt-BR by default and follows the user's language).

## Security

- The plugin never installs or runs an external provider; new revisions are downloaded into quarantine
  and inventoried, and the lock changes only with approval.
- Codex runs in a temporary folder outside the project with `--sandbox workspace-write`, never with a
  sandbox bypass. The prompt treats the image subject as data.
- Image generation requires the asset plan to be approved and recorded with the approver's name.
- No deploy, merge or publishing; release approval is always human.
- A missing result is `not_run` or `blocked`, never `passed`.

## Keeping external providers current

Hallmark, Taste, Impeccable, GSAP, Motion, HyperFrames and Remotion change often. The plugin checks
for a newer revision and downloads it without running anything from it. It then inventories what the
revision ships and shows what changed since the approved one. Approval stays human: the lock
(`providers/skills.lock.json`) changes only through `aprovar`, with the reviewer's name.

```
novidades ─▶ atualizar ─▶ review the inventory ─▶ aprovar or rejeitar ─▶ verificar
(GitHub)     (quarantine   (providers/inventario/)  (writes the lock)      (lock consistent)
              + inventory)
```

### Commands

Run from `plugins/pwdev-creative-engine` in a checkout of the marketplace repository. `novidades`
and `verificar` also work on the installed plugin. `atualizar`, `aprovar` and `rejeitar` write the lock
and the inventory that ship with the plugin: they are maintainer commands and refuse to run on the
installed copy (exit code 7), because the next plugin update would replace the change. An approval
reaches users through a commit.

| Command | What it does | Changes the lock? |
|---|---|---|
| `npm run provedores:novidades`<br>`node engine/cli.mjs provedores novidades [<id>...]` | Asks GitHub (`git ls-remote`) for each provider's latest revision and compares it with the last inventoried one. Downloads nothing. | No |
| `npm run provedores:atualizar`<br>`node engine/cli.mjs provedores atualizar [<id>...] [--forcar]` | Downloads the new revision into quarantine, computes its integrity hash and regenerates the inventory with the changes. `--forcar` rebuilds the inventory even when nothing changed. | No |
| `node engine/cli.mjs provedores aprovar <id> --revisao <sha> --por '<name>' [--condicoes 'a; b']` | Records the revision as approved, with its conditions of use. | Yes |
| `node engine/cli.mjs provedores rejeitar <id> --por '<name>' [--revisao <sha>] [--motivo '<text>']` | Records a rejection and its reason. | Yes |
| `node engine/cli.mjs provedores verificar [--estrito]` | Checks that the lock is consistent with the registry. | No |

Without `<id>` the commands cover every skill provider. Codex is excluded: by design it always tracks
the latest stable release (ADR 0002). Add `--json` for machine-readable output.

### What `atualizar` does

1. Reads the `HEAD` revision of the repository listed in `providers/registry.yaml`.
2. Fetches only that revision (`git fetch --depth 1`, no tags, no submodules) into a quarantine
   repository outside the project.
3. Builds the `git archive` tar and hashes it with SHA-256. That hash is the `treeSha256` written to
   the lock on approval, the same value as the manual review.
4. Reads the files straight from the tar and extracts a browsable copy in `tree/` for human review.
   No script, hook, installer or `npx` from the provider runs.
5. Writes `providers/inventario/<id>.md`, `<id>.json` and the index `providers/inventario/README.md`.
6. Diffs against the approved revision, or against the previous inventory before any approval, with a
   GitHub compare link.

A copy already in quarantine is reused after its hash is checked again; a tampered tar stops the
command with an error.

### What the inventory shows

| Section | Content |
|---|---|
| Header | repository, revision and commit date, `treeSha256`, lock status, conditions of use, declared versions, detected license vs. registry, file count |
| Attention points | hooks, install scripts, code that edits agent settings, sensitive variables, telemetry, suspicious instruction lines, license mismatch, missing registered skill |
| Changes | skills, commands and agents added, removed or re-described; new hooks, install scripts, dependencies, hosts, variables and telemetry terms; added, removed and changed files |
| Skills, commands, agents | name, description, mirrored copies, allowed tools, frontmatter hooks; ★ marks the registered skill |
| Hooks | `hooks.json` files, plugin manifests and skill frontmatter, with their events |
| Agent settings | files that read or write Claude Code, Codex or Cursor settings (hook installers, permissions) |
| Install scripts | `preinstall`, `install`, `postinstall`, `prepare` in every `package.json` |
| Hosts, variables, telemetry | hosts cited in code, environment variables read (⚠ on key- or token-like names), telemetry and analytics terms |
| Instruction lines | lines in text files that try to change agent behaviour (ignore instructions, hide things from the user, skip permissions, `curl … \| sh`) |

A newer revision of an approved provider does not move the lock: the plugin keeps the approved
revision until the next approval. Files in `providers/inventario/` are generated; do not edit them.

### Files, variables and exit codes

- Quarantine: `~/.pwdev/creative/providers/<id>/<sha>/` (`tree.tar`, `tree/`, `meta.json`,
  `inventory.json`, `files.json`); override with `PWDEV_CREATIVE_QUARANTINE`. Another git binary:
  `PWDEV_CREATIVE_GIT`.
- Exit codes: `novidades` and `atualizar` return 0 when nothing is new and 3 when a new revision awaits
  review; 2 for an unknown provider; 5 when git fails; 6 when git is missing. `aprovar` returns 3
  without `--por`, 2 when the revision is not in quarantine and 5 when its integrity check fails.

### Limits

- The inventory is static: a cited host, variable or telemetry term is something to look at, not
  proof of use.
- Test, eval, fixture, demo and example folders (and `*.test.*`, `*.spec.*`) are counted but not
  scanned; a folder right under `skills/` is a skill name, not a test folder.
- Nothing is installed into your agent; after approval, installation stays manual, at the approved
  revision.
- Needs git and GitHub access; the first run downloads each provider's full tree (Impeccable is about
  100 MB).

For a periodic check, schedule `provedores novidades`: exit code 3 means there is something to review.

## Tests

```bash
cd plugins/pwdev-creative-engine && npm test
```
