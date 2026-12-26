import { useState, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { WORKSHOP } from '../data/workshop';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const KIND_STYLE = {
  lab: { label: 'Hands-on Lab', cls: 'bg-[#5A2982] text-white' },
  talk: { label: 'Session', cls: 'bg-[#EFE8F7] text-[#3A1959]' },
  break: { label: 'Break', cls: 'bg-transparent text-[#686178] border border-[#120F1A]/14' },
  logistics: { label: 'Check-in', cls: 'bg-[#F0EFF4] text-[#484256]' },
};

export function ScheduleSection() {
  const [dayKey, setDayKey] = useState('day1');
  const sectionRef = useRef(null);
  const listRef = useRef(null);
  const traceRef = useRef(null);
  const current = WORKSHOP.schedule[dayKey];

  // Animate day switcher rows
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.schedule-row',
          { y: 12, opacity: 0.35 },
          { y: 0, opacity: 1, duration: 0.34, stagger: 0.04, ease: 'power3.out', overwrite: true }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [dayKey], scope: listRef }
  );

  // Scroll-scrubbed vertical silicon signal trace down the timeline
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!traceRef.current || !listRef.current) return;
        gsap.fromTo(
          traceRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: listRef.current,
              start: 'top 78%',
              end: 'bottom 58%',
              scrub: 0.4,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section id="schedule" ref={sectionRef} className="py-24 sm:py-32 bg-[#F7F6FA]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <h2 className="display-lg text-[#120F1A]">
              Two-day workshop schedule
            </h2>
            <p className="body-lead text-[#484256] mt-3">
              {WORKSHOP.event.timeRange} · Exact room slots are editable in{' '}
              <span className="font-mono-code text-[0.88em]">src/data/workshop.js</span>.
            </p>
          </div>

          <div
            data-refract
            data-bezel="12"
            data-scale="40"
            className="lg-surface self-start inline-flex items-center p-1.5 rounded-full gap-1"
            role="tablist"
            aria-label="Workshop day schedule"
          >
            {WORKSHOP.event.days.map((d) => {
              const selected = dayKey === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setDayKey(d.id)}
                  className={`font-display px-4 sm:px-5 py-2 rounded-full text-[0.88rem] font-semibold transition-all duration-200 press-tactile ${
                    selected
                      ? 'bg-[#5A2982] text-white shadow-[0_6px_18px_rgba(90,41,130,0.3)]'
                      : 'text-[#3A3348] hover:text-[#5A2982]'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active day header */}
        <div className="rounded-t-[26px] bg-white border border-[#120F1A]/10 px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div className="font-display text-[1.28rem] font-semibold tracking-[-0.025em] text-[#120F1A]">
            {current.theme}
          </div>
          <div className="text-[0.9rem] font-medium text-[#5A2982]">{current.date}</div>
        </div>

        {/* Session rows with scrubbed vertical trace */}
        <div ref={listRef} className="relative rounded-b-[26px] bg-white border-x border-b border-[#120F1A]/10 overflow-hidden">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-6 top-6 bottom-6 w-[2px] bg-[#120F1A]/8"
          >
            <div
              ref={traceRef}
              className="w-full h-full origin-top bg-gradient-to-b from-[#5A2982] via-[#8E52C7] to-[#5A2982]"
            />
          </div>

          <div className="divide-y divide-[#120F1A]/8">
            {current.sessions.map((session) => {
              const style = KIND_STYLE[session.kind] || KIND_STYLE.talk;
              return (
                <div
                  key={`${dayKey}-${session.time}`}
                  className="schedule-row group grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 px-6 sm:pl-14 sm:pr-8 py-5 sm:py-6 items-baseline hover:bg-[#FAF7FD] transition-colors"
                >
                  <div className="sm:col-span-3 font-mono-code text-[0.86rem] text-[#5A2982] font-semibold">
                    {session.time}
                  </div>
                  <div className="sm:col-span-7">
                    <div className="font-display text-[1.06rem] font-semibold tracking-[-0.02em] text-[#120F1A] group-hover:text-[#5A2982] transition-colors">
                      {session.title}
                    </div>
                    <p className="text-[0.93rem] text-[#484256] mt-1 leading-relaxed">
                      {session.detail}
                    </p>
                  </div>
                  <div className="sm:col-span-2 sm:text-right">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[0.75rem] font-medium whitespace-nowrap ${style.cls}`}>
                      {style.label}
                    </span>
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
