# PWDEV Motion Engine

*Leia em [Português Brasileiro](./README.pt-BR.md).*

Plugin for producing local videos from 10 to 60 seconds long. The CLI tracks the production from
the brief to the MP4 and records every approval against a file hash. The skills help with the script,
storyboard, art direction, sound and review. The engine in this version is Remotion.

## 1. Install the plugin

Use a checkout of the marketplace that already contains `plugins/pwdev-motion-engine`. In Bash or Zsh,
point the variable below at the root of that checkout.

```sh
export PWDEV_MARKETPLACE="/path/to/pwdev-claude-marketplace"
```

### Claude Code

```sh
claude plugin marketplace add "$PWDEV_MARKETPLACE"
claude plugin install pwdev-motion-engine@pwdev-claude-marketplace
```

If the marketplace is already registered, run `claude plugin marketplace update pwdev-claude-marketplace`
before installing. Open a session in the production folder and call
`/pwdev-motion-engine:pwdev-motion-director`.

### Codex

```sh
codex plugin marketplace add "$PWDEV_MARKETPLACE"
codex plugin add pwdev-motion-engine@pwdev-claude-marketplace
```

In a new session in the production folder, ask: "Use the `pwdev-motion-director` skill to plan a
10-second video and show me the storyboard for approval."

## 2. Set up the local project

