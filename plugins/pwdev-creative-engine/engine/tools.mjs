// Browser tooling for the gates: Playwright, axe-core and Lighthouse.
// Resolution order: the site project's own node_modules, then the plugin tools folder
// (~/.pwdev/creative/tools, or PWDEV_CREATIVE_TOOLS). Installing into the tools folder is an explicit,
// approved action; the site's own dependencies are never touched.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CliError, EXIT } from './lib/core.mjs';

// Versions installed into the tools folder. Updated with the plugin, reviewed like any dependency.
export const TOOL_VERSIONS = Object.freeze({ 'playwright-core': '1.65.2', 'axe-core': '4.14.1', lighthouse: '13.7.0' });

export function toolsDir() {
  return process.env.PWDEV_CREATIVE_TOOLS || join(homedir(), '.pwdev', 'creative', 'tools');
}

function tryResolve(base, name) {
  const anchor = join(base, 'package.json');
  try {
    const require = createRequire(anchor);
    const pkgPath = require.resolve(`${name}/package.json`);
    const version = JSON.parse(readFileSync(pkgPath, 'utf8')).version;
    return { name, version, dir: dirname(pkgPath), require };
  } catch {
    return null;
  }
}

// playwright (full) and playwright-core share the API; either one is enough.
const ALTERNATIVES = { playwright: ['playwright', 'playwright-core'], 'axe-core': ['axe-core'], lighthouse: ['lighthouse'] };

export function resolveTool(tool, projectDir) {
  for (const [source, base] of [['projeto', projectDir], ['plugin', toolsDir()]]) {
    if (!base) continue;
    for (const name of ALTERNATIVES[tool]) {
      const found = tryResolve(base, name);
      if (found) return { ...found, tool, source };
    }
  }
  return null;
}

export async function importTool(resolved) {
  const entry = resolved.require.resolve(resolved.name);
  return import(pathToFileURL(entry).href);
}

export function toolStatus(projectDir) {
  return Object.keys(ALTERNATIVES).map((tool) => {
    const found = resolveTool(tool, projectDir);
    return found ? { tool, package: found.name, version: found.version, source: found.source } : { tool, package: null, version: null, source: null };
  });
}

export function installTools({ confirmed = false, npmBin = process.env.PWDEV_CREATIVE_NPM ?? 'npm' } = {}) {
  const dir = toolsDir();
  const packages = Object.entries(TOOL_VERSIONS).map(([name, version]) => `${name}@${version}`);
  if (!confirmed) {
    throw new CliError(
      `instalação pede aprovação: ${packages.join(', ')} em ${dir} (fora do projeto). Mostre isto à pessoa e repita com --confirmar depois do "sim".`,
      EXIT.APPROVAL_REQUIRED,
    );
  }
  mkdirSync(dir, { recursive: true });
  if (!existsSync(join(dir, 'package.json'))) writeFileSync(join(dir, 'package.json'), '{ "name": "pwdev-creative-tools", "private": true }\n');
  const result = spawnSync(npmBin, ['install', '--no-audit', '--no-fund', '--save-exact', '--prefix', dir, ...packages], { encoding: 'utf8', timeout: 600000 });
  if (result.error || result.status !== 0) {
    throw new CliError(`npm install falhou: ${(result.stderr || result.error?.message || '').slice(-800)}`, EXIT.MISSING_TOOL);
  }
  return { dir, packages };
}

// Browser launch order: explicit executable, the Playwright-managed Chromium, then installed Chrome.
export async function launchChromium(playwrightModule, extraArgs = []) {
  const chromium = playwrightModule.chromium ?? playwrightModule.default?.chromium;
  if (!chromium) throw new CliError('o pacote do Playwright não expõe chromium', EXIT.MISSING_TOOL);
  const attempts = [];
  if (process.env.PWDEV_CREATIVE_CHROME) attempts.push({ executablePath: process.env.PWDEV_CREATIVE_CHROME });
  attempts.push({}, { channel: 'chrome' }, { channel: 'chromium' });
  const errors = [];
  for (const options of attempts) {
    try {
      return await chromium.launch({ headless: true, args: extraArgs, ...options });
    } catch (error) {
      errors.push(`${JSON.stringify(options)}: ${String(error.message).split('\n')[0]}`);
    }
  }
  throw new CliError(
    `nenhum navegador Chromium disponível. Instale o Google Chrome, rode "npx playwright install chromium" no projeto ou defina PWDEV_CREATIVE_CHROME.\n${errors.join('\n')}`,
    EXIT.MISSING_TOOL,
  );
}
