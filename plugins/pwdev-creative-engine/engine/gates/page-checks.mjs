// In-page probes (serialized into the browser by Playwright) and the pure rules that judge them.
// Probes must be self-contained functions: no closures over module scope.

export const probes = {
  layout() {
    const describe = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList.length ? `.${[...el.classList].slice(0, 2).join('.')}` : ''}`;
    const width = window.innerWidth;
    const overflow = document.documentElement.scrollWidth - width;
    const offenders = [];
    if (overflow > 1) {
      for (const el of document.body.querySelectorAll('*')) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.right > width + 1) {
          offenders.push(describe(el));
          if (offenders.length >= 5) break;
        }
      }
    }
    return { width, overflow: Math.max(0, overflow), offenders };
  },

  seo() {
    const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')?.trim() ?? '';
    return {
      title: document.title.trim(),
      description: meta('description'),
      lang: document.documentElement.getAttribute('lang') ?? '',
      h1: document.querySelectorAll('h1').length,
      noindex: /noindex/i.test(meta('robots')),
    };
  },

  content() {
    const text = document.body?.innerText ?? '';
    const patterns = [/\[PENDENTE[^\]]*\]/gi, /lorem ipsum/gi, /\bTODO:/g, /\bFIXME\b/g];
    const matches = [];
    for (const pattern of patterns) for (const m of text.matchAll(pattern)) if (matches.length < 10) matches.push(m[0].slice(0, 80));
    const images = [...document.images].map((img) => ({ src: img.currentSrc || img.getAttribute('src') || '', hasAlt: img.hasAttribute('alt') }));
    return { matches, imagesWithoutAlt: images.filter((i) => !i.hasAlt).map((i) => i.src).slice(0, 10) };
  },

  motion() {
    const describe = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList?.length ? `.${[...el.classList].slice(0, 2).join('.')}` : ''}`;
    const ignored = new Set(['offset', 'computedOffset', 'easing', 'composite']);
    const animations = document.getAnimations().map((animation) => {
      const effect = animation.effect;
      const props = new Set();
      for (const frame of effect?.getKeyframes?.() ?? []) for (const key of Object.keys(frame)) if (!ignored.has(key)) props.add(key);
      if (animation.transitionProperty) props.add(animation.transitionProperty);
      const target = effect?.target ?? null;
      const timing = effect?.getComputedTiming?.() ?? {};
      return {
        target: target ? describe(target) : null,
        essential: Boolean(target?.closest?.('[data-motion-essential]')),
        props: [...props],
        playState: animation.playState,
        duration: typeof timing.duration === 'number' ? timing.duration : 0,
        iterations: timing.iterations === Infinity ? 'infinite' : timing.iterations ?? 1,
      };
    });
    const videos = [...document.querySelectorAll('video')].map((video) => ({
      target: describe(video),
      autoplay: video.autoplay,
      muted: video.muted,
      poster: Boolean(video.getAttribute('poster')),
      loop: video.loop,
      controls: video.controls,
      paused: video.paused,
      duration: Number.isFinite(video.duration) ? video.duration : null,
    }));
    const pauseControl = Boolean(document.querySelector('[data-motion-pause], button[aria-label*="paus" i], button[aria-label*="stop" i], button[aria-label*="parar" i]'));
    return { animations, videos, pauseControl };
  },
};

const ALLOWED_MOTION = new Set(['transform', 'opacity', 'translate', 'scale', 'rotate']);
const kebab = (prop) => prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function judgeLayout(result) {
  if (result.overflow <= 1) return [];
  return [`rolagem horizontal de ${result.overflow}px em ${result.width}px${result.offenders.length ? ` (${result.offenders.join(', ')})` : ''}`];
}

export function judgeSeo(result) {
  const problems = [];
  if (!result.title) problems.push('sem <title>');
  if (!result.description) problems.push('sem meta description');
  if (!result.lang) problems.push('sem atributo lang no <html>');
  if (result.h1 !== 1) problems.push(`${result.h1} elementos h1 (esperado 1)`);
  return problems;
}

export function judgeContent(result) {
  const problems = [];
  if (result.matches.length) problems.push(`texto provisório na página: ${[...new Set(result.matches)].join(' | ')}`);
  return problems;
}

export function judgeImages(result) {
  return result.imagesWithoutAlt.length ? [`imagens sem atributo alt: ${result.imagesWithoutAlt.join(', ')}`] : [];
}

// normal: probe with motion allowed; reduced: probe with prefers-reduced-motion: reduce.
export function judgeMotion({ normal, reduced }, { autoplayMaxSeconds, autoplayVideo }) {
  const problems = [];
  for (const animation of normal.animations) {
    const bad = animation.props.filter((prop) => !ALLOWED_MOTION.has(kebab(prop)));
    if (bad.length) problems.push(`${animation.target ?? 'animação'} anima ${bad.map(kebab).join(', ')} (só transform e opacity)`);
  }
  for (const animation of reduced.animations) {
    if (animation.essential || animation.playState !== 'running' || animation.duration <= 10) continue;
    problems.push(`${animation.target ?? 'animação'} continua com movimento reduzido`);
  }
  for (const video of normal.videos.filter((v) => v.autoplay)) {
    if (autoplayVideo === 'none') problems.push(`${video.target}: o perfil não permite vídeo automático`);
    if (!video.muted) problems.push(`${video.target}: vídeo automático sem muted`);
    if (!video.poster) problems.push(`${video.target}: vídeo automático sem poster`);
    const long = video.loop || (video.duration ?? 0) > autoplayMaxSeconds;
    if (long && !video.controls && !normal.pauseControl) problems.push(`${video.target}: movimento acima de ${autoplayMaxSeconds} s sem controle de pausa (WCAG 2.2.2)`);
  }
  for (const video of reduced.videos.filter((v) => v.autoplay && !v.paused)) {
    problems.push(`${video.target}: vídeo continua tocando com movimento reduzido`);
  }
  return [...new Set(problems)];
}
