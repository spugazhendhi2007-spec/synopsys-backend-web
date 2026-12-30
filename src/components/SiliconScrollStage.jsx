import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { WORKSHOP } from '../data/workshop';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const VIDEO_BG = '#090911'; // Eye-dropped exact corner pixel color of frame_0001.webp
const START_FRAME = 15; // Skips empty near-black fade-in frames so silicon die appears immediately
const MAX_CONCURRENT = 8; // Keeps mobile networks smooth instead of flooding 300 simultaneous requests

function resolveFrameUrl(cfg, index1Based) {
  const num = String(index1Based).padStart(cfg.pad, '0');
  const base = (import.meta.env.BASE_URL || './').replace(/\/+$/, '');
  const cleanPath = cfg.basePath.replace(/^\.?\//, '').replace(/\/+$/, '');
  return `${base}/${cleanPath}/${cfg.prefix}${num}.${cfg.ext}`;
}

/**
 * Full-screen seamless HTML5 Canvas image sequence scrubber.
 * - Matches exact video background color (#090911) so frame edges vanish seamlessly.
 * - Prioritized concurrency queue loads keyframes first, then frames nearest the scroll position.
 * - Smooth rAF interpolation (lerp) so scrolling feels buttery on both mobile and desktop.
 */
export const SiliconScrollStage = forwardRef(function SiliconScrollStage(
  { onLoadProgress, className = '' },
  ref
) {
  const canvasRef = useRef(null);
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const imagesRef = useRef([]);
  const lastDrawnIdxRef = useRef(-1);
  const rafRef = useRef(0);
  const cfg = WORKSHOP.pipelineFrames;
  const effectiveCount = Math.max(1, cfg.count - START_FRAME + 1);

  const findNearestLoaded = (targetIdx) => {
    const imgs = imagesRef.current;
    const exact = imgs[targetIdx];
    if (exact && exact.complete && exact.naturalWidth > 0) return { img: exact, idx: targetIdx };
    for (let d = 1; d < imgs.length; d++) {
      const a = imgs[targetIdx - d];
      if (a && a.complete && a.naturalWidth > 0) return { img: a, idx: targetIdx - d };
      const b = imgs[targetIdx + d];
      if (b && b.complete && b.naturalWidth > 0) return { img: b, idx: targetIdx + d };
    }
    return null;
  };

  const paintFrame = (force = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight));
    const resized = canvas.width !== w * dpr || canvas.height !== h * dpr;
    if (resized) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const total = imagesRef.current.length;
    if (!total) return;

    const desiredIdx = Math.min(total - 1, Math.max(0, Math.round(currentProgressRef.current * (total - 1))));
    if (!force && !resized && desiredIdx === lastDrawnIdxRef.current) return;

    const found = findNearestLoaded(desiredIdx);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = VIDEO_BG;
    ctx.fillRect(0, 0, w, h);

    if (!found) return;
    const { img, idx } = found;
    lastDrawnIdxRef.current = idx;

    const ir = img.naturalWidth / img.naturalHeight;
    const cr = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;

    // Portrait phones use contain fit positioned slightly higher so story text sits cleanly beneath
    const useContain = cr < 1.15;
    if (useContain) {
      if (ir > cr) {
        dw = w;
        dh = w / ir;
      } else {
        dh = h;
        dw = h * ir;
      }
      dx = (w - dw) / 2;
      dy = (h - dh) * 0.36;
    } else {
      if (ir > cr) {
        dh = h;
        dw = h * ir;
      } else {
        dw = w;
        dh = w / ir;
      }
      dx = (w - dw) / 2;
      dy = (h - dh) / 2;
    }

    ctx.drawImage(img, dx, dy, dw, dh);
  };

  useImperativeHandle(ref, () => ({
    setProgress: (p, immediate = false) => {
      const clamped = clamp01(p);
      targetProgressRef.current = clamped;
      if (immediate) {
        currentProgressRef.current = clamped;
        paintFrame(true);
      }
    },
  }));

  useEffect(() => {
    const total = effectiveCount;
    const slots = new Array(total);
    imagesRef.current = slots;
    const queued = new Uint8Array(total);
    let cancelled = false;
    let loadedCount = 0;
    let activeLoads = 0;
    const keyframeQueue = [];
    const fillQueue = [];

    // Pass 1: every 10th frame first for immediate full-range scrubbing
    keyframeQueue.push(0);
    for (let i = 10; i < total; i += 10) keyframeQueue.push(i);
    if (total > 1) keyframeQueue.push(total - 1);

    // Pass 2: remaining frames
    for (let i = 0; i < total; i++) {
      if (i !== 0 && i !== total - 1 && i % 10 !== 0) fillQueue.push(i);
    }

    const pickNextIndex = () => {
      if (keyframeQueue.length > 0) return keyframeQueue.shift();
      if (fillQueue.length === 0) return -1;
      // Dynamically pick the frame closest to the user's current scroll position
      const desired = Math.round(targetProgressRef.current * (total - 1));
      let bestPos = 0;
      let bestDist = Infinity;
      for (let k = 0; k < fillQueue.length; k++) {
        const d = Math.abs(fillQueue[k] - desired);
        if (d < bestDist) {
          bestDist = d;
          bestPos = k;
        }
      }
      const [idx] = fillQueue.splice(bestPos, 1);
      return idx;
    };

    const pump = () => {
      while (!cancelled && activeLoads < MAX_CONCURRENT) {
        const idx = pickNextIndex();
        if (idx < 0) break;
        if (queued[idx]) continue;
        queued[idx] = 1;
        activeLoads += 1;

        const img = new Image();
        img.decoding = 'async';
        const onDone = () => {
          if (cancelled) return;
          activeLoads -= 1;
          loadedCount += 1;
          const desiredIdx = Math.round(currentProgressRef.current * (total - 1));
          if (idx === 0 || lastDrawnIdxRef.current === -1 || Math.abs(idx - desiredIdx) <= 8) {
            paintFrame(true);
          }
          if (onLoadProgress) onLoadProgress(Math.min(1, loadedCount / total));
          pump();
        };
        img.onload = onDone;
        img.onerror = onDone;
        img.src = resolveFrameUrl(cfg, idx + START_FRAME);
        slots[idx] = img;
      }
    };

    pump();

    // Smooth rAF lerp loop so frame transitions glide effortlessly on scroll
    const tick = () => {
      if (cancelled) return;
      const diff = targetProgressRef.current - currentProgressRef.current;
      if (Math.abs(diff) > 0.0004) {
        currentProgressRef.current += diff * 0.22;
        paintFrame(false);
      } else if (diff !== 0) {
        currentProgressRef.current = targetProgressRef.current;
        paintFrame(false);
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);

    const onResize = () => paintFrame(true);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [cfg.basePath, cfg.prefix, cfg.ext, cfg.count, cfg.pad, effectiveCount]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Full-screen scroll-driven silicon transition from dc_shell synthesis to icc2_shell routed layout"
      className={`block w-full h-full ${className}`}
    />
  );
});
