import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { WORKSHOP } from '../data/workshop';
import { SiliconScrollStage } from './SiliconScrollStage';

const TOTAL_FRAMES = WORKSHOP.pipelineFrames.count; // 300 frames (30 fps x 10 s)

const STORY_BEATS = [
  {
    id: 'intro',
    shell: 'dc_shell · icc2_shell',
    title: 'RTL to routed silicon.',
    subtitle: 'Scroll through 300 frames of backend chip implementation.',
    align: 'center',
    start: 0.0,
    peakStart: 0.0,
    peakEnd: 0.13,
    end: 0.21,
  },
  {
    id: 'synth',
    shell: 'dc_shell',
    title: 'Logic Synthesis.',
    subtitle: 'SDC constraints, libraries, and compiled gates.',
    align: 'left',
    start: 0.22,
    peakStart: 0.29,
    peakEnd: 0.39,
    end: 0.46,
  },
  {
    id: 'floorplan',
    shell: 'icc2_shell',
    title: 'Floorplan & Power.',
    subtitle: 'SRAM macros placed with power rings and stripes.',
    align: 'right',
    start: 0.47,
    peakStart: 0.54,
    peakEnd: 0.64,
    end: 0.71,
  },
  {
    id: 'cts',
    shell: 'icc2_shell',
    title: 'Place & Clock Tree.',
    subtitle: 'Legalized standard cells and balanced H-tree routing.',
    align: 'left',
    start: 0.72,
    peakStart: 0.77,
    peakEnd: 0.84,
    end: 0.89,
  },
  {
    id: 'finale',
    shell: '21 & 22 January 2027',
    title: 'Routed Silicon.',
    subtitle: 'Hands-on at SIET Coimbatore · EE-VDT.',
    align: 'center',
    start: 0.89,
    peakStart: 0.93,
    peakEnd: 1.0,
    end: 1.01,
    hasCta: true,
  },
];

function computeBeatOpacity(p, beat) {
  if (p < beat.start || p > beat.end) return 0;
  if (p >= beat.peakStart && p <= beat.peakEnd) return 1;
  if (p < beat.peakStart) {
    return (p - beat.start) / Math.max(0.001, beat.peakStart - beat.start);
  }
  return (beat.end - p) / Math.max(0.001, beat.end - beat.peakEnd);
}

/**
 * Full-screen Apple / Zenith-style sticky scroll storytelling stage.
 * - Container: 400vh scroll track on seamless #090911 (eye-dropped exact video edge color).
 * - Viewport: sticky top-0 h-screen w-full canvas scrubbing 300 real WebP frames smoothly.
 */
