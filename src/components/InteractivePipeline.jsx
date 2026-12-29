import { useState, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { WORKSHOP } from '../data/workshop';
import { SiliconScrollStage } from './SiliconScrollStage';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const TOTAL_FRAMES = WORKSHOP.pipelineFrames.count; // 300 frames (30 fps x 10 s)

const FLOW_MOMENTS = [
  { shell: 'dc_shell', title: 'Environment & Libraries', range: 'Frames 001 – 060' },
  { shell: 'dc_shell', title: 'SDC Constraints & Synthesis', range: 'Frames 061 – 120' },
  { shell: 'icc2_shell', title: 'Floorplan & Power Grid', range: 'Frames 121 – 180' },
  { shell: 'icc2_shell', title: 'Placement & Clock Tree', range: 'Frames 181 – 240' },
  { shell: 'icc2_shell', title: 'Routing & Layout Complete', range: 'Frames 241 – 300' },
];

export function InteractivePipeline() {
  const [activeIndex, setActiveIndex] = useState(0);

  const sectionRef = useRef(null);
  const pinWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const progressBarRef = useRef(null);
  const frameReadoutRef = useRef(null);
  const lastStageRef = useRef(0);

  const applyProgress = useCallback((p) => {
    const clamped = Math.max(0, Math.min(1, p));
    canvasRef.current?.setProgress(clamped);

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    if (frameReadoutRef.current) {
      const f = String(Math.min(TOTAL_FRAMES, Math.max(1, Math.round(clamped * (TOTAL_FRAMES - 1)) + 1))).padStart(3, '0');
      frameReadoutRef.current.textContent = `${f} / ${TOTAL_FRAMES}`;
    }

    const nextIdx = Math.min(FLOW_MOMENTS.length - 1, Math.max(0, Math.floor(clamped * FLOW_MOMENTS.length)));
    if (nextIdx !== lastStageRef.current) {
      lastStageRef.current = nextIdx;
      setActiveIndex(nextIdx);
    }
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 1024px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions;
          if (reduceMotion) {
            applyProgress(0.85);
            return;
          }

          if (isDesktop && pinWrapRef.current) {
            const st = ScrollTrigger.create({
              trigger: pinWrapRef.current,
              start: 'top top',
              end: '+=320%',
              pin: true,
              scrub: 0.25,
              anticipatePin: 1,
              onUpdate: (self) => applyProgress(self.progress),
            });
            applyProgress(st.progress);
          } else if (sectionRef.current) {
            const st = ScrollTrigger.create({
              trigger: sectionRef.current,
              start: 'top 65%',
              end: 'bottom 35%',
              scrub: 0.25,
              onUpdate: (self) => applyProgress(self.progress),
            });
            applyProgress(st.progress);
          }
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="pipeline"
      data-header-tone="dark"
      ref={sectionRef}
      className="bg-[#0B0611] text-white border-y border-white/10"
    >
      <div
        ref={pinWrapRef}
        className="min-h-0 lg:min-h-screen flex items-center mx-auto max-w-6xl px-5 sm:px-8 py-16 lg:py-12"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Pure 300-frame video canvas (zero clutter, zero overlays obscuring the chip) */}
          <div className="lg:col-span-8">
            <div className="relative rounded-[28px] overflow-hidden border border-white/12 bg-[#0B0611] aspect-[16/9] shadow-[0_32px_90px_rgba(0,0,0,0.6)]">
              <SiliconScrollStage ref={canvasRef} />
            </div>

            {/* Minimal hairline progress track + frame count */}
            <div className="mt-4 flex items-center gap-4">
              <div className="h-[2px] flex-1 rounded-full bg-white/12 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full origin-left bg-gradient-to-r from-[#7138A3] via-[#C8A2EE] to-white"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
              <span
                ref={frameReadoutRef}
                className="font-mono-code text-[0.74rem] text-white/55 tabular-nums whitespace-nowrap"
              >
                001 / {TOTAL_FRAMES}
              </span>
            </div>
          </div>

          {/* Minimal side-by-side scrolling stage titles (smooth fade/slide tied purely to scroll) */}
          <div className="lg:col-span-4 space-y-5">
            {FLOW_MOMENTS.map((moment, idx) => {
              const isCurrent = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <div
                  key={moment.title}
                  className={`transition-all duration-400 ease-out pl-4 border-l-2 ${
                    isCurrent
                      ? 'border-[#C8A2EE] opacity-100 translate-x-0'
                      : isPast
                      ? 'border-white/25 opacity-38 translate-x-0'
                      : 'border-white/10 opacity-24 translate-x-1'
                  }`}
                >
                  <div className="font-mono-code text-[0.74rem] text-[#CFA8F7]">
                    {moment.shell}
                  </div>
                  <div
                    className={`font-display font-semibold tracking-[-0.025em] leading-snug mt-0.5 ${
                      isCurrent ? 'text-[1.28rem] sm:text-[1.45rem] text-white' : 'text-[1.04rem] text-white/85'
                    }`}
                  >
                    {moment.title}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
