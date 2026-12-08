// Fills the profile and mode of a freshly copied templates/creative.yaml.
import { readFileSync, writeFileSync } from 'node:fs';
import { CliError, EXIT } from './core.mjs';

export function replaceProfile(path, profile, mode) {
  const text = readFileSync(path, 'utf8');
  if (!/^profile: .*$/m.test(text) || !/^mode: .*$/m.test(text)) throw new CliError('modelo de configuração sem profile/mode', EXIT.USAGE);
  writeFileSync(path, text.replace(/^profile: .*$/m, `profile: ${profile}`).replace(/^mode: .*$/m, `mode: ${mode}`));
}
