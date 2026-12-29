import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { WORKSHOP } from '../data/workshop';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// Deterministic pseudo-random helper so standard cells never jitter between frames
function hash(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Draws a crisp, high-DPI 150-frame (30 fps x 5 s) procedural silicon backend transition
 * representing dc_shell -> icc2_shell physical implementation directly on <canvas>.
 */
function drawProceduralFrame(ctx, w, h, progress) {
  const p = clamp01(progress);
  const frame = Math.min(149, Math.round(p * 149));

  // Clear deep obsidian background with subtle violet ambient glow
  ctx.fillStyle = '#0D0714';
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.52, h * 0.5, 10, w * 0.52, h * 0.5, Math.max(w, h) * 0.58);
  glow.addColorStop(0, `rgba(113, 56, 163, ${0.22 + 0.1 * Math.sin(p * Math.PI)})`);
  glow.addColorStop(0.6, 'rgba(54, 23, 81, 0.12)');
  glow.addColorStop(1, 'rgba(13, 7, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Subtle reticle background grid
  const step = Math.max(22, Math.round(Math.min(w, h) / 14));
  ctx.strokeStyle = 'rgba(200, 162, 238, 0.065)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = (w % step) / 2; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = (h % step) / 2; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Stage transition weights (each stage = 0.2 of scroll -> 30 frames)
  const s1 = smooth(clamp01(p / 0.22));
  const s2 = smooth(clamp01((p - 0.18) / 0.22));
  const s3 = smooth(clamp01((p - 0.38) / 0.22));
  const s4 = smooth(clamp01((p - 0.58) / 0.22));
  const s5 = smooth(clamp01((p - 0.78) / 0.22));

  // Die boundary geometry (contracts subtly in Floorplan stage 3)
  const marginX = lerp(w * 0.11, w * 0.145, s3);
  const marginY = lerp(h * 0.12, h * 0.14, s3);
  const dieX = marginX;
  const dieY = marginY;
  const dieW = w - marginX * 2;
  const dieH = h - marginY * 2;
  const corePad = Math.min(dieW, dieH) * lerp(0.05, 0.085, s3);
  const coreX = dieX + corePad;
  const coreY = dieY + corePad;
  const coreW = dieW - corePad * 2;
  const coreH = dieH - corePad * 2;

  // Outer die ring
  ctx.strokeStyle = `rgba(210, 178, 245, ${lerp(0.32, 0.72, s1)})`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(dieX, dieY, dieW, dieH);

  // Corner fiducial brackets
  const fl = 14;
  ctx.strokeStyle = 'rgba(235, 217, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dieX - 5, dieY + fl); ctx.lineTo(dieX - 5, dieY - 5); ctx.lineTo(dieX + fl, dieY - 5);
  ctx.moveTo(dieX + dieW - fl, dieY - 5); ctx.lineTo(dieX + dieW + 5, dieY - 5); ctx.lineTo(dieX + dieW + 5, dieY + fl);
  ctx.moveTo(dieX - 5, dieY + dieH - fl); ctx.lineTo(dieX - 5, dieY + dieH + 5); ctx.lineTo(dieX + fl, dieY + dieH + 5);
  ctx.moveTo(dieX + dieW - fl, dieY + dieH + 5); ctx.lineTo(dieX + dieW + 5, dieY + dieH + 5); ctx.lineTo(dieX + dieW + 5, dieY + dieH - fl);
  ctx.stroke();

  // IO Pads along die perimeter
  const padCount = 10;
  ctx.fillStyle = `rgba(200, 162, 238, ${lerp(0.25, 0.75, Math.max(s1, s3))})`;
  for (let i = 0; i < padCount; i++) {
    const t = (i + 0.5) / padCount;
    const pw = 8;
    const ph = 4;
    ctx.fillRect(dieX + t * dieW - pw / 2, dieY - ph / 2, pw, ph);
    ctx.fillRect(dieX + t * dieW - pw / 2, dieY + dieH - ph / 2, pw, ph);
  }
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    ctx.fillRect(dieX - 2, dieY + t * dieH - 4, 4, 8);
    ctx.fillRect(dieX + dieW - 2, dieY + t * dieH - 4, 4, 8);
  }

  // === STAGE 1-2: RTL Hierarchy Blocks & Synthesized Logic Cloud (fades cleanly into Floorplan) ===
  const rtlAlpha = (1 - s3 * 0.92) * (0.35 + 0.65 * s1);
  if (rtlAlpha > 0.03) {
    const blocks = [
      { label: 'rtl_decode', x: 0.06, y: 0.14, bw: 0.36, bh: 0.28 },
      { label: 'alu_pipe', x: 0.52, y: 0.14, bw: 0.42, bh: 0.34 },
      { label: 'ctrl_fsm', x: 0.06, y: 0.56, bw: 0.4, bh: 0.3 },
      { label: 'mem_if', x: 0.56, y: 0.6, bw: 0.38, bh: 0.26 },
    ];
    blocks.forEach((b, idx) => {
      // Gently contract/align during synthesis (s2)
      const shrink = s2 * 0.06;
      const bx = coreX + (b.x + shrink * 0.4) * coreW;
      const by = coreY + (b.y + shrink * 0.3) * coreH;
      const bw = (b.bw - shrink * 0.8) * coreW;
      const bh = (b.bh - shrink * 0.6) * coreH;

      ctx.fillStyle = `rgba(90, 41, 130, ${(0.18 + s2 * 0.16) * rtlAlpha})`;
      ctx.strokeStyle = `rgba(214, 180, 248, ${(0.45 + s2 * 0.3) * rtlAlpha})`;
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);

      // Gate symbols populating during Stage 2
      if (s2 > 0.05) {
        const cols = 4;
        const rows = 2;
        ctx.fillStyle = `rgba(235, 217, 255, ${0.42 * s2 * rtlAlpha})`;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const gx = bx + bw * (0.14 + c * 0.21);
            const gy = by + bh * (0.48 + r * 0.24);
            ctx.fillRect(gx, gy, bw * 0.12, bh * 0.12);
          }
        }
      }

      // Label
      ctx.fillStyle = `rgba(245, 238, 255, ${0.88 * rtlAlpha})`;
      ctx.font = `600 ${Math.max(10, Math.round(w * 0.019))}px "JetBrains Mono", monospace`;
      ctx.fillText(b.label, bx + 9, by + 18);

      // Inter-block netlist links
      if (idx === 0) {
        ctx.strokeStyle = `rgba(196, 152, 242, ${0.5 * rtlAlpha})`;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(bx + bw, by + bh * 0.5);
        ctx.lineTo(coreX + 0.52 * coreW, by + bh * 0.5);
        ctx.moveTo(bx + bw * 0.5, by + bh);
        ctx.lineTo(bx + bw * 0.5, coreY + 0.56 * coreH);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Sweeping SDC clock waveform during Stage 2
    if (s2 > 0.02 && s2 < 0.99) {
      const waveY = dieY + dieH * 0.5;
      const waveStart = coreX + 8;
      const waveEnd = coreX + coreW - 8;
      const curX = lerp(waveStart, waveEnd, s2);
      ctx.strokeStyle = `rgba(232, 200, 255, ${0.9 * (1 - s3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const cycles = 8;
      const segW = (waveEnd - waveStart) / (cycles * 2);
      let first = true;
      for (let i = 0; i < cycles * 2; i++) {
        const x1 = waveStart + i * segW;
        const x2 = Math.min(curX, x1 + segW);
        if (x1 > curX) break;
        const y = i % 2 === 0 ? waveY - 12 : waveY + 12;
        if (first) {
          ctx.moveTo(x1, y);
          first = false;
        } else {
          ctx.lineTo(x1, y);
        }
        ctx.lineTo(x2, y);
      }
      ctx.stroke();
    }
  }

  // === STAGE 3: Core Boundary, SRAM Macros & PG Power Mesh ===
  if (s3 > 0.02) {
    // Core dashed outline
    ctx.strokeStyle = `rgba(200, 162, 238, ${0.42 * s3})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(coreX, coreY, coreW, coreH);
    ctx.setLineDash([]);

    // VDD/VSS power ring
    const ringInset = corePad * 0.48;
    ctx.strokeStyle = `rgba(218, 178, 255, ${0.5 * s3})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(dieX + ringInset, dieY + ringInset, dieW - ringInset * 2, dieH - ringInset * 2);

    // PG stripes drawing smoothly across the core
    const stripeCount = 6;
    ctx.lineWidth = 1.6;
    for (let i = 1; i < stripeCount; i++) {
      const sx = coreX + (coreW * i) / stripeCount;
      const syEnd = coreY + coreH * clamp01(s3 * 1.15 - i * 0.06);
      ctx.strokeStyle = i % 2 === 0 ? `rgba(176, 122, 232, ${0.32 * s3})` : `rgba(235, 222, 252, ${0.22 * s3})`;
      ctx.beginPath();
      ctx.moveTo(sx, coreY);
      ctx.lineTo(sx, syEnd);
      ctx.stroke();
    }

    // Dual SRAM macros sliding into corner positions
    const macroW = coreW * 0.23;
    const macroH = coreH * 0.34;
    const macroOffset = (1 - s3) * 26;
    const macros = [
      { x: coreX + 6 - macroOffset, y: coreY + 6, label: 'SRAM_0' },
      { x: coreX + coreW - macroW - 6 + macroOffset, y: coreY + coreH - macroH - 6, label: 'SRAM_1' },
    ];
    macros.forEach((m) => {
      // Keepout halo
      ctx.strokeStyle = `rgba(200, 162, 238, ${0.28 * s3})`;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(m.x - 5, m.y - 5, macroW + 10, macroH + 10);
      ctx.setLineDash([]);

      ctx.fillStyle = `rgba(62, 28, 96, ${0.88 * s3})`;
      ctx.strokeStyle = `rgba(224, 194, 255, ${0.85 * s3})`;
      ctx.lineWidth = 1.5;
      ctx.fillRect(m.x, m.y, macroW, macroH);
      ctx.strokeRect(m.x, m.y, macroW, macroH);

      // Internal macro bank stripes
      ctx.fillStyle = `rgba(255, 255, 255, ${0.1 * s3})`;
      ctx.fillRect(m.x + 8, m.y + macroH * 0.32, macroW - 16, 4);
      ctx.fillRect(m.x + 8, m.y + macroH * 0.56, macroW - 16, 4);
      ctx.fillRect(m.x + 8, m.y + macroH * 0.78, macroW - 16, 4);

      ctx.fillStyle = `rgba(246, 240, 255, ${0.9 * s3})`;
      ctx.font = `600 ${Math.max(9, Math.round(w * 0.017))}px "JetBrains Mono", monospace`;
      ctx.fillText(m.label, m.x + 8, m.y + 18);
    });
  }

  // === STAGE 4: Standard-Cell Placement Rows + Symmetric H-Tree CTS ===
  if (s4 > 0.02) {
    const rows = 9;
    const cols = 18;
    const cellGap = 3;
    const cellW = (coreW - (cols + 1) * cellGap) / cols;
    const cellH = (coreH - (rows + 1) * cellGap) / rows;
    const macroW = coreW * 0.23;
    const macroH = coreH * 0.34;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const h1 = hash(idx);
        if (h1 < 0.12) continue;

        const targetX = coreX + cellGap + c * (cellW + cellGap);
        const targetY = coreY + cellGap + r * (cellH + cellGap);

        // Skip macro keepout zones
        if (targetX < coreX + macroW + 10 && targetY < coreY + macroH + 10) continue;
        if (targetX + cellW > coreX + coreW - macroW - 10 && targetY + cellH > coreY + coreH - macroH - 10) continue;

        const startX = coreX + hash(idx + 31) * coreW;
        const startY = coreY + hash(idx + 73) * coreH;
        const appear = smooth(clamp01((s4 - (idx % 18) * 0.015) / 0.65));
        const x = lerp(startX, targetX, appear);
        const y = lerp(startY, targetY, appear);

        const hueTone = h1 > 0.7 ? 'rgba(218, 178, 255,' : h1 > 0.42 ? 'rgba(145, 88, 199,' : 'rgba(104, 52, 152,';
        ctx.fillStyle = `${hueTone} ${0.65 * appear})`;
        ctx.fillRect(x, y, cellW, cellH * 0.74);
      }
    }

    // Symmetric H-Tree Clock Tree Synthesis (CTS)
    const ctsProgress = smooth(clamp01((s4 - 0.35) / 0.65));
    if (ctsProgress > 0.01) {
      const cx = coreX + coreW * 0.5;
      const cy = coreY + coreH * 0.5;
      const hSpanX = coreW * 0.24 * ctsProgress;
      const hSpanY = coreH * 0.25 * ctsProgress;
      const leafX = coreW * 0.12 * ctsProgress;

      ctx.strokeStyle = 'rgba(244, 232, 255, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      // Main horizontal trunk
      ctx.moveTo(cx - hSpanX, cy);
      ctx.lineTo(cx + hSpanX, cy);
      // Left & right vertical spines
      ctx.moveTo(cx - hSpanX, cy - hSpanY);
      ctx.lineTo(cx - hSpanX, cy + hSpanY);
      ctx.moveTo(cx + hSpanX, cy - hSpanY);
      ctx.lineTo(cx + hSpanX, cy + hSpanY);
      // Sub-branches
      [
        [cx - hSpanX, cy - hSpanY],
        [cx - hSpanX, cy + hSpanY],
        [cx + hSpanX, cy - hSpanY],
        [cx + hSpanX, cy + hSpanY],
      ].forEach(([bx, by]) => {
        ctx.moveTo(bx - leafX, by);
        ctx.lineTo(bx + leafX, by);
      });
      ctx.stroke();

      // PLL Root Clock Buffer
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9158C7';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // === STAGE 5: Multi-Layer Manhattan Metal Routing & DRC Signoff Pulse ===
  if (s5 > 0.02) {
    const routes = [
      { color: '#C8A2EE', pts: [[0.26, 0.18], [0.46, 0.18], [0.46, 0.42], [0.72, 0.42]] },
      { color: '#F0E4FF', pts: [[0.18, 0.62], [0.38, 0.62], [0.38, 0.28], [0.68, 0.28], [0.68, 0.68]] },
      { color: '#9D62D6', pts: [[0.28, 0.24], [0.58, 0.24], [0.58, 0.78], [0.76, 0.78]] },
      { color: '#E2CEF8', pts: [[0.12, 0.74], [0.32, 0.74], [0.32, 0.52], [0.84, 0.52], [0.84, 0.22]] },
      { color: '#B482E6', pts: [[0.42, 0.12], [0.42, 0.84], [0.64, 0.84]] },
      { color: '#FFFFFF', pts: [[0.24, 0.36], [0.52, 0.36], [0.52, 0.62], [0.74, 0.62]] },
    ];

    routes.forEach((r, idx) => {
      const rp = smooth(clamp01((s5 - idx * 0.07) / 0.6));
      if (rp <= 0.01) return;

      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 0.82 * rp;
      ctx.lineWidth = idx % 2 === 0 ? 1.8 : 1.3;
      ctx.beginPath();

      const totalSegs = r.pts.length - 1;
      const drawn = rp * totalSegs;
      for (let i = 0; i < totalSegs; i++) {
        const segT = clamp01(drawn - i);
        if (segT <= 0) break;
        const [x1f, y1f] = r.pts[i];
        const [x2f, y2f] = r.pts[i + 1];
        const x1 = coreX + x1f * coreW;
        const y1 = coreY + y1f * coreH;
        const x2 = lerp(x1, coreX + x2f * coreW, segT);
        const y2 = lerp(y1, coreY + y2f * coreH, segT);
        if (i === 0) ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Via nodes
      ctx.fillStyle = '#FFFFFF';
      r.pts.forEach(([px, py], ptIdx) => {
        if (drawn >= ptIdx) {
          ctx.beginPath();
          ctx.arc(coreX + px * coreW, coreY + py * coreH, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
    });

    // Subtle clean signoff ring pulse near frame 140–149
    if (frame > 130) {
      const sp = clamp01((frame - 130) / 19);
      ctx.strokeStyle = `rgba(158, 232, 183, ${0.45 * sp})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(dieX - 2, dieY - 2, dieW + 4, dieH + 4);
    }
  }
}

