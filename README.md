# PWDEV Marketplace

*Leia em [Português Brasileiro](./README.pt-BR.md).*

Marketplace of plugins for Claude Code, Codex and compatible PWDEV runtimes.

## Install

```bash
claude plugin marketplace add /path/to/pwdev-claude-marketplace
claude plugin install <plugin>@pwdev-claude-marketplace
```

Restart the runtime after installation. Read each plugin README for its setup and permissions.

## Choose by goal

| Goal | Plugins |
|---|---|
| Spec-driven development | [pwdev-power](./plugins/pwdev-power/), [pwdev-flow](./plugins/pwdev-flow/), [sdd-composy](./plugins/sdd-composy/) |
| Coding and delegation | [pwdev-code](./plugins/pwdev-code/), [pwdev-feat](./plugins/pwdev-feat/), [pwdev-hermes-orca](./plugins/pwdev-hermes-orca/) |
| Requirements and UI/UX | [pwdev-prd](./plugins/pwdev-prd/), [pwdev-uiux](./plugins/pwdev-uiux/) |
| Creative direction and web design | [pwdev-creative-engine](./plugins/pwdev-creative-engine/) |
| Quality assurance | [pwdev-qa](./plugins/pwdev-qa/) |
| Skill engineering | [pwdev-skills](./plugins/pwdev-skills/) |
| Copy and social content | [pwdev-copy](./plugins/pwdev-copy/), [pwdev-social-media](./plugins/pwdev-social-media/) |
| Media: models, providers, cost and video editing | [pwdev-media](./plugins/pwdev-media/), [pwdev-video-hyperframes](./plugins/pwdev-video-hyperframes/), [pwdev-video-remotion](./plugins/pwdev-video-remotion/), [pwdev-video-tutorial](./plugins/pwdev-video-tutorial/), [pwdev-motion-engine](./plugins/pwdev-motion-engine/) |
| Visual planning | [pwdev-excalidraw](./plugins/pwdev-excalidraw/) |
| Documentation sites | [pwdev-fumadocs](./plugins/pwdev-fumadocs/) |
| DevOps and operations | [pwdev-devops](./plugins/pwdev-devops/) |
| Knowledge and integrations | [pwdev-brain](./plugins/pwdev-brain/), [pwdev-github](./plugins/pwdev-github/), [pwdev-glpi](./plugins/pwdev-glpi/), [pwdev-obsidian](./plugins/pwdev-obsidian/), [pwdev-postgres](./plugins/pwdev-postgres/), [pwdev-youtrack](./plugins/pwdev-youtrack/) |
| Terminal support | [pwdev-statusline](./plugins/pwdev-statusline/), [pwdev-mods](./plugins/pwdev-mods/) |

### PWDEV Flow — dual runtime

`pwdev-flow` is the portable PWDEV workflow for Claude Code and Codex. The
same approval-gated skills and `.planning/flow` artifacts work in both
runtimes; isolated fleets select an explicit native engine (`claude` or
`codex`) and keep privileged execution vectors separate.

Claude fleet members execute through `claude -p`; Codex members execute
through `codex exec`, with no cross-runtime fallback.

Commands: `/pwdev-flow:init`, `/pwdev-flow:discover`, `/pwdev-flow:design`,
`/pwdev-flow:plan`, `/pwdev-flow:execute`, `/pwdev-flow:review`,
`/pwdev-flow:verify`, `/pwdev-flow:simplify`, `/pwdev-flow:quick`,
`/pwdev-flow:product`, `/pwdev-flow:memory`, `/pwdev-flow:health`,
`/pwdev-flow:audit`, `/pwdev-flow:maintenance`, `/pwdev-flow:compat`,
`/pwdev-flow:delegate`, `/pwdev-flow:fleet`.

---

## Plugins

