import { useState, useRef, useEffect, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { WORKSHOP } from '../data/workshop';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const KIND_STYLE = {
  lab: {
    label: 'Hands-on Lab',
    cls: 'bg-[#5A2982] text-white shadow-[0_4px_12px_rgba(90,41,130,0.22)]',
    dot: 'bg-[#5A2982] ring-4 ring-[#5A2982]/20',
  },
  talk: {
    label: 'Session',
    cls: 'bg-[#5A2982]/12 text-[#431D66] border border-[#5A2982]/24',
    dot: 'bg-[#7C3CB3] ring-4 ring-[#7C3CB3]/18',
  },
  break: {
    label: 'Break',
    cls: 'bg-white text-[#686178] border border-[#120F1A]/14',
    dot: 'bg-white border-2 border-[#5A2982]/30',
  },
  logistics: {
    label: 'Check-in',
    cls: 'bg-[#F0EFF4] text-[#484256] border border-[#120F1A]/10',
    dot: 'bg-[#9F88B8] ring-4 ring-[#5A2982]/10',
  },
};

export function ScheduleSection() {
  const [dayKey, setDayKey] = useState('day1');
  const [hoveredDay, setHoveredDay] = useState(null);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const sectionRef = useRef(null);
  const listRef = useRef(null);
  const traceRef = useRef(null);
  const trackRef = useRef(null);
  const btnRefs = useRef({});
  const current = WORKSHOP.schedule[dayKey];

  const targetDay = hoveredDay && btnRefs.current[hoveredDay] ? hoveredDay : dayKey;

  const measurePill = useCallback((id) => {
    const el = btnRefs.current[id];
    const track = trackRef.current;
    if (!el || !track || el.offsetWidth === 0) return;
    setPillStyle({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, []);

  // Fluid sliding capsule pill matching Navbar mechanics
  useEffect(() => {
    measurePill(targetDay);
  }, [targetDay, measurePill]);

  useEffect(() => {
    const onResize = () => measurePill(targetDay);
    window.addEventListener('resize', onResize, { passive: true });
    const track = trackRef.current;
    let ro;
    if (track && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measurePill(targetDay));
      ro.observe(track);
    }
    const t = window.setTimeout(() => measurePill(targetDay), 120);
    return () => {
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
      window.clearTimeout(t);
    };
  }, [targetDay, measurePill]);

  // Animate day switcher rows smoothly & refresh scroll trace bounds
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.schedule-row',
          { y: 12, opacity: 0.35 },
          { y: 0, opacity: 1, duration: 0.34, stagger: 0.035, ease: 'power3.out', overwrite: true }
        );
      });
      ScrollTrigger.refresh();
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
              start: 'top 82%',
              end: 'bottom 76%',
              scrub: 0.35,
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
              Day 1 recaps the frontend flow (<span className="font-mono-code text-[0.88em] text-[#5A2982]">VCS</span>, <span className="font-mono-code text-[0.88em] text-[#5A2982]">Verdi</span>, <span className="font-mono-code text-[0.88em] text-[#5A2982]">dc_shell</span>); Day 2 runs physical design in <span className="font-mono-code text-[0.88em] text-[#5A2982]">icc2_shell</span>.
            </p>
          </div>

          {/* Fluid sliding Day 1 / Day 2 pill — exact same spring slide as Header */}
          <div
            data-refract
            data-chromatic="false"
            data-blur="0"
            data-bezel="12"
            data-scale="22"
            className="lg-header-clear self-start inline-flex items-center p-1.5 rounded-full"
            role="tablist"
            aria-label="Workshop day schedule"
          >
            <div
              ref={trackRef}
              onPointerLeave={() => setHoveredDay(null)}
              className="relative flex items-center"
            >
              {pillStyle.ready && (
                <span
                  aria-hidden="true"
                  className="slide-pill-violet"
                  style={{
                    width: `${pillStyle.width}px`,
                    transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                  }}
                />
              )}
              {WORKSHOP.event.days.map((d) => {
                const isHighlighted = targetDay === d.id;
                return (
                  <button
                    key={d.id}
                    ref={(el) => {
                      btnRefs.current[d.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={dayKey === d.id}
                    onPointerEnter={() => setHoveredDay(d.id)}
                    onFocus={() => setHoveredDay(d.id)}
                    onBlur={(e) => {
                      if (!trackRef.current?.contains(e.relatedTarget)) {
                        setHoveredDay(null);
                      }
                    }}
                    onClick={() => {
                      setDayKey(d.id);
                      setHoveredDay(null);
                    }}
                    className={`relative z-10 font-display px-4 sm:px-5 py-2 rounded-full text-[0.88rem] font-semibold transition-colors duration-200 press-tactile whitespace-nowrap ${
                      isHighlighted ? 'text-white' : 'text-[#3A3348] hover:text-[#120F1A]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active day header */}
        <div className="rounded-t-[26px] bg-white border border-[#120F1A]/10 px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="font-mono-code text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[#5A2982] mb-1">
              {dayKey === 'day1' ? 'Day 01' : 'Day 02'}{current.summary ? ` · ${current.summary}` : ''}
            </div>
            <div className="font-display text-[1.28rem] sm:text-[1.36rem] font-semibold tracking-[-0.025em] text-[#120F1A]">
              {current.theme}
            </div>
          </div>
          <div className="self-start sm:self-center inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#F6F1FC] border border-[#5A2982]/14 text-[0.84rem] font-semibold text-[#5A2982] whitespace-nowrap">
            {current.date}
          </div>
        </div>

        {/* Session rows with z-indexed scroll-scrubbed vertical trace (dots sit cleanly above trace) */}
        <div ref={listRef} className="relative rounded-b-[26px] bg-white border-x border-b border-[#120F1A]/10 overflow-hidden shadow-[0_12px_36px_rgba(35,15,53,0.04)]">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute z-10 pointer-events-none left-6 top-7 bottom-7 w-[2px] bg-[#5A2982]/16"
          >
            <div
              ref={traceRef}
              className="w-full h-full origin-top bg-gradient-to-b from-[#5A2982] via-[#8E52C7] to-[#5A2982]"
            />
          </div>

          <div className="divide-y divide-[#120F1A]/8">
            {current.sessions.map((session) => {
              const style = KIND_STYLE[session.kind] || KIND_STYLE.talk;
              const isBreak = session.kind === 'break';
              return (
                <div
                  key={`${dayKey}-${session.time}`}
                  className={`schedule-row group relative grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-6 px-6 sm:pl-14 sm:pr-8 items-start transition-colors ${
                    isBreak
                      ? 'py-3.5 sm:py-4 bg-[#FAF9FC]/75 hover:bg-[#F3EFF8]/70'
                      : 'py-5 sm:py-6 hover:bg-[#5A2982]/[0.04]'
                  }`}
                >
                  {/* Signal node dot locked onto the vertical trace (above z-10 line) */}
                  <span
                    aria-hidden="true"
                    className={`hidden sm:block absolute z-20 rounded-full transition-transform duration-200 group-hover:scale-125 ${
                      isBreak ? 'left-[20px] top-1/2 -translate-y-1/2 w-2.5 h-2.5' : 'left-[19px] top-[1.82rem] w-3 h-3'
                    } ${style.dot}`}
                  />

                  <div className="sm:col-span-3 flex flex-row sm:flex-col items-center sm:items-start gap-2 sm:gap-1.5">
                    <div className={`font-mono-code text-[0.86rem] tabular-nums font-semibold ${isBreak ? 'text-[#686178]' : 'text-[#5A2982]'}`}>
                      {session.time}
                    </div>
                    {(session.sessionCode || session.duration) && (
                      <div className="flex items-center gap-1.5 text-[0.72rem] font-medium text-[#686178]">
                        {session.sessionCode && (
                          <span className="font-mono-code uppercase tracking-[0.04em] bg-[#F4EEFA] border border-[#5A2982]/16 text-[#5A2982] font-semibold px-1.5 py-0.5 rounded-md">
                            {session.sessionCode}
                          </span>
                        )}
                        {session.duration && <span>{session.duration}</span>}
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-7">
                    <div
                      className={`font-display tracking-[-0.02em] transition-colors ${
                        isBreak
                          ? 'text-[0.96rem] font-medium text-[#4E475D]'
                          : 'text-[1.08rem] font-semibold text-[#120F1A] group-hover:text-[#5A2982]'
                      }`}
                    >
                      {session.title}
                    </div>
                    <p className={`mt-1 leading-relaxed ${isBreak ? 'text-[0.85rem] text-[#686178]' : 'text-[0.92rem] text-[#484256]'}`}>
                      {session.detail}
                    </p>
                  </div>

                  <div className="sm:col-span-2 sm:text-right sm:pt-0.5">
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
