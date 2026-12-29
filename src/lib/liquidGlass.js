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

/**
 * High-precision smooth C-infinity optical SDF displacement map.
 * - Full DPR resolution, pixel-center sampling, 0.5px analytical normals
 * - Smooth cosine/smoothstep bezel curve for thick, unbroken poured-glass bending
 * - Subtle optional RGB chromatic dispersion strictly at the curved rim
 */
function makeDisplacementMap(w, h, r, bezel) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);
  const hw = w / 2;
  const hh = h / 2;
  const rx = hw - r;
  const ry = hh - r;
  const eps = 0.5;

  const sdf = (x, y) => {
    const qx = Math.abs(x - hw) - rx;
    const qy = Math.abs(y - hh) - ry;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };

  for (let y = 0; y < h; y++) {
    const py = y + 0.5;
    for (let x = 0; x < w; x++) {
      const px = x + 0.5;
      const inset = -sdf(px, py);
      let dx = 0;
      let dy = 0;
      if (inset > 0 && inset < bezel) {
        const nx = sdf(px + eps, py) - sdf(px - eps, py);
        const ny = sdf(px, py + eps) - sdf(px, py - eps);
        const len = Math.hypot(nx, ny) || 1;
        // t = 0 at flat center boundary, t = 1 at outer rim
        const t = 1 - inset / bezel;
        // Smooth convex dome profile (zero slope at flat plateau, generous smooth curve to rim)
        const s = Math.sin(t * Math.PI * 0.5);
        const strength = s * s * s;
        dx = (-nx / len) * strength;
        dy = (-ny / len) * strength;
      }
      const i = (y * w + x) * 4;
      img.data[i] = Math.round(128 + dx * 127);
      img.data[i + 1] = Math.round(128 + dy * 127);
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

function appendChromaticBranch(filter, idSuffix, scaleAttrName, matrixValues) {
  const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('in2', 'map');
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');
  disp.setAttribute('data-role', scaleAttrName);
  disp.setAttribute('result', `disp${idSuffix}`);

  const mat = document.createElementNS(SVG_NS, 'feColorMatrix');
  mat.setAttribute('in', `disp${idSuffix}`);
  mat.setAttribute('type', 'matrix');
  mat.setAttribute('values', matrixValues);
  mat.setAttribute('result', `ch${idSuffix}`);

  filter.append(disp, mat);
}

function filterFor(el, useChromatic) {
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
  if (filter && filter.dataset.chromatic !== String(useChromatic)) {
    filter.remove();
    filter = null;
  }
  if (!filter) {
    filter = document.createElementNS(SVG_NS, 'filter');
    filter.id = el.dataset.lgFilter;
    filter.dataset.chromatic = String(useChromatic);
    // Generous padding prevents edge-clipping tears at high refraction scales
    filter.setAttribute('x', '-10%');
    filter.setAttribute('y', '-30%');
    filter.setAttribute('width', '120%');
    filter.setAttribute('height', '160%');
    filter.setAttribute('filterUnits', 'objectBoundingBox');
    filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const image = document.createElementNS(SVG_NS, 'feImage');
    image.setAttribute('x', '0');
    image.setAttribute('y', '0');
    image.setAttribute('preserveAspectRatio', 'none');
    image.setAttribute('result', 'rawMap');

    // Smooth ONLY the displacement map (NOT SourceGraphic!) for liquid-smooth bending
    // with zero jagged 8-bit stair-stepping even at large magnification scales.
    const smoothMap = document.createElementNS(SVG_NS, 'feGaussianBlur');
    smoothMap.setAttribute('in', 'rawMap');
    smoothMap.setAttribute('stdDeviation', '2.4');
    smoothMap.setAttribute('edgeMode', 'duplicate');
    smoothMap.setAttribute('result', 'map');

    filter.append(image, smoothMap);

    if (useChromatic) {
      // Subtle sapphire-crystal RGB dispersion strictly along curved bevel edges
      appendChromaticBranch(filter, 'R', 'scale-r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0');
      appendChromaticBranch(filter, 'G', 'scale-g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0');
      appendChromaticBranch(filter, 'B', 'scale-b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0');

      const blendRG = document.createElementNS(SVG_NS, 'feBlend');
      blendRG.setAttribute('in', 'chR');
      blendRG.setAttribute('in2', 'chG');
      blendRG.setAttribute('mode', 'screen');
      blendRG.setAttribute('result', 'rg');

      const blendRGB = document.createElementNS(SVG_NS, 'feBlend');
      blendRGB.setAttribute('in', 'rg');
      blendRGB.setAttribute('in2', 'chB');
      blendRGB.setAttribute('mode', 'screen');

      filter.append(blendRG, blendRGB);
    } else {
      const displace = document.createElementNS(SVG_NS, 'feDisplacementMap');
      displace.setAttribute('in', 'SourceGraphic');
      displace.setAttribute('in2', 'map');
      displace.setAttribute('xChannelSelector', 'R');
      displace.setAttribute('yChannelSelector', 'G');
      displace.setAttribute('data-role', 'scale-g');
      filter.append(displace);
    }

    defs.append(filter);
  }
  return filter;
}

async function refract(el) {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) return;

  // Full 1:1 resolution scaled for DPR (capped safely at 2048px wide)
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resScale = w * dpr <= 2048 ? dpr : Math.max(1, 2048 / w);
  const mw = Math.max(32, Math.round(w * resScale));
  const mh = Math.max(32, Math.round(h * resScale));
  const radius = Math.min(
    parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
    w / 2,
    h / 2
  );
  const bezel = Number(el.dataset.bezel ?? 20);
  const scale = Number(el.dataset.scale ?? 48);
  const useChromatic = el.dataset.chromatic === 'true';
  const blurPx = el.dataset.blur !== undefined ? Number(el.dataset.blur) : 4;
  const saturatePct = Number(el.dataset.saturate ?? (blurPx === 0 ? 175 : 165));
  const key = `${mw}x${mh}x${Math.round(radius * resScale)}x${bezel}x${scale}x${blurPx}x${saturatePct}x${useChromatic}`;
  if (applied.get(el) === key) return;

  const run = {};
  pending.set(el, run);
  const filter = filterFor(el, useChromatic);
  const url = makeDisplacementMap(mw, mh, radius * resScale, Math.max(6, bezel * resScale));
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

  const image = filter.querySelector('feImage');
  image.setAttribute('width', String(w));
  image.setAttribute('height', String(h));
  image.setAttribute('href', url);

  if (useChromatic) {
    const spread = Math.max(2, scale * 0.085);
    filter.querySelector('[data-role="scale-r"]')?.setAttribute('scale', String(scale + spread));
    filter.querySelector('[data-role="scale-g"]')?.setAttribute('scale', String(scale));
    filter.querySelector('[data-role="scale-b"]')?.setAttribute('scale', String(Math.max(0, scale - spread)));
  } else {
    filter.querySelector('[data-role="scale-g"]')?.setAttribute('scale', String(scale));
  }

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
  const attrObserver = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(applyAll, 60);
  });

  const syncObserved = () => {
    document.querySelectorAll('[data-refract]').forEach((el) => {
      if (!observed.has(el)) {
        observed.add(el);
        resizeObserver.observe(el);
        attrObserver.observe(el, {
          attributes: true,
          attributeFilter: ['data-scale', 'data-bezel', 'data-blur', 'data-saturate', 'data-chromatic'],
        });
      }
    });
    applyAll();
  };

  syncObserved();
  window.addEventListener('lg:refresh', syncObserved);
  if (wantsSolid?.addEventListener) {
    wantsSolid.addEventListener('change', applyAll);
  }

  return {
    refresh: syncObserved,
    destroy: () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      attrObserver.disconnect();
      window.removeEventListener('lg:refresh', syncObserved);
      if (wantsSolid?.removeEventListener) {
        wantsSolid.removeEventListener('change', applyAll);
      }
    },
  };
}

export function supportsBackdropRefraction() {
  return isChromium;
}