| Plugin | Description | Version | License |
|--------|-------------|:-------:|:-------:|
| [**pwdev-flow**](./plugins/pwdev-flow/) | Portable spec-driven development for Claude Code **and** Codex — one `.planning/flow` contract, 17 commands, semantic opt-in audit, guarded external CLI delegation, isolated native fleets (`claude -p` / `codex exec`) | 0.6.0 | Apache-2.0 |
| [**sdd-composy**](./plugins/sdd-composy/) | Portable spec-driven development for Claude Code, Codex, Hermes and OpenCode — shared contracts, durable state, OKF v0.2 artifacts, traceability, bounded loops, and isolated fleets | 0.1.0 | Apache-2.0 |
| [**pwdev-power**](./plugins/pwdev-power/) | Disciplined spec-driven development for Claude Code, Codex **and** Hermes Agent — brainstorm gate, plans with verbatim constraints, subagent-driven execution with a ledger and bounded fix loop, adversarial verification, codebase map, isolated cmux fleets as a visual panel or unattended | 0.2.0 | Apache-2.0 |
| [**pwdev-code**](./plugins/pwdev-code/) | Spec-driven development — 8 real subagents (incl. advisor), per-task model routing, memory graph, opt-in parallel waves, external CLI delegation (Codex/OpenCode/Kimi/Gemini/Kiro), 23 commands | 2.4.0 | Apache-2.0 |
| [**pwdev-uiux**](./plugins/pwdev-uiux/) | UI/UX engineering — 6 real subagents, 5-phase workflow with gates, Figma, WCAG 2.1 AA | 2.0.1 | Apache-2.0 |
| [**pwdev-feat**](./plugins/pwdev-feat/) | Fast feature development for Claude Code, Codex, Hermes and OpenCode — evidence-based codebase map, PWDEVIA plans with traceable criteria, executor with resume, rule-cited reviews, E2E scenarios for Playwright, GitHub issue loop to PR | 3.2.1 | Apache-2.0 |
| [**pwdev-hermes-orca**](./plugins/pwdev-hermes-orca/) | Hermes Agent as Orca coordinator — GitHub issues into a user-approved DAG, one supervised Orca worker per issue running pwdev-feat `feat-loop` (plan → exec → review → PR), worker gates answered through `orca ask`, per-issue report; never merges | 0.1.1 | Apache-2.0 |
| [**pwdev-prd**](./plugins/pwdev-prd/) | Interview-driven PRDs for Claude Code, Codex, Hermes Agent and OpenCode — 12-step inline interview, approval gate, roadmap with dependency chain (waves, critical path), publish to GitHub | 3.0.0 | Apache-2.0 |
| [**pwdev-qa**](./plugins/pwdev-qa/) | Portable quality assurance for Claude Code, Codex and Hermes Agent — 10 workflows, 17 specialist guides, tool recommendation, auditable evidence, offline HTML and PDF reports | 0.1.0 | Apache-2.0 |
| [**pwdev-skills**](./plugins/pwdev-skills/) | Skill engineering for Claude Code, Codex, Hermes Agent and OpenCode — review and refactor skills, lean/guided profiles by measurement, runtime and model discovery, objective headless A/B benchmarks across the same four runtimes | 0.1.0 | Apache-2.0 |
| [**pwdev-copy**](./plugins/pwdev-copy/) | Trainable copywriting framework — 20 skills across the full cycle (VOC research → copy → review → analysis), 5 real subagents | 1.1.0 | Apache-2.0 |
| [**pwdev-social-media**](./plugins/pwdev-social-media/) | AI creatives for social media on Claude Code, Codex and Hermes Agent — concept, cost triage, generation through pwdev-media (Ideogram, Flux, Leonardo, Runway, Magnific, OpenRouter, fal) with estimate and confirmation, curation, optional Figma, every format, test batches, accessibility gate; 22 skills, 4 subagents | 3.0.0 | Apache-2.0 |
| [**pwdev-devops**](./plugins/pwdev-devops/) | Platform, operations & incident response — safe-execution posture with guard script, 24 skills, 4 subagents | 1.0.0 | Apache-2.0 |
| [**pwdev-youtrack**](./plugins/pwdev-youtrack/) | YouTrack management — official built-in MCP server (2025.3+) for issues, articles & work log; REST fallback for boards, sprints, time reports | 1.0.0 | Apache-2.0 |
| [**pwdev-github**](./plugins/pwdev-github/) | GitHub Projects for Claude Code, Codex, Hermes Agent and OpenCode — customizable templates, idempotent roadmap publishing (issues, sub-issues, milestones, native blocked-by) and a skill to create, update and close issues and Project tasks, via gh CLI | 0.1.0 | Apache-2.0 |
| [**pwdev-glpi**](./plugins/pwdev-glpi/) | Multi-runtime GLPI 10/11 ITSM for Claude Code, Codex and Hermes — own MCP server via npx (@soarescbm/mcp-glpi): tickets CRUD, triage with MCP prompts, queue reports, assets & KB | 1.4.0 | Apache-2.0 |
| [**pwdev-postgres**](./plugins/pwdev-postgres/) | PostgreSQL — own MCP server via npx (@soarescbm/postgres-mcp): AST-validated read-only SELECT, schema inspection, DML/DDL with mandatory dry-run | 1.0.0 | Apache-2.0 |
| [**pwdev-obsidian**](./plugins/pwdev-obsidian/) | Obsidian vault — MCP server built into the Local REST API community plugin: read, write and structurally edit notes (heading/block/frontmatter), JsonLogic and free-text search, tags, active file, command palette | 1.0.0 | Apache-2.0 |
| [**pwdev-brain**](./plugins/pwdev-brain/) | Second brain as an LLM Wiki (Karpathy pattern) in Open Knowledge Format v0.2 — discussed ingest with per-claim citations, cited query, compliance lint; 2 subagents, embedded read-only MCP (6 tools) | 1.1.0 | Apache-2.0 |
| [**pwdev-excalidraw**](./plugins/pwdev-excalidraw/) | Visual planning with Excalidraw diagrams through the official MCP server — architecture, flows, dependencies, decisions and editable roadmaps | 0.2.0 | Apache-2.0 |
| [**pwdev-fumadocs**](./plugins/pwdev-fumadocs/) | Fumadocs documentation sites for Claude Code, Codex, Hermes Agent and OpenCode — live official docs through the Fumadocs MCP server, setup, MDX content and navigation, features via @fumadocs/cli, deterministic project scanner, verified by type-check and build | 0.1.0 | Apache-2.0 |
| [**pwdev-media**](./plugins/pwdev-media/) | Core of the media suite for Claude Code, Codex and Hermes Agent — catalog of AI models and apps in 14 categories with an update routine, generation through OpenRouter, fal and ElevenLabs with estimate and confirmation, keys in the Keychain, monthly budget, ledger, creative formats with safe zones | 0.5.0 | Apache-2.0 |
| [**pwdev-video-hyperframes**](./plugins/pwdev-video-hyperframes/) | Talking-video editing by conversation with HyperFrames for Claude Code, Codex and Hermes Agent — cut by the waveform (no breaths, last good take), word-timed captions, zooms, safe-zone texts, custom scenes with the official HyperFrames skills, music and effects, studio sample and render quality gate | 0.2.0 | Apache-2.0 |
| [**pwdev-video-remotion**](./plugins/pwdev-video-remotion/) | Talking-video editing by conversation with Remotion (React) for Claude Code, Codex and Hermes Agent — same flow and projeto.json as pwdev-video-hyperframes: cut by the waveform, word-timed captions, zooms, custom React scenes, music, Remotion Studio, render quality gate and a Remotion license check | 0.2.0 | Apache-2.0 |
| [**pwdev-video-tutorial**](./plugins/pwdev-video-tutorial/) | Explainer and tutorial videos of software systems for Claude Code, Codex and Hermes Agent — code scan plus live navigation with playwright-cli, system map, video roadmap, storytelling scripts, free local pt-BR narration, screen recording with blurred personal data, assembly with captions and click zoom, text tutorial | 0.1.0 | Apache-2.0 |
| [**pwdev-motion-engine**](./plugins/pwdev-motion-engine/) | Local 10–60 s motion design productions for Claude Code and Codex — brief, script, frame-accurate storyboard, animatic, preview and master with Remotion, FFmpeg QA, captions and human approvals bound to each artifact's hash | 0.1.0 | Apache-2.0 |
| [**pwdev-creative-engine**](./plugins/pwdev-creative-engine/) | Creative direction and web engineering for Claude Code, Codex and Hermes Agent — briefing, PRD, reference study, direction, design system, visual assets generated through Codex (codex exec + $imagegen) with per-stage approval, motion budgets per profile, Vue/Laravel/Tailwind implementation, evidence-backed quality gates; institutional, GovTech, HealthTech, SaaS and landing-page profiles | 0.3.3 | Apache-2.0 |
| [**pwdev-statusline**](./plugins/pwdev-statusline/) | Rich terminal status line — dynamic colors, formatted tokens, fully configurable | 1.1.0 | Apache-2.0 |
| [**pwdev-mods**](./plugins/pwdev-mods/) | Claude Code mod — management pane for subagents (monitor, stop, spawn), tokens, cost and daily history | 0.1.0 | Apache-2.0 |

