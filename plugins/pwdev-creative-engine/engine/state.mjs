// Run state machine (section 5.3 of the guide), persisted in .pwdev/creative/runs/<run-id>/state.json.
// History is append-only; every transition is also appended to events.jsonl next to the state.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CliError, EXIT, appendJsonLine, assertValid, newId, now, projectPaths, readJson, writeJson } from './lib/core.mjs';
import { READ_ONLY_MODES } from './router.mjs';

export const CHAIN = Object.freeze([
  'initialized', 'discovery', 'researched', 'directed', 'planned', 'implemented', 'validating', 'ready_for_review', 'approved',
]);
export const SIDE = Object.freeze(['blocked', 'failed', 'cancelled']);
export const TERMINAL = Object.freeze(['approved', 'failed', 'cancelled']);

const RECORD_FIELDS = ['stage', 'skill', 'provider', 'providerVersion', 'input', 'output', 'decision', 'tool', 'exitCode', 'note'];

function runDir(paths, runId) {
  if (!/^run-[0-9]{14}-[0-9a-f]{4}$/.test(runId)) throw new CliError(`run id inválido: ${runId}`, EXIT.USAGE);
  return join(paths.runs, runId);
}

export function createRun(projectDir, config, environment = {}) {
  const paths = projectPaths(projectDir);
  const at = now();
  const run = {
    schemaVersion: 1,
    runId: newId('run'),
    mode: config.mode,
    profile: config.profile,
    status: 'initialized',
    stage: null,
    resumeTo: null,
    correctionCycles: 0,
    createdAt: at,
    updatedAt: at,
    environment,
    history: [{ at, from: null, to: 'initialized', note: 'execução criada' }],
  };
  assertValid('run-state', run, 'estado da execução');
  writeJson(join(runDir(paths, run.runId), 'state.json'), run);
  appendJsonLine(join(runDir(paths, run.runId), 'events.jsonl'), run.history[0]);
  return run;
}

export function loadRun(projectDir, runId) {
  const path = join(runDir(projectPaths(projectDir), runId), 'state.json');
  if (!existsSync(path)) throw new CliError(`execução não encontrada: ${runId}`, EXIT.USAGE);
  return assertValid('run-state', readJson(path), `state.json de ${runId}`);
}

export function listRuns(projectDir) {
  const { runs } = projectPaths(projectDir);
  if (!existsSync(runs)) return [];
  return readdirSync(runs).filter((name) => /^run-/.test(name)).sort();
}

export function checkTransition(run, to, { maxCorrectionCycles = 4, approvedBy = null } = {}) {
  const from = run.status;
  if (TERMINAL.includes(from)) throw new CliError(`a execução está em ${from} e não muda mais`, EXIT.USAGE);
  if (SIDE.includes(to)) return { cycle: false };
  if (from === 'blocked') {
    if (to !== run.resumeTo) throw new CliError(`execução bloqueada só retoma para ${run.resumeTo}`, EXIT.USAGE);
    return { cycle: false, resume: true };
  }
  if (!CHAIN.includes(to)) throw new CliError(`estado desconhecido: ${to}`, EXIT.USAGE);
  if (to === 'implemented' && READ_ONLY_MODES.includes(run.mode)) {
    throw new CliError(`o modo ${run.mode} é somente leitura e não passa por implemented`, EXIT.USAGE);
  }
  if (from === 'validating' && to === 'implemented') {
    if (run.correctionCycles >= maxCorrectionCycles) {
      throw new CliError(`limite de ${maxCorrectionCycles} ciclos de correção atingido; escale o bloqueio para a pessoa`, EXIT.CHECK_FAILED);
    }
    return { cycle: true };
  }
  if (to === 'approved') {
    if (from !== 'ready_for_review') throw new CliError('approved só vem de ready_for_review', EXIT.USAGE);
    if (!approvedBy) throw new CliError('aprovação de release exige o nome de quem aprovou (--por)', EXIT.APPROVAL_REQUIRED);
    return { cycle: false };
  }
  if (CHAIN.indexOf(to) <= CHAIN.indexOf(from)) throw new CliError(`transição para trás não permitida: ${from} → ${to}`, EXIT.USAGE);
  return { cycle: false };
}

export function transition(projectDir, runId, to, record = {}, options = {}) {
  const paths = projectPaths(projectDir);
  const run = loadRun(projectDir, runId);
  const { cycle } = checkTransition(run, to, options);
  const entry = { at: now(), from: run.status, to };
  for (const field of RECORD_FIELDS) if (record[field] !== undefined) entry[field] = record[field];
  if (to === 'approved') entry.decision = `aprovado por ${options.approvedBy}`;
  const next = {
    ...run,
    status: to,
    stage: record.stage ?? run.stage,
    resumeTo: to === 'blocked' ? (run.status === 'blocked' ? run.resumeTo : run.status) : null,
    correctionCycles: run.correctionCycles + (cycle ? 1 : 0),
    updatedAt: entry.at,
    history: [...run.history, entry],
  };
  assertValid('run-state', next, 'estado da execução');
  writeJson(join(runDir(paths, runId), 'state.json'), next);
  appendJsonLine(join(runDir(paths, runId), 'events.jsonl'), entry);
  return next;
}