Install Node.js 22.18 or newer, npm, FFmpeg, FFprobe and a compatible local Chrome or Chromium
executable. The commands below create a project separate from the checkout and pin the Remotion and
React versions. Keep the `package-lock.json` and use `npm ci` to reproduce the install on another
machine. [Browser options in Remotion](https://www.remotion.dev/docs/cli/render#--browser-executable)

```sh
export PWDEV_MOTION_PLUGIN="$PWDEV_MARKETPLACE/plugins/pwdev-motion-engine"
pwdev-motion() {
  node "$PWDEV_MOTION_PLUGIN/packages/cli/motion.ts" "$@"
}

mkdir -p "$HOME/Videos/pwdev-motion-demo"
cd "$HOME/Videos/pwdev-motion-demo"
npm init -y
npm install --save-exact @remotion/cli@4.0.535 remotion@4.0.535 react@19.3.1 react-dom@19.3.1

# On macOS, when Chrome is in /Applications.
export PWDEV_MOTION_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

pwdev-motion init --profile typography
pwdev-motion doctor
```

On another system, replace the browser path with the installed executable. `doctor` shows whether it
found the binaries, the browser and the local Remotion. The `pwdev-motion` function exists only in the
terminal where it was declared. In another session, declare it again or call the TypeScript file
directly with Node.

## 3. Create and validate a 10-second storyboard

The example uses two typographic scenes. Run the block in a freshly initialized project folder.

```sh
node --input-type=module <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';

const config = JSON.parse(readFileSync('motion.json', 'utf8'));
Object.assign(config, {durationSeconds: 10, fps: 30, width: 640, height: 360});
writeFileSync('motion.json', JSON.stringify(config, null, 2) + '\n');
writeFileSync('BRIEF.md', '# Brief\nPresent the idea of a simple routine in a landscape video.\n');
writeFileSync('SCRIPT.md', '# Script\n0–4 s: One step at a time.\n4–10 s: Start today.\n');
writeFileSync('STORYBOARD.json', JSON.stringify({
  schemaVersion: 1,
  fps: 30,
  durationFrames: 300,
  scenes: [
    {id: 'opening', startFrame: 0, durationFrames: 120, intent: 'Present the idea', text: 'One step at a time.', assets: []},
    {id: 'closing', startFrame: 120, durationFrames: 180, intent: 'Call to action', text: 'Start today.', assets: []}
  ]
}, null, 2) + '\n');
JS

pwdev-motion plan --brief BRIEF.md
pwdev-motion storyboard
```

The JSON printed by `storyboard` contains the file `hash`. Open `STORYBOARD.json`, review the text and
the frame split, then replace the placeholder below with the returned hash.

```sh
pwdev-motion approve storyboard --artifact-hash 'PASTE_THE_STORYBOARD_HASH'
```

## 4. Render and review the animatic

Before the first render, review the Remotion license. If you are allowed to use the engine in your
context, set `remotionLicenseAccepted` to `true` in `motion.json`. The configuration is part of the
plan, so run `plan` and `storyboard` again and approve the returned hash after any change at this
stage. [Remotion terms](https://www.remotion.dev/docs/terms)

```sh
pwdev-motion animatic
```

Watch `.motion/animatic.mp4`. If the pace and the text are approved, record the hash returned by
`animatic`.

```sh
pwdev-motion approve animatic --artifact-hash 'PASTE_THE_ANIMATIC_HASH'
```

## 5. Build the preview and run QA

The example keeps the soundtrack silent and includes text captions. In a project with images and
audio, use the models in [templates](./templates) and the contracts in [schemas](./schemas). The asset
manifest requires a relative path, SHA-256, author, origin, license and permitted use.

```sh
cp "$PWDEV_MOTION_PLUGIN/templates/ASSET-MANIFEST.json" ASSET-MANIFEST.json
cat > AUDIO-MAP.json <<'JSON'
{
  "schemaVersion": 1,
  "tracks": [],
  "captions": [
    {"startFrame": 0, "endFrame": 120, "text": "One step at a time."},
    {"startFrame": 120, "endFrame": 300, "text": "Start today."}
  ]
}
JSON

pwdev-motion build --engine remotion
pwdev-motion preview
pwdev-motion audit
```

Review `.motion/preview.mp4`, `.motion/QA-REPORT.json` and the contact sheets
`.motion/QA-REPORT-contact-*.png`. The automated QA checks decoding, codecs, resolution, FPS and frame
count. Also review legibility, aesthetics, continuity, captions and rights with the
[per-scene rubric](./standards/review.md).

To adjust the composition, edit `motion-entry.tsx` and repeat `build`, `preview` and `audit`. The
render resolves relative imports from the composition's original location. List the local modules it
imports, including indirect ones, in `COMPOSITION-FILES.json`, for example
`["scenes/Title.tsx", "scenes/tokens.ts"]`, and run `build` again. The CLI then checks the hashes of
those files and includes the modules in the delivery.

After QA and the human review, record the hash returned by `pwdev-motion preview`. To recover it, read
the `PREVIEWED` entry of `pwdev-motion resume`.

```sh
pwdev-motion approve preview --artifact-hash 'PASTE_THE_PREVIEW_HASH'
```

A new version of the preview needs a new approval before the master.

## 6. Render the master and export

```sh
pwdev-motion render --target master
```

Review `.motion/master.mp4` and `.motion/QA-MASTER.json`. After approving the video, use the hash
returned by `render`.

```sh
pwdev-motion approve master --artifact-hash 'PASTE_THE_MASTER_HASH'
pwdev-motion export --target master
```

`dist/` holds the H.264/AAC MP4, the SRT and VTT captions, the editable sources, the asset manifest,
the QA reports and `checksums.json`. Captions are separate files. Move an existing delivery away before
exporting again.

## Resuming and troubleshooting

| Situation | Action |
|---|---|
| Not sure which stage you are at | Run `pwdev-motion resume` to see the valid stages and the recorded approvals. |
| The script, configuration or media changed | Run `resume` and redo the flow from the first invalidated stage. |
| A dependency is missing | Run `doctor` in the production folder and check the executable set in `PWDEV_MOTION_BROWSER`. |
| You want to check a call before running it | Add `--dry-run` to the command. It describes the call. |
| You need a vertical piece | Start another production with a height larger than the width and review the composition for the channel. The implemented target is `master`. |

## Security and approvals

- Every approval is bound to the SHA-256 of the artifact it approves. Editing the storyboard, the
  composition or the media invalidates the later stages and their approvals.
- Rendering refuses to start until `remotionLicenseAccepted` is `true` in `motion.json`.
- Assets must stay inside the production folder; the CLI rejects absolute paths and paths that leave
  the project.
- Everything runs locally with the executables you installed. Nothing is uploaded.

To check the plugin in the checkout, run `npm test` and `claude plugin validate --strict .` in
`plugins/pwdev-motion-engine`. The media tests use FFmpeg and FFprobe from the PATH. HyperFrames and
the comparative benchmark are planned for later phases.