export function InteractivePipeline() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const progressBarRef = useRef(null);
  const frameReadoutRef = useRef(null);
  const beatRefs = useRef({});
  const [loadPct, setLoadPct] = useState(0);

  const handleLoadProgress = useCallback((ratio) => {
    setLoadPct((prev) => Math.max(prev, Math.round(ratio * 100)));
  }, []);

  useEffect(() => {
    let rafId = 0;

    const updateFromScroll = (immediate = false) => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / scrollable));

      stageRef.current?.setProgress(p, immediate);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p})`;
      }
      if (frameReadoutRef.current) {
        const f = String(Math.min(TOTAL_FRAMES, Math.max(1, Math.round(p * (TOTAL_FRAMES - 1)) + 1))).padStart(3, '0');
        frameReadoutRef.current.textContent = `${f} / ${TOTAL_FRAMES}`;
      }

      STORY_BEATS.forEach((beat) => {
        const node = beatRefs.current[beat.id];
        if (!node) return;
        const opacity = computeBeatOpacity(p, beat);
        const yOffset = opacity >= 1 ? 0 : p < beat.peakStart ? (1 - opacity) * 18 : -(1 - opacity) * 18;
        node.style.opacity = String(opacity);
        node.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0)`;
        node.style.pointerEvents = opacity > 0.65 && beat.hasCta ? 'auto' : 'none';
      });
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(() => updateFromScroll(false));
    };

    updateFromScroll(true);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const showSpinner = loadPct < 10;

  return (
    <section
      id="pipeline"
      data-header-tone="dark"
      ref={sectionRef}
      className="relative h-[380vh] sm:h-[420vh] bg-[#090911] text-white"
    >
      {/* Full-screen sticky viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#090911]">
        {/* Full-bleed seamless 300-frame HTML5 canvas */}
        <div className="absolute inset-0">
          <SiliconScrollStage ref={stageRef} onLoadProgress={handleLoadProgress} />
        </div>

        {/* Seamless top & bottom edge blending strictly to #090911 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28"
          style={{ background: 'linear-gradient(to bottom, rgba(9,9,17,0.82), transparent)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
          style={{ background: 'linear-gradient(to top, rgba(9,9,17,0.9), transparent)' }}
        />

        {/* Subtle preload spinner (disappears as soon as initial keyframes decode) */}
        <div
          aria-hidden={!showSpinner}
          className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#090911]/90 transition-opacity duration-400 z-30 ${
            showSpinner ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Loader2 className="w-6 h-6 animate-spin text-[#C8A2EE]" />
          <span className="font-mono-code text-[0.76rem] text-white/65 tabular-nums">
            Loading sequence · {loadPct}%
          </span>
        </div>

        {/* Scroll-linked story overlays (fade & slide smoothly with scroll progress) */}
        <div className="pointer-events-none absolute inset-0 z-20 mx-auto max-w-6xl px-6 sm:px-10">
          {STORY_BEATS.map((beat) => {
            const posClass =
              beat.align === 'left'
                ? 'inset-x-6 sm:inset-x-10 bottom-32 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 text-left sm:max-w-md'
                : beat.align === 'right'
                ? 'inset-x-6 sm:inset-x-auto sm:right-10 bottom-32 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 text-left sm:text-right sm:max-w-md'
                : 'inset-x-6 sm:inset-x-10 top-1/2 -translate-y-1/2 text-center flex flex-col items-center';

            return (
              <div key={beat.id} className={`pointer-events-none absolute ${posClass}`}>
                <div
                  ref={(el) => {
                    beatRefs.current[beat.id] = el;
                  }}
                  style={{ opacity: beat.id === 'intro' ? 1 : 0, willChange: 'transform, opacity' }}
                  className={`relative ${beat.align === 'center' ? 'flex flex-col items-center px-6 py-5' : 'py-2'}`}
                >
                  {/* Soft invisible radial scrim strictly behind text for cinema-grade legibility over bright metal routes */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-8 -inset-y-6 -z-10"
                    style={{
                      background:
                        'radial-gradient(closest-side, rgba(9,9,17,0.72) 0%, rgba(9,9,17,0.34) 55%, transparent 100%)',
                    }}
                  />
                  <div className="font-mono-code text-[0.76rem] sm:text-[0.8rem] text-[#E4CAFF] tracking-[0.02em]">
                    {beat.shell}
                  </div>
                  <h2 className="font-display text-[clamp(2rem,5.2vw,4.25rem)] font-semibold tracking-[-0.04em] leading-[1.02] text-white mt-2">
                    {beat.title}
                  </h2>
                  <p className="text-[0.95rem] sm:text-[1.08rem] leading-relaxed text-white/82 mt-3 max-w-[36ch]">
                    {beat.subtitle}
                  </p>
                  {beat.hasCta && (
                    <Link
                      to="/register"
                      className="pointer-events-auto mt-6 inline-flex items-center gap-2 rounded-full bg-white text-[#140B21] hover:bg-[#EFE8F7] px-7 py-3.5 text-[0.95rem] font-semibold shadow-[0_14px_38px_rgba(0,0,0,0.45)] press-tactile transition-colors"
                    >
                      Register for workshop
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimal hairline scrub track + frame readout tucked cleanly above mobile sticky Register bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-24 md:bottom-7 z-20 mx-auto max-w-6xl px-6 sm:px-10">
          <div className="flex items-center gap-4">
            <div className="h-[2px] flex-1 rounded-full bg-white/14 overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full origin-left bg-gradient-to-r from-[#7138A3] via-[#C8A2EE] to-white"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
            <span
              ref={frameReadoutRef}
              className="font-mono-code text-[0.72rem] text-white/60 tabular-nums whitespace-nowrap"
            >
              001 / {TOTAL_FRAMES}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
