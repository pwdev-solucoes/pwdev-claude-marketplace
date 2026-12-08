---
description: Consolida artefatos, evidências e parecer
argument-hint: "[pedido]"
allowed-tools: Bash, Read, Write, Edit
---

# /pwdev-creative-engine:report

Route this request exclusively to the portable `pwdev-release-audit` skill. Read
`${CLAUDE_PLUGIN_ROOT}/skills/pwdev-release-audit/SKILL.md` and follow it exactly, passing through
`$ARGUMENTS` as the arguments. Paths `<plugin-root>/...` in the skill are relative to
`${CLAUDE_PLUGIN_ROOT}`. Do not add workflow steps here.