/**
 * Dual-mode high-DPI 150-frame (30 fps x 5 s) Scroll-Scrubbed Canvas.
 * - Mode A (enabled in WORKSHOP.pipelineFrames): loads & draws extracted real video frames.
 * - Mode B (default before video is supplied): draws the live procedural ASIC layout sequence.
 */
export const SiliconScrollStage = forwardRef(function SiliconScrollStage({ className = '' }, ref) {
  const canvasRef = useRef(null);
  const progressRef = useRef(0);
  const imagesRef = useRef([]);
  const cfg = WORKSHOP.pipelineFrames;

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

    if (cfg.enabled && imagesRef.current.length > 0) {
      const idx = Math.min(imagesRef.current.length - 1, Math.round(progressRef.current * (imagesRef.current.length - 1)));
      const img = imagesRef.current[idx];
      if (img && img.complete && img.naturalWidth > 0) {
        // Cover-fit frame cleanly inside canvas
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
        return;
      }
    }

    drawProceduralFrame(ctx, w, h, progressRef.current);
  };

  useImperativeHandle(ref, () => ({
    setProgress: (p) => draw(p),
  }));

  useEffect(() => {
    if (cfg.enabled) {
      const loaded = [];
      for (let i = 1; i <= cfg.count; i++) {
        const img = new Image();
        const num = String(i).padStart(cfg.pad, '0');
        img.src = `${cfg.basePath}/${cfg.prefix}${num}.${cfg.ext}`;
        if (i === 1) {
          img.onload = () => draw(progressRef.current);
        }
        loaded.push(img);
      }
      imagesRef.current = loaded;
    }

    draw(progressRef.current);
    const onResize = () => draw(progressRef.current);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [cfg.enabled, cfg.basePath, cfg.prefix, cfg.ext, cfg.count, cfg.pad]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Animated dc_shell to icc2_shell silicon physical design transition"
      className={`block w-full h-full ${className}`}
    />
  );
});