### pwdev-power

Disciplined development that runs on **three runtimes** — Claude Code, Codex and
Hermes Agent — from one set of skills, with isolated autonomous fleets on
**cmux**.

```
[MAP] ─▶ PRD ─▶ ROADMAP ─▶ BRAINSTORM ─▶ PLAN ─▶ EXECUTE ─▶ VERIFY ─▶ FINISH
```

It pairs a product layer — a requirement, then a `Phase → Epic → Feature → Task`
roadmap with mandatory traceability — with subagent-driven execution: a durable
ledger, one brief per task, a fresh reviewer between tasks, and a fix loop capped
at five rounds with every judgement call recorded as a ruling.

Three rules hold throughout, each written against the rationalization that
defeats it: **no production code without a failing test observed failing**, **no
fix without root cause first**, and **no success claim without running the
command and reading its output**. Verification is adversarial — the verifier is
told to *refute* completion, not confirm it.

`init` maps the codebase into four context documents so a design does not
re-derive the architecture every phase. The privileged provider command exists in
exactly one adapter per runtime; the runtime is fixed by the launcher chosen
before any mutation, and a runner whose adapter disagrees refuses to start. With
Hermes present, approved phases can also be dispatched through its Kanban board.

Fleets are how several approved phases run at once, and how you watch them is
the choice. `/pwdev-power:fleet` opens a **visual cmux panel** by default — one
pane per phase, each an interactive session in its own worktree already reading
that phase's spec and plan, one to four members, one panel at a time. `--auto`
runs the unattended fleet instead, driving `plan → execute → review → verify` on
its own and reporting through the sidebar. Watching is not approving: both
vectors run with permissions bypassed, so both require you to acknowledge the
dangerous flag before anything launches. A member that stopped mid-flight
resumes with `--resume`, re-running the stage its runner status records rather
than starting over — and that flag is also the only thing that may restart a
member parked at `NEEDS_HUMAN`.

**Subagents:** mapper, roadmap, implementer, task-reviewer, verifier

**Ships:** 7 commands · 5 subagents · 16 skills · hooks

See the [full plugin documentation](./plugins/pwdev-power/README.md).

### pwdev-flow

Portable, approval-gated development that runs natively in **both Claude Code
and Codex** from one source package. The workflow contracts live in
runtime-neutral skills and references; each host gets a thin adapter.

```
DISCOVER ─▶ DESIGN ─▶ PLAN ─▶ EXECUTE ─▶ [SIMPLIFY] ─▶ REVIEW ─▶ VERIFY
```

A workflow started in one runtime can be continued in the other: both read and
write the same `.planning/flow` artifacts. Autonomous fleets run approved phases
in isolated Git worktrees with their own Docker stack and tmux pane, driven by
the runtime's own headless CLI — `claude -p` or `codex exec`. The two privileged
vectors are built in separate adapters and can never turn into one another.

**No subagents, no hooks, no MCP servers**, by design: the audit trail is a
semantic, opt-in JSONL log written only after an action actually happened, so it
stays meaningful in both hosts instead of being host-specific telemetry.

**Ships:** 17 commands · 17 skills · no subagents, no hooks, no MCP

See the [full plugin documentation](./plugins/pwdev-flow/README.md).

### sdd-composy

Portable spec-driven development for Claude Code and Codex from one shared contract set.
It keeps human contracts under `tasks/prd-<slug>/`, operational state under
`.planning/sdd-composy/`, and generated project Markdown aligned with OKF v0.2.

```
INIT ─▶ MAP ─▶ PRD ─▶ STORIES ─▶ TECHSPEC ─▶ TASKS ─▶ EXECUTE ─▶ QA ─▶ EVIDENCE ─▶ REVIEW ─▶ VERIFY
```

**Ships:** 17 commands · 17 skills · no subagents · no MCP

See the [full plugin documentation](./plugins/sdd-composy/README.md).

### pwdev-code

Spec-driven development with **hybrid orchestration**: interactive phases run
in the main conversation; heavy work is delegated to **8 real subagents**
across **6 phases** with correction loops and a **curated project memory
graph**.

```
PRD ─▶ ROADMAP ─▶ DISCOVER ─▶ DESIGN ─▶ PLAN ─▶ EXECUTE ─▶ [SIMPLIFY] ─▶ REVIEW ─▶ VERIFY
```

**Subagents:** executor, advisor, simplifier, code-reviewer, qa, adversarial verifier, researcher, roadmap
**Inline personas:** interviewer, architect, planner, product manager, quick engineer

**Ships:** 23 commands · 8 subagents · 2 skills · hooks

See the [full plugin documentation](./plugins/pwdev-code/README.md).

### pwdev-uiux

Stack-agnostic UI/UX engineering: **6 real subagents + 2 inline personas**
across a 5-phase workflow with human gates.

```
UNDERSTAND ─▶ STRUCTURE ─▶ IMPLEMENT ─▶ REVIEW ─▶ HANDOFF
```

**Subagents:** UX Analyst, Design Bridge, UI Scanner, UI Builder, A11y Reviewer, UX Critic
**Inline personas:** Orchestrator (gates), Theme Builder (brand interview)

**Key features:** Figma MCP integration, WCAG 2.1 AA auditing, 7-axis UX review, project-specific contextual skills

**Ships:** 13 commands · 6 subagents · 10 skills · hooks

See the [full plugin documentation](./plugins/pwdev-uiux/README.md).

### pwdev-feat

Fast AI-assisted feature development using the **PWDEVIA 7-question methodology**, portable to **Claude Code, Codex, Hermes Agent and OpenCode**. Map the codebase with evidence, get a structured plan with traceable acceptance criteria, execute it, review it.

```
Map (evidence) ─▶ Plan (PWDEVIA, inline, linted) ─▶ Execute (subagent or inline, IMPLEMENT/REPORT, resume) ─▶ Review
```

**Agents:** PWDEVIA (inline planner) + executor and advisor (subagents on every runtime that has them, inline otherwise); reads pwdev-code's curated project memory when present

**Plan types:** Feature, Backend, Frontend, Test, Review, Quick — UI verified with `playwright-cli` and declarative E2E scenarios exportable to Playwright Test

