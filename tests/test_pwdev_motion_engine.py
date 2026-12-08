"""pwdev-motion-engine: packaging for Claude Code and Codex, plus the Node test suite.

Run from the repository root:

    python3 -m unittest tests.test_pwdev_motion_engine

The engine tests run with `node --test` inside the plugin (Node 22.18+, which strips TypeScript types).
The media tests need FFmpeg and FFprobe on the PATH.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / "plugins" / "pwdev-motion-engine"
SKILLS = {
    "pwdev-motion-anti-slop", "pwdev-motion-art-direction", "pwdev-motion-assets", "pwdev-motion-delivery",
    "pwdev-motion-design-system", "pwdev-motion-director", "pwdev-motion-discovery", "pwdev-motion-engineering",
    "pwdev-motion-governance", "pwdev-motion-qa", "pwdev-motion-sound", "pwdev-motion-storyboard",
    "pwdev-motion-storytelling",
}
FORBIDDEN_IN_SKILLS = ("CLAUDE" + ".md", "AGENTS" + ".md", "${CLAUDE_PLUGIN_ROOT}", "$ARGUMENTS")


def node_version():
    out = subprocess.run(["node", "--version"], capture_output=True, text=True, check=True).stdout
    return tuple(int(part) for part in out.strip().lstrip("v").split(".")[:2])


class ManifestTest(unittest.TestCase):
    def test_manifests_agree(self):
        claude = json.loads((PLUGIN / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
        codex = json.loads((PLUGIN / ".codex-plugin" / "plugin.json").read_text(encoding="utf-8"))
        package = json.loads((PLUGIN / "package.json").read_text(encoding="utf-8"))
        self.assertEqual({claude["name"], codex["name"], package["name"]}, {"pwdev-motion-engine"})
        self.assertEqual({claude["version"], codex["version"], package["version"]}, {claude["version"]})
        self.assertEqual(codex["skills"], "./skills/")
        self.assertFalse((PLUGIN / "plugin.json").exists(), "manifests live in .claude-plugin/ and .codex-plugin/")
        for manifest in (claude, codex):
            self.assertNotIn("mcpServers", manifest)
            self.assertNotIn("hooks", manifest)

    def test_marketplace_catalogs_list_the_plugin_once(self):
        claude = json.loads((ROOT / ".claude-plugin" / "marketplace.json").read_text(encoding="utf-8"))
        codex = json.loads((ROOT / ".agents" / "plugins" / "marketplace.json").read_text(encoding="utf-8"))
        claude_entries = [p for p in claude["plugins"] if p["name"] == "pwdev-motion-engine"]
        codex_entries = [p for p in codex["plugins"] if p["name"] == "pwdev-motion-engine"]
        self.assertEqual(len(claude_entries), 1)
        self.assertEqual(len(codex_entries), 1)
        entry = claude_entries[0]
        self.assertEqual(entry["source"], "./plugins/pwdev-motion-engine")
        self.assertTrue(entry["strict"])
        for field in ("displayName", "category", "tags", "description"):
            self.assertTrue(entry.get(field), field)
        self.assertEqual(codex_entries[0]["source"], {"source": "local", "path": "./plugins/pwdev-motion-engine"})

    def test_skill_links_for_codex_discovery(self):
        for name in SKILLS:
            link = ROOT / ".agents" / "skills" / name
            self.assertTrue(link.is_symlink(), name)
            self.assertEqual(link.resolve(), (PLUGIN / "skills" / name).resolve())

    def test_readmes_in_both_languages(self):
        for name in ("README.md", "README.pt-BR.md", "CHANGELOG.md", "LICENSE"):
            self.assertTrue((PLUGIN / name).is_file(), name)


class SkillTest(unittest.TestCase):
    def test_exactly_the_thirteen_skills_ship(self):
        shipped = {p.parent.name for p in (PLUGIN / "skills").glob("*/SKILL.md")}
        self.assertEqual(shipped, SKILLS)

    def test_skill_frontmatter_and_portable_bodies(self):
        for name in SKILLS:
            body = (PLUGIN / "skills" / name / "SKILL.md").read_text(encoding="utf-8")
            match = re.match(r"^---\n(.*?)\n---\n", body, re.S)
            self.assertIsNotNone(match, name)
            self.assertRegex(match[1], rf"(?m)^name: {re.escape(name)}$")
            self.assertRegex(match[1], r"(?m)^description: \S")
            for forbidden in FORBIDDEN_IN_SKILLS:
                self.assertNotIn(forbidden, body, f"{name} contains {forbidden}")


@unittest.skipUnless(shutil.which("node"), "node não instalado")
class NodeSuiteTest(unittest.TestCase):
    def test_engine_suite_passes(self):
        if node_version() < (22, 18):
            self.skipTest("o motor exige Node 22.18+")
        if not (shutil.which("ffmpeg") and shutil.which("ffprobe")):
            self.skipTest("os testes de mídia exigem FFmpeg e FFprobe")
        tests = sorted(str(path.relative_to(PLUGIN)) for path in (PLUGIN / "tests").glob("*.test.mjs"))
        result = subprocess.run(["node", "--test", *tests], cwd=PLUGIN, capture_output=True, text=True, timeout=300)
        self.assertEqual(result.returncode, 0, result.stdout[-4000:] + result.stderr[-2000:])


if __name__ == "__main__":
    unittest.main()
