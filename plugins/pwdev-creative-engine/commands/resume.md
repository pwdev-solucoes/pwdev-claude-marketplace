---
description: Retoma uma execução depois de validar estado e repositório
argument-hint: "[pedido]"
allowed-tools: Bash, Read, Write, Edit
---

# /pwdev-creative-engine:resume

Route this request exclusively to the portable `pwdev-creative-director` skill. Retomada: siga a seção "Bloqueio e retomada" com o run id informado. Read
`${CLAUDE_PLUGIN_ROOT}/skills/pwdev-creative-director/SKILL.md` and follow it exactly, passing through
`$ARGUMENTS` as the arguments. Paths `<plugin-root>/...` in the skill are relative to
`${CLAUDE_PLUGIN_ROOT}`. Do not add workflow steps here.
