import { useState, useRef, useEffect, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Check, Copy, Terminal, Film } from 'lucide-react';
import { WORKSHOP } from '../data/workshop';
import { SiliconScrollStage } from './SiliconScrollStage';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const TOTAL_FRAMES = WORKSHOP.pipelineFrames.count; // 150 frames (30 fps x 5 sec)
const DURATION_SEC = WORKSHOP.pipelineFrames.durationSec; // 5.00 sec
const STAGE_COUNT = WORKSHOP.pipelineStages.length;

function stageFromProgress(p) {
  return Math.min(STAGE_COUNT - 1, Math.max(0, Math.floor(p * STAGE_COUNT)));
}

export function InteractivePipeline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [shellHover, setShellHover] = useState(null);
  const [shellPill, setShellPill] = useState({ left: 0, width: 0, ready: false });

  const sectionRef = useRef(null);
  const pinWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const progressBarRef = useRef(null);
  const frameReadoutRef = useRef(null);
  const scrollTriggerRef = useRef(null);
  const shellTrackRef = useRef(null);
  const shellBtnRefs = useRef({});
  const lastStageRef = useRef(0);

  const stage = WORKSHOP.pipelineStages[activeIndex];
  const activeShell = stage.shell;
  const targetShell = shellHover || activeShell;

  // Measure fluid sliding capsule for dc_shell | icc2_shell switcher
  const measureShellPill = useCallback((shellName) => {
    const el = shellBtnRefs.current[shellName];
    const track = shellTrackRef.current;
    if (!el || !track || el.offsetWidth === 0) return;
    setShellPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, []);

  useEffect(() => {
    measureShellPill(targetShell);
  }, [targetShell, measureShellPill]);

  useEffect(() => {
    const onResize = () => measureShellPill(targetShell);
    window.addEventListener('resize', onResize, { passive: true });
    const t = window.setTimeout(() => measureShellPill(targetShell), 120);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(t);
    };
  }, [targetShell, measureShellPill]);

  // Direct DOM/Canvas updater for silky 60fps scroll scrubbing (zero React re-renders per frame)
  const applyProgress = useCallback((p) => {
    const clamped = Math.max(0, Math.min(1, p));
    canvasRef.current?.setProgress(clamped);

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    if (frameReadoutRef.current) {
      const f = String(Math.min(TOTAL_FRAMES, Math.max(1, Math.round(clamped * (TOTAL_FRAMES - 1)) + 1))).padStart(3, '0');
      const sec = (clamped * DURATION_SEC).toFixed(2);
      frameReadoutRef.current.textContent = `F ${f}/${TOTAL_FRAMES} · ${sec}s`;
    }

    const nextIdx = stageFromProgress(clamped);
    if (nextIdx !== lastStageRef.current) {
      lastStageRef.current = nextIdx;
      setActiveIndex(nextIdx);
    }
  }, []);

  // Scroll-scrubbed 150-frame video-style sequence (pinned on desktop, smooth natural scrub on mobile)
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
            applyProgress((activeIndex + 0.5) / STAGE_COUNT);
            return;
          }

          if (isDesktop && pinWrapRef.current) {
            const st = ScrollTrigger.create({
              trigger: pinWrapRef.current,
              start: 'top 64px',
              end: '+=210%',
              pin: true,
              scrub: 0.35,
              anticipatePin: 1,
              onUpdate: (self) => applyProgress(self.progress),
            });
            scrollTriggerRef.current = st;
            applyProgress(st.progress);
          } else if (sectionRef.current) {
            const st = ScrollTrigger.create({
              trigger: sectionRef.current,
              start: 'top 55%',
              end: 'bottom 45%',
              scrub: 0.35,
              onUpdate: (self) => applyProgress(self.progress),
            });
            scrollTriggerRef.current = st;
            applyProgress(st.progress);
          }
        }
      );

      return () => {
        scrollTriggerRef.current = null;
        mm.revert();
      };
    },
    { scope: sectionRef }
  );

  // Jump cleanly to any stage frame (scrolls smoothly to pinned position on desktop)
  const jumpToStage = (idx) => {
    const targetP = (idx + 0.45) / STAGE_COUNT;
    lastStageRef.current = idx;
    setActiveIndex(idx);
    applyProgress(targetP);

    const st = scrollTriggerRef.current;
    if (st && window.innerWidth >= 1024) {
      const y = st.start + (st.end - st.start) * targetP;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const handleShellJump = (shellName) => {
    const idx = WORKSHOP.pipelineStages.findIndex((s) => s.shell === shellName);
    if (idx !== -1) jumpToStage(idx);
  };

  const handleCopyCommands = async () => {
    try {
      await navigator.clipboard.writeText(stage.commands.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="pipeline"
      data-header-tone="dark"
      ref={sectionRef}
      className="obsidian-atmosphere text-white border-y border-white/10"
    >
      <div ref={pinWrapRef} className="mx-auto max-w-6xl px-5 sm:px-8 py-16 lg:py-9">
        {/* Top bar: Title + Fluid Sliding dc_shell / icc2_shell Capsule */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div className="max-w-2xl">
            <h2 className="display-lg text-white lg:text-[2.65rem] lg:leading-[1.04]">
              Two shells. Five lab stages from RTL to routed layout.
            </h2>
            <p className="text-[0.98rem] sm:text-[1.04rem] leading-relaxed text-white/70 mt-2 max-w-[54ch]">
              Scroll to scrub frame-by-frame across the full <span className="font-mono-code text-[#D6B4F8]">dc_shell</span> →{' '}
              <span className="font-mono-code text-[#D6B4F8]">icc2_shell</span> transition ({TOTAL_FRAMES} frames · {DURATION_SEC}s sequence).
            </p>
          </div>

          <div
            data-refract
            data-chromatic="false"
            data-blur="0"
            data-bezel="12"
            data-scale="22"
            className="lg-header-clear-dark self-start inline-flex items-center p-1.5 rounded-full"
            role="tablist"
            aria-label="Jump to Synopsys shell"
          >
            <div
              ref={shellTrackRef}
              onPointerLeave={() => setShellHover(null)}
              className="relative flex items-center"
            >
              {shellPill.ready && (
                <span
                  aria-hidden="true"
                  className="slide-pill-light"
                  style={{
                    width: `${shellPill.width}px`,
                    transform: `translate3d(${shellPill.left}px, 0, 0)`,
                  }}
                />
              )}
              {['dc_shell', 'icc2_shell'].map((shell) => {
                const isActive = targetShell === shell;
                return (
                  <button
                    key={shell}
                    ref={(el) => {
                      shellBtnRefs.current[shell] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={activeShell === shell}
                    onPointerEnter={() => setShellHover(shell)}
                    onFocus={() => setShellHover(shell)}
                    onBlur={() => setShellHover(null)}
                    onClick={() => handleShellJump(shell)}
                    className={`relative z-10 font-mono-code px-4 py-2 rounded-full text-[0.83rem] font-semibold transition-colors duration-200 press-tactile ${
                      isActive ? 'text-[#1D0D2F]' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {shell}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Continuous 150-frame timeline scrub bar */}
        <div className="mb-5">
          <div className="h-[3px] w-full rounded-full bg-white/12 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full origin-left bg-gradient-to-r from-[#8E52C7] via-[#C8A2EE] to-[#FFFFFF]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Workshop pipeline stages">
            {WORKSHOP.pipelineStages.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => jumpToStage(idx)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-[0.78rem] font-medium border transition-colors press-tactile ${
                    selected
                      ? 'bg-white text-[#140B21] border-white font-semibold'
                      : idx < activeIndex
                      ? 'bg-white/10 text-white/90 border-white/22 hover:bg-white/16'
                      : 'bg-transparent text-white/62 border-white/12 hover:text-white hover:border-white/25'
                  }`}
                >
                  <span className="font-mono-code mr-1.5">{item.stepLabel.replace('Stage ', '')}</span>
                  <span>{item.title.split('&')[0].trim()}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main showcase: Scroll-scrubbed 150-frame canvas + Synchronized stage detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Canvas Video-to-Frame Scrubber */}
          <div className="lg:col-span-7 relative rounded-[26px] overflow-hidden border border-white/14 bg-[#0D0714] shadow-[0_26px_70px_rgba(0,0,0,0.48)] aspect-[16/10] lg:aspect-auto lg:min-h-[360px]">
            <SiliconScrollStage ref={canvasRef} />

            {/* Subtle top metadata HUD */}
            <div className="pointer-events-none absolute inset-x-0 top-0 p-3 sm:p-4 flex items-center justify-between gap-2 text-[0.68rem] sm:text-[0.72rem] font-mono-code">
              <span className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-[#0D0714]/82 border border-white/16 px-2.5 sm:px-3 py-1 text-[#E6D0FF]">
                <Film className="w-3.5 h-3.5 shrink-0" />
                {WORKSHOP.pipelineFrames.enabled ? 'VIDEO FRAMES' : 'LIVE SEQUENCE'}
              </span>
              <span
                ref={frameReadoutRef}
                className="whitespace-nowrap rounded-full bg-[#0D0714]/82 border border-white/16 px-2.5 sm:px-3 py-1 text-white/88 tabular-nums"
              >
                F 001/{TOTAL_FRAMES} · 0.00s
              </span>
            </div>

            {/* Subtle bottom stage caption */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 p-4 pt-10 flex items-end justify-between gap-3"
              style={{ background: 'linear-gradient(to top, rgba(13,7,20,0.88), transparent)' }}
            >
              <div>
                <div className="font-mono-code text-[0.72rem] text-[#CFA8F7]">
                  {stage.shell} · {stage.stepLabel}
                </div>
                <div className="font-display text-[1rem] sm:text-[1.12rem] font-semibold text-white">
                  {stage.title}
                </div>
              </div>
              <span className="text-[0.72rem] text-white/60 hidden sm:inline">
                Scroll to advance frames
              </span>
            </div>
          </div>

          {/* Synchronized Stage Specs & Terminal */}
          <div className="lg:col-span-5 rounded-[26px] bg-[#190F27] border border-white/12 p-5 sm:p-6 flex flex-col justify-between shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[0.8rem]">
                <span className="font-mono-code font-medium text-[#EBD9FF] bg-[#5A2982]/75 px-3 py-1 rounded-full border border-[#C8A2EE]/30">
                  {stage.shell}
                </span>
                <span className="text-white/65">{stage.day}</span>
              </div>

              <h3 className="display-md text-white mt-3.5 text-[1.45rem] sm:text-[1.68rem]">
                {stage.title}
              </h3>
              <p className="text-[0.94rem] leading-relaxed text-white/76 mt-2.5">
                {stage.summary}
              </p>

              <div className="mt-5 pt-4 border-t border-white/10">
                <div className="text-[0.78rem] font-medium text-white/55 mb-2.5">
                  Stage deliverables
                </div>
                <ul className="space-y-2">
                  {stage.outputs.map((out) => (
                    <li key={out} className="flex items-start gap-2 text-[0.88rem] text-white/88">
                      <Check className="w-4 h-4 text-[#C8A2EE] shrink-0 mt-0.5" />
                      <span>{out}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-[#0D0714] text-white/90 border border-white/12 overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 text-[0.72rem] text-white/55 font-mono-code">
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#C8A2EE]" />
                  {stage.shell}&gt; sample
                </span>
                <button
                  type="button"
                  onClick={handleCopyCommands}
                  className="inline-flex items-center gap-1 text-white/75 hover:text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#9EE8B7]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-3.5 text-[0.76rem] sm:text-[0.8rem] leading-5 font-mono-code overflow-x-auto text-[#EADCF9]">
                <code>{stage.commands.join('\n')}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
