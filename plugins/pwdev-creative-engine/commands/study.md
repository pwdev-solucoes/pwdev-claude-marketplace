---
description: Estuda referências autorizadas e extrai princípios
argument-hint: "[pedido]"
allowed-tools: Bash, Read, Write, Edit
---

# /pwdev-creative-engine:study

Route this request exclusively to the portable `pwdev-creative-director` skill. Modo study (somente leitura). Read
`${CLAUDE_PLUGIN_ROOT}/skills/pwdev-creative-director/SKILL.md` and follow it exactly, passing through
`$ARGUMENTS` as the arguments. Paths `<plugin-root>/...` in the skill are relative to
`${CLAUDE_PLUGIN_ROOT}`. Do not add workflow steps here.