**Ships:** 13 commands · 2 subagents · 13 skills · hooks

See the [full plugin documentation](./plugins/pwdev-feat/README.md).

### pwdev-hermes-orca

Hermes Agent coordinates supervised **Orca** workers over **GitHub issues**. You approve the DAG once; Hermes dispatches one worker per issue into its own Orca worktree, each running pwdev-feat `feat-loop` in orchestrated mode, answers the workers' gates through `orca ask`, escalates scope changes to you and closes each issue with a validated PR and a comment.

```
Issues ─▶ Hermes (DAG gate) ─▶ Orca Run ─▶ worker per issue: plan → exec → review → PR ─▶ report
```

**Requires:** Orca (Hermes opened in an Orca terminal), `gh`, pwdev-feat ≥ 3.2.0 on each routed agent

**Ships:** 1 skill (Hermes) · read-only preflight · Hermes adapter (first-turn bootstrap only inside Orca) — never merges

See the [full plugin documentation](./plugins/pwdev-hermes-orca/README.md).

### pwdev-prd

Interview-driven **PRD creation** with a 12-step structured process — run
inline (the interviewer talks to you). Technology-agnostic, outputs Markdown +
canonical JSON; an approved PRD becomes a roadmap with an explicit dependency
chain, published to GitHub through pwdev-github.

```
Interview (12 steps) ─▶ PRD.md (APPROVED, RN) ─▶ roadmap + DEPENDENCIES.md ─▶ stories (US, CA, RN) per feature ─▶ GitHub Project (pwdev-github)
```

**Outputs:** Structured PRD with objectives, metrics, functional/non-functional requirements, architecture, risks, acceptance criteria

Portable: nine `prd-*` skills run on Claude Code, Codex, Hermes Agent and OpenCode
(`python3 plugins/pwdev-prd/.opencode-plugin/install.py` for OpenCode).

**Ships:** 9 commands · 9 skills · 1 subagent (roadmap) · hooks

See the [full plugin documentation](./plugins/pwdev-prd/README.md).

### pwdev-github

**GitHub Projects and issues** through the `gh` CLI: Projects from customizable
presets (or copied from a template Project), roadmaps published with sub-issues,
milestones and native blocked-by, and a skill for day-to-day issue work.

```
roadmap.json ─▶ Project from template ─▶ issues + sub-issues + blocked-by ─▶ github-issues skill
```

Portable: five `github-*` skills run on Claude Code, Codex, Hermes Agent and OpenCode
(`python3 plugins/pwdev-github/.opencode-plugin/install.py` for OpenCode).

**Ships:** 4 commands · 5 skills · no subagents

See the [full plugin documentation](./plugins/pwdev-github/README.md).

### pwdev-qa

**Portable quality assurance** for Claude Code, Codex and Hermes Agent: intent
routing across ten QA workflows, specialist guidance for web, API, mobile, data,
accessibility, performance, security, automation and production, tool
recommendation from observed context, auditable evidence, and equivalent
offline HTML and PDF reports.

```
init ─▶ strategy ─▶ test / explore ─▶ bug ─▶ regression ─▶ review ─▶ release ─▶ report
```

**Skills:** qa (intent→workflow router), 17 qa-specialist-* guides, qa-tooling
**Key features:** evidence with SHA-256 digests, acceptance never inferred from confidence, offline HTML and PDF parity, no mandatory MCP server

**Ships:** 10 commands · 29 skills · no MCP

See the [full plugin documentation](./plugins/pwdev-qa/README.md).

### pwdev-skills

**Skill engineering** for Claude Code, Codex, Hermes Agent and OpenCode: review or refactor an existing
`SKILL.md` into a smaller always-loaded core with conditional references, choose lean/guided
profiles by measurement, discover the runtimes and models available here, size skills with a
generic tokenizer, and compare a candidate with the previous version through headless A/B
benchmarks across the same four runtimes, graded objectively under a budget. Claude Code, Codex and
Hermes load it as a plugin; OpenCode has no plugin format for skills, so the plugin ships its own
adapter — `python3 plugins/pwdev-skills/.opencode-plugin/install.py` links the skill into
`~/.config/opencode/skills/` (or `--project .`), `--uninstall` removes only what it installed.

```
discover runtimes & models ─▶ review / refactor ─▶ tokens ─▶ A/B benchmark ─▶ per-model efficiency table
```

**Skills:** skill-refactor (review contract, ten optimization rules, runtime contract)
**Key features:** runtime and model discovery with sources, explicit or recorded effort per run, cost per accepted task, budget cap, sanitized records

**Ships:** 1 skill · no subagents · no MCP

See the [full plugin documentation](./plugins/pwdev-skills/README.md).

### pwdev-copy

Trainable **copywriting framework** (docs in PT-BR): one context file defines
brand, ICP, and voice; **20 skills** produce consistent copy from it. The same
installation serves any client — you swap the training file.

```
treinar ─▶ voc ─▶ brief ─▶ copy ─▶ revisar ─▶ publicar ─▶ analisar ↺
```

**Subagents:** voc, copywriter, reviewer, adversarial-copy, analyst
**Key features:** 7-sweep anti-slop review, adversarial conversion review, Ogilvy brief gate, performance analysis loop

**Ships:** 9 commands · 5 subagents · 20 skills

See the [full plugin documentation](./plugins/pwdev-copy/README.md) (PT-BR).

### pwdev-social-media

AI **creatives for social media** (docs in PT-BR), portable to Claude Code, Codex and Hermes Agent:
concept and asset triage, prompts that hit in two variations, paid generation through the
`pwdev-media` core (Ideogram, Flux, Leonardo, Runway, Magnific, OpenRouter, fal) only after an estimate
and an explicit yes, curation with recorded seeds, optional Figma composition, the same piece in every
format inside each safe zone, hook × visual × format test batches, and a mandatory accessibility gate.
Complements `pwdev-copy`: there the text, here the piece. Requires `pwdev-media` ≥ 0.4.0.

```
concept ─▶ estimate ─▶ yes ─▶ pwdev-media gerar ─▶ curation ─▶ [figma] ─▶ formats ─▶ review ─▶ handoff
```

**Subagents (Claude Code):** art-director, asset-generator, creative-reviewer, figma-builder — inline on Codex and Hermes
**Key features:** cost triage and confirmation, prompt-only mode without API keys, multi-format derivation, mandatory accessibility review

