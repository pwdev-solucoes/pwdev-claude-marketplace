// Router: which stages a mode runs, which skill executes each one, which external provider it may
// call, and which profile policies apply. Pure data + functions, so it is fully testable.
import { CliError, EXIT } from './lib/core.mjs';
import { providerAvailability, verifyProviders } from './providers.mjs';

// Section 2.2 of the guide. Lower index wins.
export const PRECEDENCE = Object.freeze([
  'security', // segurança, privacidade, permissões do agente, restrições legais
  'requirements', // requisitos e critérios de aceite aprovados
  'design-system', // design system e decisões arquiteturais aprovados
  'profile', // política do perfil e contrato do workflow
  'external-skill', // skill externa selecionada para a etapa
  'aesthetic', // preferências estéticas opcionais
]);

export function resolveConflict(sources) {
  if (!Array.isArray(sources) || sources.length === 0) throw new CliError('conflito sem fontes', EXIT.USAGE);
  const ranked = sources.map((source) => {
    const rank = PRECEDENCE.indexOf(source.level);
    if (rank < 0) throw new CliError(`nível de precedência desconhecido: ${source.level}`, EXIT.USAGE);
    return { ...source, rank };
  });
  ranked.sort((a, b) => a.rank - b.rank);
  if (ranked.length > 1 && ranked[0].rank === ranked[1].rank) {
    return { winner: null, tie: ranked.filter((s) => s.rank === ranked[0].rank), escalate: true };
  }
  return { winner: ranked[0], overruled: ranked.slice(1), escalate: false };
}

// provider: a key of config.providers (structure | conception | critique) or a registry id.
const S = (id, title, skill, extra = {}) => ({
  id, title, skill, provider: null, writesCode: false, consumesQuota: false, approval: false, gates: [], runState: null, ...extra,
});

