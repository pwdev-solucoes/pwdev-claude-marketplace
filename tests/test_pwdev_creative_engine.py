"""pwdev-creative-engine: packaging for Claude Code, Codex and Hermes Agent, plus the Node test suite.

Run from the repository root:

    python3 -m unittest tests.test_pwdev_creative_engine

The engine tests run with `node --test` inside the plugin (Node 22+). They use a fake Codex CLI, so
no login, network or image quota is spent.
"""
from __future__ import annotations

import importlib.util
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / "plugins" / "pwdev-creative-engine"
ADAPTER = PLUGIN / ".hermes-plugin" / "__init__.py"
SKILLS = {
    "pwdev-creative-director", "pwdev-design-governance", "pwdev-website-prd", "pwdev-reference-study",
    "pwdev-creative-direction", "pwdev-design-system", "pwdev-visual-assets", "pwdev-motion-design",
    "pwdev-vue-engineering", "pwdev-visual-quality-gate", "pwdev-release-audit",
}
FORBIDDEN_IN_SKILLS = ("CLAUDE" + ".md", "AGENTS" + ".md", "${CLAUDE_PLUGIN_ROOT}", "$ARGUMENTS")
OTHER_PLUGINS = re.compile(r"\b(pwdev-media|pwdev-uiux|pwdev-qa|pwdev-prd|pwdev-copy|pwdev-feat|pwdev-social-media|pwdev-video-[a-z]+)\b")


def load_adapter(path: Path):
    spec = importlib.util.spec_from_file_location(f"pwdev_creative_hermes_{abs(hash(str(path)))}", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


class RecordingContext:
    def __init__(self):
        self.skills = []
        self.hooks = []

    def register_skill(self, name, path):
        if not isinstance(path, Path):
            raise TypeError("register_skill requires a pathlib.Path; a str disables the plugin in Hermes")
        self.skills.append((name, path))

    def register_hook(self, name, callback):
        self.hooks.append((name, callback))


class ManifestTest(unittest.TestCase):
    def test_three_manifests_agree(self):
        claude = json.loads((PLUGIN / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
        codex = json.loads((PLUGIN / ".codex-plugin" / "plugin.json").read_text(encoding="utf-8"))
        hermes = dict(re.findall(r"^(\w+):\s*(.+)$", (PLUGIN / ".hermes-plugin" / "plugin.yaml").read_text(encoding="utf-8"), re.M))
        self.assertEqual({claude["name"], codex["name"], hermes["name"]}, {"pwdev-creative-engine"})
        self.assertEqual({claude["version"], codex["version"], hermes["version"]}, {claude["version"]})
        self.assertEqual(codex["skills"], "./skills/")
        for manifest in (claude, codex):
            self.assertNotIn("mcpServers", manifest)
            self.assertNotIn("hooks", manifest)

    def test_marketplace_catalogs_list_the_plugin_once(self):
        claude = json.loads((ROOT / ".claude-plugin" / "marketplace.json").read_text(encoding="utf-8"))
        codex = json.loads((ROOT / ".agents" / "plugins" / "marketplace.json").read_text(encoding="utf-8"))
        claude_entries = [p for p in claude["plugins"] if p["name"] == "pwdev-creative-engine"]
        codex_entries = [p for p in codex["plugins"] if p["name"] == "pwdev-creative-engine"]
        self.assertEqual(len(claude_entries), 1)
        self.assertEqual(len(codex_entries), 1)
        self.assertEqual(claude_entries[0]["source"], "./plugins/pwdev-creative-engine")
        self.assertTrue(claude_entries[0]["strict"])
        self.assertEqual(codex_entries[0]["source"], {"source": "local", "path": "./plugins/pwdev-creative-engine"})

    def test_skill_links_for_codex_discovery(self):
        for name in SKILLS:
            link = ROOT / ".agents" / "skills" / name
            self.assertTrue(link.is_symlink(), name)
            self.assertEqual(link.resolve(), (PLUGIN / "skills" / name).resolve())


class SkillTest(unittest.TestCase):
    def test_exactly_the_eleven_skills_ship(self):
        shipped = {p.parent.name for p in (PLUGIN / "skills").glob("*/SKILL.md")}
        self.assertEqual(shipped, SKILLS)

    def test_skill_bodies_are_portable_and_self_contained(self):
        for name in SKILLS:
            body = (PLUGIN / "skills" / name / "SKILL.md").read_text(encoding="utf-8")
            for forbidden in FORBIDDEN_IN_SKILLS:
                self.assertNotIn(forbidden, body, f"{name} contains {forbidden}")
            # The plugin never calls another marketplace plugin at run time.
            self.assertIsNone(OTHER_PLUGINS.search(body), f"{name} depends on another plugin")


class HermesAdapterTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def layout(self, flat: bool) -> Path:
        plugin = self.root / ("flat" if flat else "clone") / "pwdev-creative-engine"
        target = plugin if flat else plugin / ".hermes-plugin"
        target.mkdir(parents=True)
        shutil.copy(ADAPTER, target / "__init__.py")
        shutil.copytree(PLUGIN / "skills", plugin / "skills")
        return target / "__init__.py"

    def test_registers_every_skill_as_a_path_and_a_first_turn_bootstrap(self):
        for flat in (False, True):
            with self.subTest(flat=flat):
                ctx = RecordingContext()
                load_adapter(self.layout(flat)).register(ctx)
                self.assertEqual({name for name, _ in ctx.skills}, SKILLS)
                self.assertTrue(all(isinstance(path, Path) and path.is_file() for _, path in ctx.skills))
                self.assertEqual([name for name, _ in ctx.hooks], ["pre_llm_call"])
                hook = ctx.hooks[0][1]
                self.assertIn("pwdev-creative-director", hook(is_first_turn=True)["context"])
                self.assertIsNone(hook(is_first_turn=False))


@unittest.skipUnless(shutil.which("node"), "node não instalado")
class NodeSuiteTest(unittest.TestCase):
    def test_engine_suite_passes(self):
        version = subprocess.run(["node", "--version"], capture_output=True, text=True, check=True).stdout
        if int(version.lstrip("v").split(".")[0]) < 22:
            self.skipTest("o motor exige Node 22+")
        result = subprocess.run(["node", "--test"], cwd=PLUGIN, capture_output=True, text=True, timeout=300)
        self.assertEqual(result.returncode, 0, result.stdout[-4000:] + result.stderr[-2000:])


if __name__ == "__main__":
    unittest.main()