**Ships:** 11 commands · 4 subagents · 22 skills · MCP

See the [full plugin documentation](./plugins/pwdev-social-media/README.md) (PT-BR).

### pwdev-devops

**Platform, operations, and incident response** (docs in PT-BR) with a
safe-execution posture: reads are free, mutations require per-command
confirmation, destructive operations are blocked by `scripts/guard.sh` — a
second barrier independent of skill instructions.

```
init (env mapping) ─▶ diagnosticar / incidente / auditar / custo / documentar
```

**Subagents:** incident-commander, infra-auditor, db-analyst, platform-documenter
**Key features:** 24 skills (AWS, Kubernetes, Docker, Linux, Nginx, PostgreSQL, observability, incident, security, Proxmox, FinOps, …), read-only audits, FinOps reports

**Ships:** 7 commands · 4 subagents · 24 skills · MCP

See the [full plugin documentation](./plugins/pwdev-devops/README.md) (PT-BR).

### pwdev-youtrack

**YouTrack management** (docs in PT-BR) through JetBrains' official built-in
MCP server (YouTrack 2025.3+): issues CRUD, search with the query language,
comments, tags, knowledge-base articles, and work log — plus an authenticated
REST fallback for what the MCP does not cover (agile boards, sprints, time
reports, attachments, bulk commands).

```
init (token → Keychain) ─▶ natural conversation via MCP ─▶ sprint / report via REST
```

**Skills:** youtrack (official MCP), youtrack-rest (boards/sprints/reports)
**Key features:** guided setup with the token stored in the macOS Keychain, token never in files or transcripts, confirm-before-mutate

**Ships:** 4 commands · 2 skills · MCP

See the [full plugin documentation](./plugins/pwdev-youtrack/README.md).

### pwdev-glpi

