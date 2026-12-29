import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { WORKSHOP } from '../data/workshop';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const VIDEO_BG = '#090911'; // Eye-dropped exact corner pixel color of frame_0001.webp

function resolveFrameUrl(cfg, index1Based) {
  const num = String(index1Based).padStart(cfg.pad, '0');
  const base = (import.meta.env.BASE_URL || './').replace(/\/+$/, '');
  const cleanPath = cfg.basePath.replace(/^\.?\//, '').replace(/\/+$/, '');
  return `${base}/${cleanPath}/${cfg.prefix}${num}.${cfg.ext}`;
}

/**
 * Full-screen seamless 300-frame (30 fps x 10 s) HTML5 Canvas image sequence scrubber.
 * - Matches exact video background color (#090911) so frame edges vanish seamlessly.
 * - Uses smooth rAF interpolation (lerp) so scrolling feels buttery with zero stutter.
 * - Desktop: smart full-bleed cover framing; Mobile portrait: contain fit so full chip stays visible.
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

    // Portrait phones use contain fit so entire chip is framed; landscape/desktop blends seamlessly full-bleed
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
      dy = (h - dh) / 2;
    } else {
      // Gentle cover with slight vertical centering so chip stays balanced inside full screen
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
    const total = cfg.count;
    const slots = new Array(total);
    imagesRef.current = slots;
    let cancelled = false;
    let loadedCount = 0;

    const notify = () => {
      if (cancelled || !onLoadProgress) return;
      onLoadProgress(Math.min(1, loadedCount / total));
    };

    const loadIndex = (i) => {
      if (cancelled || slots[i]) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = resolveFrameUrl(cfg, i + 1);
      const onDone = () => {
        if (cancelled) return;
        loadedCount += 1;
        // Re-paint immediately when key frames or currently requested frame finish loading
        const desiredIdx = Math.round(currentProgressRef.current * (total - 1));
        if (i === 0 || Math.abs(i - desiredIdx) <= 12 || lastDrawnIdxRef.current === -1) {
          paintFrame(true);
        }
        notify();
      };
      img.onload = onDone;
      img.onerror = onDone;
      slots[i] = img;
    };

    // Pass 1: Frame 1 + coarse keyframes every 10 frames for fast initial reveal
    loadIndex(0);
    for (let i = 10; i < total; i += 10) loadIndex(i);
    loadIndex(total - 1);

    // Pass 2: Stream all remaining frames gently after initial paint
    const streamTimer = window.setTimeout(() => {
      for (let i = 0; i < total; i++) loadIndex(i);
    }, 80);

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
      window.clearTimeout(streamTimer);
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [cfg.basePath, cfg.prefix, cfg.ext, cfg.count, cfg.pad]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Full-screen scroll-driven silicon transition from dc_shell synthesis to icc2_shell routed layout"
      className={`block w-full h-full ${className}`}
    />
  );
});
