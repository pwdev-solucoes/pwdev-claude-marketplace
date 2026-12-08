---
description: Executa os quality gates sem redesenhar
argument-hint: "[pedido]"
allowed-tools: Bash, Read, Write, Edit
---

# /pwdev-creative-engine:validate

Route this request exclusively to the portable `pwdev-visual-quality-gate` skill. Read
`${CLAUDE_PLUGIN_ROOT}/skills/pwdev-visual-quality-gate/SKILL.md` and follow it exactly, passing through
`$ARGUMENTS` as the arguments. Paths `<plugin-root>/...` in the skill are relative to
`${CLAUDE_PLUGIN_ROOT}`. Do not add workflow steps here.