export const WORKFLOWS = Object.freeze({
  create: [
    S('discovery', 'Discovery', 'pwdev-website-prd', { runState: 'discovery', approval: true }),
    S('research', 'Pesquisa', 'pwdev-reference-study', { runState: 'researched' }),
    S('direction', 'Direção', 'pwdev-creative-direction', { provider: 'critique', runState: 'directed', approval: true }),
    S('visual-architecture', 'Arquitetura visual', 'pwdev-website-prd', { provider: 'structure', runState: 'directed' }),
    S('conception', 'Concepção', 'pwdev-creative-direction', { provider: 'conception', runState: 'directed' }),
    S('assets', 'Ativos visuais', 'pwdev-visual-assets', { provider: 'codex', runState: 'directed', approval: true, consumesQuota: true }),
    S('design-system', 'Design system', 'pwdev-design-system', { runState: 'directed' }),
    S('motion', 'Motion', 'pwdev-motion-design', { runState: 'directed' }),
    S('planning', 'Planejamento', 'pwdev-creative-director', { runState: 'planned', approval: true }),
    S('implementation', 'Implementação', 'pwdev-vue-engineering', { runState: 'implemented', writesCode: true, gates: ['Q01', 'Q02'] }),
    S('critique', 'Crítica', 'pwdev-creative-director', { provider: 'critique', runState: 'validating' }),
    S('structural-review', 'Revisão estrutural', 'pwdev-creative-director', { provider: 'structure', runState: 'validating' }),
    S('refinement-validation', 'Refinamento e validação', 'pwdev-visual-quality-gate', { provider: 'critique', runState: 'validating', writesCode: true, gates: ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09', 'Q10', 'Q11', 'Q12', 'Q13', 'Q14'] }),
    S('delivery', 'Entrega', 'pwdev-release-audit', { runState: 'ready_for_review', approval: true }),
  ],
  redesign: [
    S('discovery', 'Inventário e baseline', 'pwdev-website-prd', { runState: 'discovery', approval: true }),
    S('structural-review', 'Auditoria estrutural inicial', 'pwdev-creative-director', { provider: 'structure', runState: 'researched' }),
    S('critique', 'Crítica inicial', 'pwdev-creative-director', { provider: 'critique', runState: 'researched' }),
    S('direction', 'Direção e escopo', 'pwdev-creative-direction', { provider: 'critique', runState: 'directed', approval: true }),
    S('assets', 'Ativos no escopo', 'pwdev-visual-assets', { provider: 'codex', runState: 'directed', approval: true, consumesQuota: true }),
    S('design-system', 'Design system', 'pwdev-design-system', { runState: 'directed' }),
    S('motion', 'Motion no escopo', 'pwdev-motion-design', { runState: 'directed' }),
    S('planning', 'Plano incremental', 'pwdev-creative-director', { runState: 'planned', approval: true }),
    S('implementation', 'Implementação incremental', 'pwdev-vue-engineering', { runState: 'implemented', writesCode: true, gates: ['Q01', 'Q02'] }),
    S('refinement-validation', 'Comparação antes/depois e validação', 'pwdev-visual-quality-gate', { provider: 'critique', runState: 'validating', writesCode: true, gates: ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09', 'Q10', 'Q11', 'Q12', 'Q13', 'Q14'] }),
    S('delivery', 'Entrega', 'pwdev-release-audit', { runState: 'ready_for_review', approval: true }),
  ],
  audit: [
    S('discovery', 'Inventário somente leitura', 'pwdev-website-prd', { runState: 'discovery' }),
    S('structural-review', 'Auditoria estrutural', 'pwdev-creative-director', { provider: 'structure', runState: 'researched' }),
    S('critique', 'Crítica', 'pwdev-creative-director', { provider: 'critique', runState: 'researched' }),
    S('validation', 'Gates em modo leitura', 'pwdev-visual-quality-gate', { runState: 'validating', gates: ['Q03', 'Q04', 'Q06', 'Q07', 'Q10', 'Q11', 'Q13', 'Q14'] }),
    S('delivery', 'Relatório', 'pwdev-release-audit', { runState: 'ready_for_review' }),
  ],
  study: [
    S('research', 'Estudo de referências', 'pwdev-reference-study', { runState: 'researched' }),
    S('delivery', 'Relatório de princípios', 'pwdev-release-audit', { runState: 'ready_for_review' }),
  ],
  polish: [
    S('discovery', 'Escopo do refinamento', 'pwdev-creative-director', { runState: 'discovery', approval: true }),
    S('critique', 'Crítica visual', 'pwdev-creative-director', { provider: 'critique', runState: 'researched' }),
    S('refinement-validation', 'Correções pequenas e regressão', 'pwdev-visual-quality-gate', { provider: 'critique', runState: 'validating', writesCode: true, gates: ['Q01', 'Q02', 'Q03', 'Q04', 'Q09', 'Q13'] }),
    S('delivery', 'Entrega', 'pwdev-release-audit', { runState: 'ready_for_review', approval: true }),
  ],
});

export const READ_ONLY_MODES = Object.freeze(['audit', 'study']);

function profilePolicies(stageId, profile) {
  const notes = [];
  if (['visual-architecture', 'structural-review'].includes(stageId) && profile.providers.structure === 'consistency-first') {
    notes.push('Telas equivalentes mantêm a mesma estrutura; variedade estrutural do provedor não se aplica.');
  }
  if (stageId === 'conception' && profile.providers.conception === 'density-first') {
    notes.push('Densidade informacional e localização rápida de serviços prevalecem sobre seções de grande altura.');
  }
  if (stageId === 'motion') {
    const m = profile.motion;
    notes.push(`Orçamento de movimento: microinterações ${m.microinteractions}, rolagem ${m.scroll}, vídeo automático ${m.autoplayVideo}, parallax ${m.parallax}.`);
  }
  if (stageId === 'assets') {
    const a = profile.assets;
    notes.push(`Pessoas geradas: ${a.generatedPeople}; imagem fotorrealista gerada: ${a.generatedPhotoreal}.`);
  }
  return notes;
}

function resolveProvider(stage, config, report) {
  if (!stage.provider) return { provider: null, availability: 'not-needed' };
  const configured = config.providers?.[stage.provider];
  const id = configured ?? stage.provider;
  if (id === 'none') return { provider: null, availability: 'disabled', reason: 'desativado em .pwdev/creative.yaml' };
  const entry = providerAvailability(id, report);
  return { provider: id, availability: entry.availability, reason: entry.reason };
}

export function plan(config, { report = verifyProviders() } = {}) {
  const stages = WORKFLOWS[config.mode];
  if (!stages) throw new CliError(`modo desconhecido: ${config.mode}`, EXIT.USAGE);
  const readOnly = READ_ONLY_MODES.includes(config.mode);
  const result = stages.map((stage, index) => {
    const provider = resolveProvider(stage, config, report);
    return {
      order: index + 1,
      id: stage.id,
      title: stage.title,
      skill: stage.skill,
      provider: provider.provider,
      providerAvailability: provider.availability,
      providerReason: provider.reason ?? null,
      writesCode: readOnly ? false : stage.writesCode,
      consumesQuota: readOnly ? false : stage.consumesQuota,
      approval: stage.approval,
      gates: stage.gates,
      runState: stage.runState,
      policies: profilePolicies(stage.id, config.profileData),
    };
  });
  return {
    mode: config.mode,
    profile: config.profile,
    readOnly,
    stages: result,
    blocked: result.filter((s) => s.providerAvailability === 'blocked').map((s) => ({ stage: s.id, provider: s.provider, reason: s.providerReason })),
    precedence: PRECEDENCE,
  };
}
