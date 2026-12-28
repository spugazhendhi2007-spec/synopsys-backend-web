import { useState, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Check, Copy, Terminal, ChevronLeft, ChevronRight } from 'lucide-react';
import { WORKSHOP } from '../data/workshop';
import { SiliconDieBlueprint } from './SiliconDieBlueprint';

export function InteractivePipeline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const sectionRef = useRef(null);
  const panelRef = useRef(null);
  const stage = WORKSHOP.pipelineStages[activeIndex];
  const activeShell = stage.shell;

  // Stage transition animation
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.pipeline-detail-animate',
          { y: 12, opacity: 0.35 },
          { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out', stagger: 0.035, overwrite: true }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [activeIndex], scope: panelRef }
  );

  // Smooth GPU-friendly pointer spotlight via gsap.quickTo (gsap-performance skill)
  useGSAP(
    () => {
      const el = sectionRef.current;
      if (!el) return;
      const xTo = gsap.quickTo(el, '--spot-x', { duration: 0.45, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, '--spot-y', { duration: 0.45, ease: 'power3.out' });

      const onMove = (e) => {
        const rect = el.getBoundingClientRect();
        xTo(`${Math.round(e.clientX - rect.left)}px`);
        yTo(`${Math.round(e.clientY - rect.top)}px`);
        el.style.setProperty('--spot-opacity', '1');
      };
      const onLeave = () => el.style.setProperty('--spot-opacity', '0');

      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave, { passive: true });
      return () => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
      };
    },
    { scope: sectionRef }
  );

  const handleShellJump = (shellName) => {
    const idx = WORKSHOP.pipelineStages.findIndex((s) => s.shell === shellName);
    if (idx !== -1) setActiveIndex(idx);
  };

  const handleStep = (delta) => {
    setActiveIndex((prev) => (prev + delta + WORKSHOP.pipelineStages.length) % WORKSHOP.pipelineStages.length);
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

  const progressPct = ((activeIndex + 1) / WORKSHOP.pipelineStages.length) * 100;

  return (
    <section
      id="pipeline"
      data-header-tone="dark"
      ref={sectionRef}
      className="obsidian-atmosphere spotlight-surface py-24 sm:py-32 text-white border-y border-white/10"
    >
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        {/* Header + Dark Liquid Glass shell toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 sm:mb-14">
          <div className="max-w-2xl">
            <h2 className="display-lg text-white">
              Two shells. Five lab stages from RTL to routed layout.
            </h2>
            <p className="body-lead text-white/70 mt-4">
              Step through the exact <span className="font-mono-code text-[#D6B4F8]">dc_shell</span> and{' '}
              <span className="font-mono-code text-[#D6B4F8]">icc2_shell</span> sequence you will execute on the lab workstations.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start">
            <div
              data-refract
              data-bezel="12"
              data-scale="42"
              className="lg-surface-dark inline-flex items-center p-1.5 rounded-full gap-1"
              role="tablist"
              aria-label="Filter by Synopsys shell"
            >
              {['dc_shell', 'icc2_shell'].map((shell) => {
                const selected = activeShell === shell;
                return (
                  <button
                    key={shell}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleShellJump(shell)}
                    className={`font-mono-code px-4 py-2 rounded-full text-[0.84rem] font-medium transition-all duration-200 press-tactile ${
                      selected
                        ? 'bg-white text-[#230F35] shadow-[0_6px_18px_rgba(0,0,0,0.28)]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {shell}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Continuous progress track */}
        <div className="mb-4 flex items-center gap-4">
          <div className="h-[3px] flex-1 rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full origin-left bg-gradient-to-r from-[#8E52C7] to-[#DCC2FA] transition-transform duration-500"
              style={{
                transform: `scaleX(${progressPct / 100})`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Previous pipeline stage"
              className="h-8 w-8 rounded-full border border-white/18 bg-white/5 hover:bg-white/14 flex items-center justify-center text-white press-tactile transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Next pipeline stage"
              className="h-8 w-8 rounded-full border border-white/18 bg-white/5 hover:bg-white/14 flex items-center justify-center text-white press-tactile transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stage selector rail */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-8" role="tablist" aria-label="Workshop pipeline stages">
          {WORKSHOP.pipelineStages.map((item, idx) => {
            const isSelected = idx === activeIndex;
            const isCompleted = idx < activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveIndex(idx)}
                className={`text-left rounded-2xl p-4 border transition-all duration-200 press-tactile focus-visible:outline-2 focus-visible:outline-[#C8A2EE] ${
                  isSelected
                    ? 'bg-white text-[#140B21] border-white shadow-[0_14px_34px_rgba(0,0,0,0.34)]'
                    : isCompleted
                    ? 'bg-[#2A1544]/80 text-white border-[#B98EEB]/35 hover:border-[#D6B4F8]/60'
                    : 'bg-white/[0.04] text-white/85 border-white/10 hover:bg-white/[0.09] hover:border-white/24'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[0.74rem] font-mono-code">
                  <span className={isSelected ? 'text-[#5A2982] font-semibold' : 'text-[#CFA8F7]'}>
                    {item.shell}
                  </span>
                  <span className={isSelected ? 'text-[#686178]' : 'text-white/50'}>
                    {item.stepLabel.replace('Stage ', '')}
                  </span>
                </div>
                <div className={`font-display mt-2.5 text-[0.94rem] font-semibold tracking-[-0.02em] leading-snug ${isSelected ? 'text-[#140B21]' : 'text-white'}`}>
                  {item.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Synchronized detail panel + Interactive Blueprint */}
        <div ref={panelRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-[28px] bg-[#190F27] border border-white/12 p-6 sm:p-8 flex flex-col justify-between shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
            <div>
              <div className="pipeline-detail-animate flex flex-wrap items-center gap-2.5 text-[0.82rem]">
                <span className="font-mono-code font-medium text-[#EBD9FF] bg-[#5A2982]/75 px-3 py-1 rounded-full border border-[#C8A2EE]/30">
                  {stage.shell}
                </span>
                <span className="text-white/65">{stage.day}</span>
              </div>

              <h3 className="pipeline-detail-animate display-md text-white mt-4">
                {stage.title}
              </h3>

              <p className="pipeline-detail-animate text-[0.98rem] leading-relaxed text-white/76 mt-3">
                {stage.summary}
              </p>

              <div className="pipeline-detail-animate mt-6 pt-5 border-t border-white/10">
                <div className="text-[0.82rem] font-medium text-white/55 mb-3">
                  Stage deliverables
                </div>
                <ul className="space-y-2.5">
                  {stage.outputs.map((out) => (
                    <li key={out} className="flex items-start gap-2.5 text-[0.93rem] text-white/88">
                      <Check className="w-4 h-4 text-[#C8A2EE] shrink-0 mt-0.5" />
                      <span>{out}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Dark terminal snippet */}
            <div className="pipeline-detail-animate mt-7 rounded-2xl bg-[#0D0714] text-white/90 border border-white/12 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 text-[0.75rem] text-white/55 font-mono-code">
                <span className="inline-flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-[#C8A2EE]" />
                  {stage.shell}&gt; illustrative sample
                </span>
                <button
                  type="button"
                  onClick={handleCopyCommands}
                  className="inline-flex items-center gap-1.5 text-white/75 hover:text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#9EE8B7]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-4 text-[0.79rem] sm:text-[0.83rem] leading-6 font-mono-code overflow-x-auto text-[#EADCF9]">
                <code>{stage.commands.join('\n')}</code>
              </pre>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <SiliconDieBlueprint
              stageIndex={activeIndex}
              className="w-full h-full flex flex-col justify-between border-white/14 shadow-[0_24px_60px_rgba(0,0,0,0.4)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
