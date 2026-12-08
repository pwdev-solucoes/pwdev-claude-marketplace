"""Hermes adapter for pwdev-creative-engine: registers the pwdev-* skills and a first-turn bootstrap."""
from pathlib import Path

ENTRY_SKILL = "pwdev-creative-director"


def _plugin_dir() -> Path:
    here = Path(__file__).resolve().parent
    for candidate in (here.parent, here):
        if (candidate / "skills" / ENTRY_SKILL / "SKILL.md").is_file():
            return candidate
    raise RuntimeError("pwdev-creative-engine: cannot find the skills directory")


def _skills(root: Path) -> list:
    found = []
    for folder in sorted((root / "skills").iterdir()):
        skill = folder / "SKILL.md"
        if folder.name.startswith("pwdev-") and not folder.is_symlink() and skill.is_file() and not skill.is_symlink():
            found.append((folder.name, skill))
    return found


def _bootstrap(root: Path) -> str:
    return (
        "<EXTREMELY_IMPORTANT>\n"
        "pwdev-creative-engine is available: creative direction and web engineering for websites, "
        "with images generated through the Codex CLI and evidence-backed quality gates. Start with "
        "skill_view(\"pwdev-creative-engine:pwdev-creative-director\") for create, redesign, audit, "
        "study, polish, resume or doctor; it routes each stage to the right pwdev-* skill. Load one "
        "skill at a time, only when the request needs it. Never generate images before the asset plan "
        "is approved in this session, never claim a gate passed without evidence, and never deploy, "
        "merge or publish. The CLI is `node "
        f"{root / 'engine' / 'cli.mjs'}`. Tools: terminal, read_file, write_file. If a namespaced "
        f"skill_view is not found, read {root / 'skills'}/<name>/SKILL.md directly; plugin-relative "
        f"paths in skills resolve against {root}.\n"
        "</EXTREMELY_IMPORTANT>"
    )


def register(ctx):
    root = _plugin_dir()
    skills = _skills(root)
    if not skills:
        raise RuntimeError("pwdev-creative-engine: cannot find the skills directory")
    for name, path in skills:
        ctx.register_skill(name, path)
    bootstrap = _bootstrap(root)

    def pre_llm_call(is_first_turn=None, **kwargs):
        return {"context": bootstrap} if is_first_turn else None

    ctx.register_hook("pre_llm_call", pre_llm_call)
