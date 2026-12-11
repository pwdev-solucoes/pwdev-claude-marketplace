import {existsSync} from 'node:fs';
import {hash, read, requireThat, write} from './project.ts';

export const stages = ['BRIEFED', 'STORYBOARDED', 'ANIMATIC', 'COMPOSED', 'PREVIEWED', 'QA_PASSED', 'MASTERED', 'DELIVERED'] as const;
type Stage = typeof stages[number];
type Entry = {stage: Stage; at: string; files: Record<string, string>; artifact: string};
type Approval = {target: string; hash: string; revision: string; at: string};
const path = '.motion/state.json';
export const gates = {storyboard: 'STORYBOARDED', animatic: 'ANIMATIC', preview: 'PREVIEWED', master: 'MASTERED'} as const;
export class State {
  history: Entry[] = [];
  approvals: Approval[] = [];
  constructor() {
    if (existsSync(path)) {
      const old = read(path);
      requireThat(old.schemaVersion === 1 && Array.isArray(old.history) && Array.isArray(old.approvals), 'Estado inválido.');
      this.history = old.history;
      this.approvals = old.approvals;
    }
  }
  get valid() {
    const valid: Entry[] = [];
    for (const entry of this.history) {
      if (entry.stage !== stages[valid.length]) break;
      try {
        if (!Object.entries(entry.files).every(([file, sha]) => hash(file) === sha)) break;
      } catch { break; }
      valid.push(entry);
    }
    return valid;
  }
  get stage() { return this.valid.at(-1)?.stage ?? 'DRAFT'; }
  next(stage: Stage) {
    const index = stages.indexOf(stage);
    requireThat(this.valid.length >= index, 'Conclua a etapa ' + stages[index - 1] + ' primeiro.', 5);
    return index;
  }
  record(stage: Stage, artifact: string, inputs: string[]) {
    const index = this.next(stage);
    const files = Object.fromEntries([...new Set([...inputs, artifact])].map(p => [p, hash(p)]));
    const entry = {stage, artifact, files, at: new Date().toISOString()};
    this.history = [...this.valid.slice(0, index), entry];
    this.save();
    return {stage, artifact, hash: files[artifact]};
  }
  gate(target: keyof typeof gates) {
    const entry = this.valid.find(e => e.stage === gates[target]);
    requireThat(entry, 'Artefato indisponível para ' + target + '.', 5);
    return {target, hash: entry.files[entry.artifact], revision: entry.at};
  }
  approve(target: keyof typeof gates, sha: string) {
    if (target === 'preview') this.next('MASTERED');
    const gate = this.gate(target);
    requireThat(gate.hash === sha, 'Hash difere da revisão atual.', 5);
    this.approvals.push({...gate, at: new Date().toISOString()});
    this.save();
    return gate;
  }
  requireApproval(target: keyof typeof gates) {
    const gate = this.gate(target);
    requireThat(this.approvals.some(a => a.target === target && a.hash === gate.hash && a.revision === gate.revision),
      'Aprovação pendente: ' + target, 5);
  }
  save() { write(path, {schemaVersion: 1, history: this.history, approvals: this.approvals}); }
}
