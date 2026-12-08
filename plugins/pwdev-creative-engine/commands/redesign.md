---
description: Redesenha um site existente de forma incremental
argument-hint: "[pedido]"
allowed-tools: Bash, Read, Write, Edit
---

# /pwdev-creative-engine:redesign

Route this request exclusively to the portable `pwdev-creative-director` skill. Modo redesign. Read
`${CLAUDE_PLUGIN_ROOT}/skills/pwdev-creative-director/SKILL.md` and follow it exactly, passing through
`$ARGUMENTS` as the arguments. Paths `<plugin-root>/...` in the skill are relative to
`${CLAUDE_PLUGIN_ROOT}`. Do not add workflow steps here.