**GLPI 10.x ITSM management** (docs in PT-BR) through a purpose-built MCP
server published on npm ([@soarescbm/mcp-glpi](https://github.com/soarescbm/mcp-glpi),
spawned via `npx`): tickets CRUD, followups, solution/close, plus read-only
users, groups, assets, projects and knowledge base. Queue triage is driven by
the server's own MCP prompts.

```
init (PAT → Keychain) ─▶ natural conversation via MCP ─▶ triagem / relatorio
```

**Skills:** glpi (intent→tool map, ITIL rules)
**Key features:** guided setup with the PAT in the macOS Keychain, triage via `triage_ticket` MCP prompt, confirm-before-mutate, pinned npm version

**Ships:** 4 commands · 1 skill · MCP

See the [full plugin documentation](./plugins/pwdev-glpi/README.md).

### pwdev-postgres

**PostgreSQL operations** (docs in PT-BR) through a purpose-built MCP server
published on npm ([@soarescbm/postgres-mcp](https://github.com/soarescbm/postgres-mcp),
spawned via `npx`): AST-validated read-only SELECT, schema inspection
(tables, indexes, constraints) and DML/DDL where every mutation is a
mandatory dry-run — preview first, execute only with `confirm: true`.

```
init (connection string → Keychain) ─▶ natural conversation via MCP ─▶ esquema / safe mutations
```

**Skills:** postgres (intent→tool map, two-phase mutation rules)
**Key features:** guided setup with the connection string in the macOS Keychain, dedicated `PG_MCP_DATABASE_URL` env var (no collision with project `DATABASE_URL`), mandatory dry-run on every mutation, pinned npm version

**Ships:** 3 commands · 1 skill · MCP

See the [full plugin documentation](./plugins/pwdev-postgres/README.md).

### pwdev-obsidian

Manages an [Obsidian](https://obsidian.md) vault through the **MCP server built
into the "Local REST API" community plugin** — no separate server to install.

Reads, writes and structurally edits notes by heading, block or frontmatter
rather than rewriting whole files, and searches the vault with both JsonLogic and
free text. Also reaches tags, the active file, and the command palette.

**Ships:** 3 commands · 1 skill · MCP

See the [full plugin documentation](./plugins/pwdev-obsidian/README.md).

### pwdev-brain

**Second brain as a persistent LLM Wiki** (docs in PT-BR) — Markdown wiki in
the [Karpathy pattern](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)
kept as an [Open Knowledge Format v0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md)
bundle. Sources are read once, discussed with you, and integrated into
concept documents with per-claim citations; queries answer from the wiki and
feed durable syntheses back into it. Ships an embedded **read-only MCP
server** (zero-dependency Node stdio, 6 tools: info, index, list, ranked
search, get, log) usable from Claude Code and any MCP client — writes stay
exclusive to the discussed ingest flow. No API keys.

```
raw/ (immutable) ─▶ ingest (discussed) ─▶ wiki/ OKF v0.2 ─▶ query (cited) ─▶ output/ artifacts
                                          ├─▶ lint (report → approved fixes)
                                          └─▶ MCP brain (read-only, 6 tools)
```

**Skills:** brain (intent routing: "add this to my brain" / "what does my wiki say about X", intent→MCP-tool map)
**Key features:** guided setup (global or per-project brain), immutable `raw/`, nothing written without discussion, footnote citations resolving to `sources[].id`, append-only `wiki/log.md`, BR-nnn lint rule catalog with approved-only fixes, `brain-ingestor` + `brain-linter` subagents, embedded read-only MCP with path-traversal guards and graceful filesystem fallback

**Ships:** 5 commands · 2 subagents · 1 skill · embedded MCP (6 tools)

See the [full plugin documentation](./plugins/pwdev-brain/README.md).

### pwdev-excalidraw

**Visual planning** with the official Excalidraw MCP server: architecture diagrams, flows,
dependency maps, decision records and roadmaps that stay editable in Excalidraw.

**Ships:** 1 skill · MCP server (official Excalidraw)

See the [full plugin documentation](./plugins/pwdev-excalidraw/README.md).

### pwdev-fumadocs

**Fumadocs documentation sites** built from the live official docs (official Fumadocs MCP
server, `.mdx` pages as fallback): setup on new or existing React apps, MDX content and
navigation, features through `@fumadocs/cli`, and diagnosis with a deterministic scanner —
every change verified by type-check and build.

```
fdscan (project facts) ─▶ official page ─▶ @fumadocs/cli or manual edit ─▶ scan + type-check + build
```

Portable: four `fumadocs-*` skills run on Claude Code, Codex, Hermes Agent and OpenCode
(`python3 plugins/pwdev-fumadocs/.opencode-plugin/install.py` for OpenCode).

**Ships:** 4 commands · 4 skills · MCP server (official Fumadocs) · no subagents

See the [full plugin documentation](./plugins/pwdev-fumadocs/README.md).

### pwdev-media

**Core of the pwdev media suite**: one CLI (`pwdev-media`) with a catalog of AI models and apps by
category (image, video, audio, transcription, LLM/vision, render engines), a monthly update routine
that never overwrites curation, generation through OpenRouter, fal and ElevenLabs only after an
estimate and an explicit yes, keys in the Keychain, budget, ledger, and creative formats with safe
zones. The video and creative plugins of the suite build on it.

```
catalog (curated + discovered) ─▶ recommend by goal ─▶ estimate ─▶ yes ─▶ provider ─▶ ledger
```

Portable: six `media-*` skills run on Claude Code, Codex and Hermes Agent.

**Ships:** 7 commands · 6 skills · no MCP server · no subagents

See the [full plugin documentation](./plugins/pwdev-media/README.md).

### pwdev-video-hyperframes

**Talking-video editing by conversation** (ads, Reels, TikTok, VSL, lessons) with HyperFrames: the
cut is measured on the waveform (no pause of 0.25 s or more, last good take, word endings kept),
then an engine-neutral `projeto.json` plans captions, zooms, labels, custom scenes and sound, which
`build.py` turns into the official HyperFrames composition. A short studio sample comes first; the
render is delivered only when the quality gate prints PASSOU.

```
recordings ─▶ transcribe ─▶ phrases/takes ─▶ cut by the waveform ─▶ projeto.json ─▶ studio ─▶ render + gate
```

Portable: eight `vhf-*` skills run on Claude Code, Codex and Hermes Agent; needs `pwdev-media`.

**Ships:** 9 commands · 8 skills · no MCP server · no subagents

See the [full plugin documentation](./plugins/pwdev-video-hyperframes/README.md).

### pwdev-video-remotion

**Talking-video editing with Remotion (React)**, sharing the flow and the `projeto.json` of
pwdev-video-hyperframes: the `pwdev-media` core resolves a render plan once, `build.py` turns it into
data for a pinned Remotion project, and custom scenes are typed React components. For teams in React,
data-driven batches and distributed rendering; the Remotion license is checked before the first
project.

```
projeto.json ─▶ plano-render ─▶ src/dados.json ─▶ Remotion (React) ─▶ render + gate
```

Portable: eight `vrm-*` skills run on Claude Code, Codex and Hermes Agent; needs `pwdev-media`.

**Ships:** 9 commands · 8 skills · no MCP server · no subagents

See the [full plugin documentation](./plugins/pwdev-video-remotion/README.md).

### pwdev-video-tutorial

**Explainer and tutorial videos of software systems**, built from the real system: the agent scans
the codebase (routes, menus, forms, permissions) and navigates the system with playwright-cli (the
person logs in), writes a sourced system map, plans a roadmap of videos by audience and priority,
writes storytelling scripts with verified locators, narrates with a free local pt-BR voice, records
the screen with chapters, highlights and blurred personal data, and assembles the final video with
readable captions and click zoom through pwdev-video-hyperframes, plus a text tutorial.

```
code + navigation ─▶ map ─▶ roadmap ─▶ script ─▶ narration ─▶ recording ─▶ assembly ─▶ gate
```

Portable: eight `vtut-*` skills run on Claude Code, Codex and Hermes Agent; needs `pwdev-media` and
`pwdev-video-hyperframes`.

**Ships:** 9 commands · 8 skills · no MCP server · no subagents

See the [full plugin documentation](./plugins/pwdev-video-tutorial/README.md).

### pwdev-motion-engine

**Local motion design productions** from 10 to 60 seconds: the agent writes the brief and the script,
lays out a frame-accurate storyboard, renders an animatic, a preview and the master with Remotion, and
checks each render with FFmpeg (codec, resolution, FPS, frame count, contact sheets). Every approval is
bound to the SHA-256 of the artifact; an edit invalidates the later stages.

```
brief ─▶ script ─▶ storyboard ─▶ animatic ─▶ build ─▶ preview ─▶ QA ─▶ master ─▶ export
```

Claude Code and Codex; needs Node 22.18+, FFmpeg, a local Chrome or Chromium and Remotion installed in
the production folder.

**Ships:** no commands · 13 skills · no MCP server · no subagents

See the [full plugin documentation](./plugins/pwdev-motion-engine/README.md).

### pwdev-creative-engine

**Creative direction and web engineering for websites**: the agent interviews and writes the PRD,
studies authorized references, sets the creative direction and design system, plans the visual
assets and generates the raster ones through the Codex CLI (`codex exec` + `$imagegen`, gpt-image-2)
only after the plan is approved, specifies motion within the profile budget, implements in the
existing stack and validates with quality gates that never report a missing result as passed.
External design skills (Hallmark, Taste, Impeccable, GSAP, Motion, HyperFrames) are used only after
review in the provider lock; `provedores atualizar` downloads new revisions into quarantine without
running them and regenerates an inventory of what each one ships and what changed.

```
briefing ─▶ research ─▶ direction ─▶ assets (Codex) ─▶ design system ─▶ motion ─▶ build ─▶ gates ─▶ review
```

Portable: eleven `pwdev-*` skills run on Claude Code, Codex and Hermes Agent; self-contained, with a
dependency-free Node CLI; image generation needs the Codex CLI.

**Ships:** 9 commands · 11 skills · no MCP server · no subagents

See the [full plugin documentation](./plugins/pwdev-creative-engine/README.md).

### pwdev-statusline

Rich terminal **status line** for Claude Code. Displays model, git branch, context usage, rate limits, and token counts in a colorful single-line bar — every segment toggleable.

```
PWDEV | Paulo Soares | session | …/skills-ia/project | Fable 5 | main | ctx:████░░░░░░ 42% | tok:1.5k | 5h:15%
```

**Commands:** `install`, `uninstall`, `customize`, `preview`

**Sections:** Brand, User, Session, Directory (truncated), Model, Git Branch, Context Bar (dynamic color), Tokens (formatted), Rate Limit (3-tier color)

**Ships:** 4 commands · no subagents, no skills, no MCP

See the [full plugin documentation](./plugins/pwdev-statusline/README.md).

### pwdev-mods

A Claude Code **mod** (requires Claude Code v2.1.287+): code that runs inside Claude Code and draws a management pane next to the transcript.

**Pane tabs:** Overview (context bar, session/day cost, rate limits) · Subagents (live list, **Stop**, **Spawn** form) · Tokens (per turn, model and agent loop, cache hit) · History (daily sparkline kept across sessions)

**Also:** one-line band above the prompt, daily budget toasts at 80% / 100%, text summary where no pane is drawn (VS Code, `-p`)

**Ships:** 1 mod (hooks module) · `/pwdev-mods [overview|agents|tokens|history]` · no subagents, no MCP

See the [full plugin documentation](./plugins/pwdev-mods/README.md).

---

## Installation

### Prerequisites

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) installed
- Node.js 18+ (for MCP servers via npx)

### Add the marketplace

```bash
claude plugin marketplace add https://github.com/pwdev-solucoes/pwdev-claude-marketplace.git
```

### Install plugins

```bash
# Disciplined spec-driven development on Claude Code, Codex and Hermes (visual cmux fleet panels)
claude plugin install pwdev-power@pwdev-claude-marketplace

# Portable spec-driven development for Claude Code and Codex (17 commands, native fleets)
claude plugin install pwdev-flow@pwdev-claude-marketplace

# Portable SDD workflow with OKF v0.2 artifacts and traceable execution
claude plugin install sdd-composy@pwdev-claude-marketplace

# Spec-driven development (8 subagents, 6 phases, memory graph)
claude plugin install pwdev-code@pwdev-claude-marketplace

# UI/UX engineering (6 subagents, Figma, WCAG, theming)
claude plugin install pwdev-uiux@pwdev-claude-marketplace

# Simplified feature development (7-question plans)
claude plugin install pwdev-feat@pwdev-claude-marketplace

# Hermes coordinating Orca workers over GitHub issues (install on Hermes; see plugin README)
claude plugin install pwdev-hermes-orca@pwdev-claude-marketplace

# Interview-driven PRD creation (12-step process) — also Codex, Hermes and OpenCode
claude plugin install pwdev-prd@pwdev-claude-marketplace
#   OpenCode: python3 plugins/pwdev-prd/.opencode-plugin/install.py     (--project . / --uninstall)

# GitHub Projects from templates, roadmap publishing, issue skill — also Codex, Hermes and OpenCode
claude plugin install pwdev-github@pwdev-claude-marketplace
#   OpenCode: python3 plugins/pwdev-github/.opencode-plugin/install.py  (--project . / --uninstall)

# Portable quality assurance (10 workflows, evidence, HTML/PDF reports)
claude plugin install pwdev-qa@pwdev-claude-marketplace

# Skill engineering: review, refactor and benchmark skills across runtimes
claude plugin install pwdev-skills@pwdev-claude-marketplace
#   also in OpenCode (no plugin format for skills; links the skill into ~/.config/opencode/skills):
#   python3 plugins/pwdev-skills/.opencode-plugin/install.py     (--project . / --copy / --uninstall)

# Trainable copywriting framework (20 skills, analysis loop)
claude plugin install pwdev-copy@pwdev-claude-marketplace

# AI creative generation for social media (API orchestration, spend guard)
claude plugin install pwdev-social-media@pwdev-claude-marketplace

# Platform, operations & incident response (safe-execution posture)
claude plugin install pwdev-devops@pwdev-claude-marketplace

# YouTrack management (official MCP + REST fallback)
claude plugin install pwdev-youtrack@pwdev-claude-marketplace

# GLPI ITSM management (own MCP server via npx)
claude plugin install pwdev-glpi@pwdev-claude-marketplace

# PostgreSQL operations (own MCP server via npx, mandatory dry-run)
claude plugin install pwdev-postgres@pwdev-claude-marketplace

# Obsidian vault — notes, structural editing and search (MCP via Local REST API)
claude plugin install pwdev-obsidian@pwdev-claude-marketplace

# Second brain — LLM Wiki in Open Knowledge Format (embedded read-only MCP)
claude plugin install pwdev-brain@pwdev-claude-marketplace

# Rich terminal status line
claude plugin install pwdev-statusline@pwdev-claude-marketplace

# Claude Code management pane (mod): subagents, tokens, cost, history
claude plugin install pwdev-mods@pwdev-claude-marketplace

# Visual planning with Excalidraw (official MCP server)
claude plugin install pwdev-excalidraw@pwdev-claude-marketplace

# Fumadocs documentation sites (official Fumadocs MCP) — also Codex, Hermes and OpenCode
claude plugin install pwdev-fumadocs@pwdev-claude-marketplace
#   OpenCode: python3 plugins/pwdev-fumadocs/.opencode-plugin/install.py  (--project . / --uninstall)

# Media suite core: model catalog, providers (OpenRouter, fal, ElevenLabs), keys and cost — also Codex and Hermes
claude plugin install pwdev-media@pwdev-claude-marketplace

# Talking-video editing with HyperFrames (needs pwdev-media) — also Codex and Hermes
claude plugin install pwdev-video-hyperframes@pwdev-claude-marketplace

# Talking-video editing with Remotion/React (needs pwdev-media; check the Remotion license) — also Codex and Hermes
claude plugin install pwdev-video-remotion@pwdev-claude-marketplace

# Tutorial and explainer videos of software systems (playwright-cli; needs pwdev-media and pwdev-video-hyperframes)
claude plugin install pwdev-video-tutorial@pwdev-claude-marketplace

# Local motion design videos with Remotion, storyboard approvals and FFmpeg QA — also Codex
claude plugin install pwdev-motion-engine@pwdev-claude-marketplace

# Creative direction and web engineering, images through the Codex CLI — also Codex and Hermes
claude plugin install pwdev-creative-engine@pwdev-claude-marketplace
```

Install only the plugins you need. Each one works independently.

---

## Configuration

All plugins share a unified configuration stored in `.planning/config.json`. This is set up during `/init` of any plugin.

### Language Selection

Every command supports **Portuguese (PT-BR)** and **English (EN)**. The language is configured once and applied across all plugins.

- During `/init`: you are prompted to choose your language
- During other commands: the saved preference is used silently
- Mid-conversation switch: if you change language, the agent detects it and offers to update your preference

```json
{
  "lang": "pt-BR"
}
```

Technical terms (API, CRUD, REST, endpoint) always stay in English regardless of language choice. File names and structured data keys also remain in English.

### Model Profiles

Only **subagents** resolve models — inline personas run on the session model.
Each plugin ships its own profile table in `references/model-profiles.md`
(single source of truth per plugin). The shared `model_profile`
(`performance` / `balanced` / `economy`) applies across plugins; overrides
are per-subagent, with namespaced keys where needed:

- pwdev-code: `"executor"`, `"advisor"`, `"verifier"`, `"simplifier"`, ...
  (the executor also routes per task via the plan's `Complexity:` header)
- pwdev-feat: `"feat-executor"`, `"feat-advisor"`
- pwdev-uiux: `"uiux-ui-builder"`, `"uiux-ux-critic"`, ...
- pwdev-prd: one subagent (`roadmap`, `model: inherit`) — nothing to configure

```json
{
  "lang": "pt-BR",
  "model_profile": "balanced",
  "model_overrides": {
    "executor": "opus",
    "uiux-ui-builder": "opus"
  }
}
```

---

## Audit Trail

All plugins share an optional SQLite audit database at `.planning/pwdev-audit.db`. It is **disabled by default** and configured during `/init`. The database file is never versioned (automatically added to `.gitignore`).

**How data gets here (v2 — deterministic, via hooks):** each plugin ships
`hooks/hooks.json` + POSIX scripts that record automatically — session
start/stop, subagent runs with real `session_id` and `duration_ms`,
`.planning/` artifact writes, command milestones, and configuration changes
(`config_changes`). No agent runs inline INSERTs anymore. A secret-guard
PreToolUse hook (every plugin) blocks reads of `.env`/`*.pem`/`*.key`/`id_rsa*`.

Rows are distinguished by the `plugin` column — filter with
`WHERE plugin='pwdev-code'` (or `pwdev-feat`, `pwdev-prd`, `pwdev-uiux`).

### Querying the Audit Trail

Every plugin includes an `/audit` command to query the database interactively:

| Sub-command | What it does |
|-------------|-------------|
| `summary` (default) | Dashboard with key metrics and recent activity |
| `events` | Full event log (last 50 entries) |
| `decisions` | All architectural/product decisions with rationale |
| `artifacts` | Files tracked by the framework |
| `stats` | Command frequency, durations, phase distribution, success rate |
| `export` | Generate a full audit report as PDF + Markdown |
| `query <SQL>` | Run a custom read-only SQL query |

```bash
/pwdev-code:audit              # summary dashboard
/pwdev-code:audit stats        # detailed statistics
/pwdev-code:audit export       # generate PDF report at .planning/audit-report.pdf
/pwdev-code:audit query "SELECT * FROM events WHERE action='failed'"
```

The `export` sub-command generates a comprehensive PDF report with executive summary, event log, decisions, artifacts, statistics, and configuration history. Supports pandoc, weasyprint, and wkhtmltopdf with automatic detection and graceful fallback to Markdown.

Add `.planning/pwdev-audit.db` to `.gitignore` (recommended).

---

## Updating

### Update the marketplace

Pull the latest changes from the marketplace repository:

```bash
claude plugin marketplace update
```

This runs `git pull` on the local copy at `~/.claude/plugins/marketplaces/pwdev-claude-marketplace/`.

### Update installed plugins

Reinstall each plugin you use to pick up the latest version:

```bash
claude plugin install pwdev-flow@pwdev-claude-marketplace
claude plugin install pwdev-code@pwdev-claude-marketplace
claude plugin install pwdev-uiux@pwdev-claude-marketplace
claude plugin install pwdev-feat@pwdev-claude-marketplace
claude plugin install pwdev-prd@pwdev-claude-marketplace
claude plugin install pwdev-github@pwdev-claude-marketplace
claude plugin install pwdev-qa@pwdev-claude-marketplace
claude plugin install pwdev-skills@pwdev-claude-marketplace
claude plugin install pwdev-copy@pwdev-claude-marketplace
claude plugin install pwdev-social-media@pwdev-claude-marketplace
claude plugin install pwdev-devops@pwdev-claude-marketplace
claude plugin install pwdev-youtrack@pwdev-claude-marketplace
claude plugin install pwdev-glpi@pwdev-claude-marketplace
claude plugin install pwdev-postgres@pwdev-claude-marketplace
claude plugin install pwdev-fumadocs@pwdev-claude-marketplace
claude plugin install pwdev-media@pwdev-claude-marketplace
claude plugin install pwdev-video-hyperframes@pwdev-claude-marketplace
claude plugin install pwdev-video-remotion@pwdev-claude-marketplace
claude plugin install pwdev-video-tutorial@pwdev-claude-marketplace
claude plugin install pwdev-motion-engine@pwdev-claude-marketplace
claude plugin install pwdev-creative-engine@pwdev-claude-marketplace
claude plugin install pwdev-mods@pwdev-claude-marketplace
claude plugin install pwdev-statusline@pwdev-claude-marketplace
```

This copies the updated plugin files to the local cache. **Your project data (`.planning/`) is never touched** — only the plugin commands and agents are updated.

### Migrate your workspace (if needed)

After updating, run `/init` in your project to check for migration steps:

```
/pwdev-feat:init
/pwdev-code:init
/pwdev-uiux:init
/pwdev-prd:init
```

The `init` command detects existing workspaces and:
- Preserves all your data (plans, PRDs, specs, reports)
- Offers guided migration if the folder structure changed
- Asks to confirm or update language, model profile, and audit settings
- Never overwrites without your confirmation

### What gets updated vs. what stays

| Component | Location | On update |
|-----------|----------|-----------|
| Commands & agents | `~/.claude/plugins/cache/` | **Replaced** with new version |
| Plugin config | `~/.claude/plugins/installed_plugins.json` | **Updated** (version, commit SHA) |
| Project data | `.planning/` (your project) | **Untouched** — never modified by updates |
| config.json | `.planning/config.json` | **Preserved** — init uses merge, not overwrite |
| Audit database | `.planning/pwdev-audit.db` | **Preserved** — append-only, never reset |

### Version compatibility

Each plugin stores its version in `.claude-plugin/plugin.json`. After updating, you can check:

```bash
# Check installed version
cat ~/.claude/plugins/cache/pwdev-claude-marketplace/pwdev-feat/*/plugin.json | grep version
```

Breaking changes (major version bumps) are documented in each plugin's README under "What's New".

---

## License

Apache-2.0

*Maintained by [Paulo Soares](https://github.com/soarescbm)*
