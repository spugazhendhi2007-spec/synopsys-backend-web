import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { WORKSHOP } from '../data/workshop';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/**
 * Progressive 300-frame (30 fps x 10 s) real video frame sequence scrubber on high-DPI <canvas>.
 * Loads keyframes first for instant responsiveness, then streams all remaining frames smoothly.
 * Always draws the nearest ready frame so scrubbing never flashes blank.
 */
export const SiliconScrollStage = forwardRef(function SiliconScrollStage({ className = '' }, ref) {
  const canvasRef = useRef(null);
  const progressRef = useRef(0);
  const imagesRef = useRef([]);
  const cfg = WORKSHOP.pipelineFrames;

  const findNearestLoaded = (targetIdx) => {
    const imgs = imagesRef.current;
    const exact = imgs[targetIdx];
    if (exact && exact.complete && exact.naturalWidth > 0) return exact;
    for (let d = 1; d < imgs.length; d++) {
      const a = imgs[targetIdx - d];
      if (a && a.complete && a.naturalWidth > 0) return a;
      const b = imgs[targetIdx + d];
      if (b && b.complete && b.naturalWidth > 0) return b;
    }
    return null;
  };

  const draw = (nextProgress) => {
    progressRef.current = clamp01(nextProgress);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#0B0611';
    ctx.fillRect(0, 0, w, h);

    if (imagesRef.current.length === 0) return;
    const idx = Math.min(
      imagesRef.current.length - 1,
      Math.max(0, Math.round(progressRef.current * (imagesRef.current.length - 1)))
    );
    const img = findNearestLoaded(idx);
    if (!img) return;

    // Clean cover framing (keeps entire isometric silicon die prominent & rich)
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (ir > cr) {
      dw = h * ir;
      dx = (w - dw) / 2;
    } else {
      dh = w / ir;
      dy = (h - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  useImperativeHandle(ref, () => ({
    setProgress: (p) => draw(p),
  }));

  useEffect(() => {
    const total = cfg.count;
    const slots = new Array(total);
    imagesRef.current = slots;
    let cancelled = false;

    const loadIndex = (i) => {
      if (cancelled || slots[i]) return;
      const img = new Image();
      img.decoding = 'async';
      const num = String(i + 1).padStart(cfg.pad, '0');
      img.src = `${cfg.basePath}/${cfg.prefix}${num}.${cfg.ext}`;
      if (i === 0) {
        img.onload = () => {
          if (!cancelled) draw(progressRef.current);
        };
      }
      slots[i] = img;
    };

    // Pass 1: Frame 1 + coarse keyframes every 12 frames for immediate scroll feel
    loadIndex(0);
    for (let i = 12; i < total; i += 12) loadIndex(i);
    loadIndex(total - 1);

    // Pass 2: Stream all remaining frames gently after initial frame paints
    const timer = window.setTimeout(() => {
      for (let i = 0; i < total; i++) loadIndex(i);
    }, 120);

    const onResize = () => draw(progressRef.current);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [cfg.basePath, cfg.prefix, cfg.ext, cfg.count, cfg.pad]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="300-frame scroll animation from dc_shell RTL synthesis to icc2_shell routed silicon"
      className={`block w-full h-full ${className}`}
    />
  );
});
