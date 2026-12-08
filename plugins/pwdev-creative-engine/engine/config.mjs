// Project configuration: load .pwdev/creative.yaml, validate it, merge defaults and the profile.
import { existsSync } from 'node:fs';
import { CliError, EXIT, assertValid, pluginPath, projectPaths, readYaml } from './lib/core.mjs';

export const PROFILES = ['institutional', 'govtech', 'healthtech', 'saas', 'landing-page'];

export const DEFAULTS = Object.freeze({
  stack: 'auto',
  locale: 'pt-BR',
  providers: { structure: 'hallmark', conception: 'taste', critique: 'impeccable' },
  quality: {
    maxCorrectionCycles: 4,
    minimumScore: 85,
    viewports: [320, 390, 768, 1024, 1440],
    accessibility: 'WCAG-2.2-AA',
    lighthousePerformance: 90,
    pages: ['/'],
    commands: {},
    commandTimeoutSeconds: 600,
    allowedHosts: [],
  },
  permissions: { network: 'allowlist', deployment: false, externalUploads: false, dependencyChanges: 'approval-required' },
  assets: {
    imageEngine: 'codex-image',
    codexVersion: 'latest',
    draftVariations: 2,
    approval: 'per-stage',
    formats: ['avif', 'webp'],
    widths: [480, 960, 1440, 1920],
  },
  motion: { runtime: 'auto', video: 'hyperframes', autoplayMaxSeconds: 5 },
});

export function loadProfile(id) {
  if (!PROFILES.includes(id)) throw new CliError(`perfil desconhecido: ${id}. Use um de: ${PROFILES.join(', ')}`, EXIT.USAGE);
  const profile = readYaml(pluginPath('profiles', `${id}.yaml`));
  assertValid('profile', profile, `profiles/${id}.yaml`);
  if (profile.id !== id) throw new CliError(`profiles/${id}.yaml declara id ${profile.id}`, EXIT.USAGE);
  return profile;
}

function merge(defaults, value) {
  if (value === undefined || value === null) return structuredClone(defaults);
  if (typeof defaults !== 'object' || Array.isArray(defaults) || defaults === null) return value;
  const result = structuredClone(defaults);
  for (const [key, child] of Object.entries(value)) result[key] = merge(defaults[key], child);
  return result;
}

export function resolveConfig(raw) {
  assertValid('config', raw, '.pwdev/creative.yaml');
  const config = merge(DEFAULTS, raw);
  return { ...config, profileData: loadProfile(config.profile) };
}

export function loadConfig(projectDir) {
  const { config: path } = projectPaths(projectDir);
  if (!existsSync(path)) throw new CliError(`configuração ausente: ${path}. Rode o comando de criação ou escreva o arquivo a partir de templates/creative.yaml.`, EXIT.USAGE);
  return resolveConfig(readYaml(path));
}
