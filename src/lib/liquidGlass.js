/**
 * 3-Tier Liquid Glass refraction engine (per build-liquid-glass skill).
 *
 * Tier 0: Solid near-opaque panel (default + reduced transparency + high contrast + forced colors)
 * Tier 1: CSS backdrop-filter: blur() saturate() inside @supports
 * Tier 2: Chromium-only SVG feDisplacementMap refraction generated from a canvas SDF map.
 *
 * IMPORTANT: Never put url(#filter) in the base CSS backdrop-filter declaration,
 * because Safari drops the entire property if it contains an SVG reference.
 * Detection uses navigator.userAgentData?.brands (Chromium-only API).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const isChromium =
  typeof navigator !== 'undefined' &&
  Boolean(navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium'));

let defs = null;
let filterCount = 0;
const applied = new WeakMap();
const pending = new WeakMap();

function getWantsSolidMedia() {
  if (typeof window === 'undefined' || !window.matchMedia) return null;
  return window.matchMedia(
    '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)'
  );
}

function makeDisplacementMap(w, h, r, bezel) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);

  const sdf = (x, y) => {
    const qx = Math.abs(x - w / 2) - (w / 2 - r);
    const qy = Math.abs(y - h / 2) - (h / 2 - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inset = -sdf(x, y);
      let dx = 0;
      let dy = 0;
      if (inset > 0 && inset < bezel) {
        const nx = sdf(x + 1, y) - sdf(x - 1, y);
        const ny = sdf(x, y + 1) - sdf(x, y - 1);
        const len = Math.hypot(nx, ny) || 1;
        const t = 1 - inset / bezel;
        const strength = t * t;
        dx = (-nx / len) * strength;
        dy = (-ny / len) * strength;
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 + dx * 127;
      img.data[i + 1] = 128 + dy * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

function filterFor(el) {
  if (!defs) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.style.pointerEvents = 'none';
    defs = document.createElementNS(SVG_NS, 'defs');
    svg.append(defs);
    document.body.append(svg);
  }
  if (!el.dataset.lgFilter) {
    el.dataset.lgFilter = `lg-refract-${++filterCount}`;
  }
  let filter = document.getElementById(el.dataset.lgFilter);
  if (!filter) {
    filter = document.createElementNS(SVG_NS, 'filter');
    filter.id = el.dataset.lgFilter;
    filter.setAttribute('x', '0');
    filter.setAttribute('y', '0');
    filter.setAttribute('width', '100%');
    filter.setAttribute('height', '100%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const image = document.createElementNS(SVG_NS, 'feImage');
    image.setAttribute('x', '0');
    image.setAttribute('y', '0');
    image.setAttribute('preserveAspectRatio', 'none');
    image.setAttribute('result', 'map');

    const displace = document.createElementNS(SVG_NS, 'feDisplacementMap');
    displace.setAttribute('in', 'SourceGraphic');
    displace.setAttribute('in2', 'map');
    displace.setAttribute('xChannelSelector', 'R');
    displace.setAttribute('yChannelSelector', 'G');

    filter.append(image, displace);
    defs.append(filter);
  }
  return filter;
}

async function refract(el) {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) return;

  // Cap map resolution for huge elements to keep generation crisp & fast
  const downscale = w > 720 ? 0.5 : 1;
  const mw = Math.max(16, Math.round(w * downscale));
  const mh = Math.max(16, Math.round(h * downscale));
  const radius = Math.min(
    parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
    w / 2,
    h / 2
  );
  const bezel = Number(el.dataset.bezel ?? 16);
  const scale = Number(el.dataset.scale ?? 48);
  const blurPx = el.dataset.blur !== undefined ? Number(el.dataset.blur) : 4;
  const saturatePct = Number(el.dataset.saturate ?? (blurPx === 0 ? 145 : 165));
  const key = `${mw}x${mh}x${Math.round(radius * downscale)}x${bezel}x${scale}x${blurPx}x${saturatePct}`;
  if (applied.get(el) === key) return;

  const run = {};
  pending.set(el, run);
  const filter = filterFor(el);
  const url = makeDisplacementMap(mw, mh, radius * downscale, Math.max(4, bezel * downscale));
  if (!url) return;

  const probe = new Image();
  probe.src = url;
  try {
    await probe.decode();
  } catch {
    return;
  }
  if (pending.get(el) !== run) return;
  applied.set(el, key);

  const [image, displace] = filter.children;
  image.setAttribute('width', String(w));
  image.setAttribute('height', String(h));
  image.setAttribute('href', url);
  displace.setAttribute('scale', String(scale));
  el.style.backdropFilter =
    blurPx > 0
      ? `url(#${filter.id}) blur(${blurPx}px) saturate(${saturatePct}%)`
      : `url(#${filter.id}) saturate(${saturatePct}%)`;
  el.classList.add('is-refracting');
}

function unrefract(el) {
  pending.delete(el);
  applied.delete(el);
  el.style.backdropFilter = '';
  el.classList.remove('is-refracting');
}

export function attachLiquidGlass() {
  const wantsSolid = getWantsSolidMedia();

  const applyAll = () => {
    const elements = document.querySelectorAll('[data-refract]');
    elements.forEach((el) => {
      if (isChromium && wantsSolid && !wantsSolid.matches) {
        refract(el);
      } else {
        unrefract(el);
      }
    });
  };

  let timer;
  const resizeObserver = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(applyAll, 160);
  });

  const observed = new Set();
  const syncObserved = () => {
    document.querySelectorAll('[data-refract]').forEach((el) => {
      if (!observed.has(el)) {
        observed.add(el);
        resizeObserver.observe(el);
      }
    });
    applyAll();
  };

  syncObserved();
  if (wantsSolid?.addEventListener) {
    wantsSolid.addEventListener('change', applyAll);
  }

  return {
    refresh: syncObserved,
    destroy: () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      if (wantsSolid?.removeEventListener) {
        wantsSolid.removeEventListener('change', applyAll);
      }
    },
  };
}

export function supportsBackdropRefraction() {
  return isChromium;
}
