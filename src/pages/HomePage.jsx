import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  ArrowDown,
  Check,
  MapPin,
  Phone,
  Mail,
  Camera,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { INSTITUTION, openContactAction } from '../data/institution';
import { getPublicEventStatus } from '../lib/workshopApi';
import { InteractivePipeline } from '../components/InteractivePipeline';
import { ScheduleSection } from '../components/ScheduleSection';
import { FaqAccordion } from '../components/FaqAccordion';
import { RegistrationCountdown } from '../components/RegistrationCountdown';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const MARQUEE_ITEMS = [
  'dc_shell Synthesis',
  '21 & 22 January 2027',
  'icc2_shell Physical Design',
  'SIET Coimbatore · EE (VDT)',
  'Floorplan · Place · CTS · Route',
  '₹1,000 Workshop · Optional Stay',
];

const KEY_NUMERALS = [
  { value: '2', label: 'Intensive lab days', sub: '21 & 22 Jan 2027' },
  { value: '14h', label: 'Hands-on terminal time', sub: 'Live EDA workstations' },
  { value: '2', label: 'Core Synopsys shells', sub: 'dc_shell & icc2_shell' },
  { value: '₹1,000', label: 'Workshop fee', sub: 'Accommodation billed later' },
];

export function HomePage({ onScrollProgress }) {
  const pageRef = useRef(null);
  const [previewStay, setPreviewStay] = useState(false);
  const [eventStatus, setEventStatus] = useState(null);

  useEffect(() => {
    let alive = true;
    getPublicEventStatus()
      .then((data) => {
        if (alive) setEventStatus(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Scroll progress indicator mapped via gsap.utils.clamp
      const clampProgress = gsap.utils.clamp(0, 1);
      ScrollTrigger.create({
        trigger: pageRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          if (onScrollProgress) onScrollProgress(clampProgress(self.progress));
        },
      });

      mm.add(
        {
          isDesktop: '(min-width: 640px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions;
          if (reduceMotion) return;

          // 1. Crisp hero entrance (always legible — transform only)
          const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
          heroTl
            .from('.hero-title', { y: 20, duration: 0.56, clearProps: 'transform' })
            .from('.hero-copy', { y: 14, duration: 0.44, clearProps: 'transform' }, '-=0.38')
            .from('.hero-actions', { y: 12, duration: 0.38, clearProps: 'transform' }, '-=0.3')
            .from('.hero-fact', { y: 12, duration: 0.36, stagger: 0.05, clearProps: 'transform' }, '-=0.25');

          if (isDesktop) {
            heroTl.from('.hero-wafer-img', { scale: 1.07, x: 22, duration: 1.0, ease: 'power2.out' }, 0);
            // Scrubbed parallax on desktop full-bleed wafer only
            gsap.to('.hero-wafer-img', {
              yPercent: 12,
              scale: 1.04,
              ease: 'none',
              scrollTrigger: {
                trigger: '.hero-section',
                start: 'top top',
                end: 'bottom top',
                scrub: 0.8,
              },
            });
          } else {
            // Subtle crisp reveal for the dedicated mobile wafer frame
            heroTl.from('.hero-mobile-wafer', { y: 18, scale: 0.985, duration: 0.65, ease: 'power3.out', clearProps: 'transform' }, '-=0.28');
          }

          // 2. Scrubbed cinematic zoom/parallax (scale kept >= 1.08 so edges stay sealed on every screen)
          gsap.utils.toArray('.parallax-media').forEach((media) => {
            gsap.fromTo(
              media,
              { scale: 1.14, yPercent: -3 },
              {
                scale: 1.08,
                yPercent: 3,
                ease: 'none',
                scrollTrigger: {
                  trigger: media.parentElement,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.7,
                },
              }
            );
          });

          // 3. Crisp lift reveals for editorial blocks (high start threshold, never stuck invisible)
          gsap.utils.toArray('.reveal-group').forEach((group) => {
            const items = group.querySelectorAll('.reveal-item');
            if (!items.length) return;
            gsap.from(items, {
              y: 22,
              duration: 0.52,
              ease: 'power3.out',
              stagger: 0.05,
              clearProps: 'transform',
              scrollTrigger: {
                trigger: group,
                start: 'top 92%',
                once: true,
              },
            });
          });
        }
      );

      return () => mm.revert();
    },
    { scope: pageRef }
  );

  const scrollToPipeline = (e) => {
    e.preventDefault();
    document.getElementById('pipeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={pageRef} className="overflow-x-clip">
      {/* =================================================================
          SECTION 1: HERO OPENING (Silicon Wafer Macro + Space Grotesk Display)
         ================================================================= */}
      <section className="hero-section relative sm:min-h-[96vh] flex flex-col justify-between pt-28 sm:pt-32 pb-10 sm:pb-14 bg-[#F7F6FA] overflow-hidden">
        {/* Desktop full-bleed wafer backdrop (untouched PC composition) */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-0 pointer-events-none select-none overflow-hidden"
        >
          <img
            src={WORKSHOP.assets.heroWafer}
            alt=""
            className="hero-wafer-img w-full h-full object-cover object-[72%_center] lg:object-[78%_center] will-change-transform"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(92deg, rgba(247,246,250,0.97) 0%, rgba(247,246,250,0.91) 38%, rgba(247,246,250,0.3) 68%, rgba(247,246,250,0.04) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-28"
            style={{
              background: 'linear-gradient(to top, rgba(247,246,250,0.98), transparent)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 my-auto pt-4 sm:pt-8 pb-6 sm:pb-10">
          <div className="max-w-3xl">
            <h1 className="hero-title display-xl text-[#120F1A]">
              Synopsys Backend
              <br />
              Workshop<span className="text-[#5A2982]">.</span>
            </h1>

            <p className="hero-copy body-lead text-[#332E40] mt-5 sm:mt-6 max-w-[49ch]">
              Two intensive hands-on lab days hosted by{' '}
              <span className="font-semibold text-[#120F1A]">{WORKSHOP.brand.institutionShort} Coimbatore ({WORKSHOP.brand.departmentShort})</span>.
              Build synthesis and physical design fluency inside{' '}
              <span className="font-mono-code text-[#5A2982] font-semibold text-[0.94em]">dc_shell</span> and{' '}
              <span className="font-mono-code text-[#5A2982] font-semibold text-[0.94em]">icc2_shell</span> on{' '}
              {WORKSHOP.event.datesDisplay}.
            </p>

            <div className="hero-actions mt-7 sm:mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="btn-primary-violet px-6 sm:px-7 py-3.5 text-[0.94rem] sm:text-[0.96rem]"
              >
                {eventStatus && eventStatus.effectiveState !== 'open'
                  ? 'Check registration status'
                  : 'Register for workshop'}
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <a
                href="#pipeline"
                onClick={scrollToPipeline}
                className="btn-secondary-quiet px-5 sm:px-6 py-3.5 text-[0.93rem] sm:text-[0.95rem]"
              >
                Explore 2-day flow
                <ArrowDown className="w-4 h-4" />
              </a>
            </div>

            {eventStatus && (
              <div className="hero-fact mt-8 sm:mt-9 pt-6 border-t border-[#120F1A]/10 max-w-md">
                <RegistrationCountdown status={eventStatus} />
              </div>
            )}
          </div>

          {/* Dedicated un-washed mobile wafer showcase (zero text over photo, full circular wafer framed) */}
          <div className="sm:hidden hero-mobile-wafer mt-8 rounded-[22px] overflow-hidden border border-[#120F1A]/10 bg-[#ECEAF2] shadow-[0_18px_42px_rgba(35,15,53,0.12)]">
            <img
              src={WORKSHOP.assets.heroWafer}
              alt="Circular silicon wafer catching subtle royal violet lithography reflections"
              className="w-full aspect-[4/3] object-cover object-[86%_center] block"
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5 pt-6 border-t border-[#120F1A]/12">
            {WORKSHOP.heroStats.map((stat) => (
              <div key={stat.label} className="hero-fact">
                <div className="text-[0.78rem] text-[#5A5368] font-medium">{stat.label}</div>
                <div
                  className={`mt-1 text-[1rem] sm:text-[1.1rem] font-semibold tracking-[-0.02em] text-[#120F1A] ${
                    stat.value.includes('shell')
                      ? 'font-mono-code text-[0.9rem] sm:text-[0.96rem] text-[#5A2982]'
                      : 'font-display'
                  }`}
                >
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 2: KINETIC OBSIDIAN MARQUEE RIBBON (seamless 2-half loop, never pauses on hover)
         ================================================================= */}
      <div
        aria-hidden="true"
        data-header-tone="dark"
        className="bg-[#140B21] text-white/90 border-y border-white/10 py-4 overflow-hidden select-none"
      >
        <div className="marquee-track">
          {[0, 1].map((half) => (
            <div key={half} className="flex shrink-0 items-center gap-10 pr-10">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                <span
                  key={`${half}-${item}-${idx}`}
                  className="inline-flex items-center gap-10 font-display text-[0.95rem] sm:text-[1.02rem] font-medium tracking-[-0.015em] whitespace-nowrap"
                >
                  <span>{item}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B484E8]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* =================================================================
          SECTION 3: ABOUT & BIG ARCHITECTURAL NUMERALS
         ================================================================= */}
      <section id="about" className="reveal-group py-24 sm:py-32 bg-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-6">
              <h2 className="reveal-item display-lg text-[#120F1A]">
                {WORKSHOP.about.heading}
              </h2>
              <p className="reveal-item body-lead text-[#484256] mt-6 max-w-[52ch]">
                {WORKSHOP.about.lead}
              </p>
            </div>

            <div className="lg:col-span-6 divide-y divide-[#120F1A]/10 border-t border-b border-[#120F1A]/10">
              {WORKSHOP.about.points.map((pt) => (
                <div key={pt.title} className="reveal-item py-6 sm:py-7">
                  <h3 className="font-display text-[1.22rem] font-semibold tracking-[-0.025em] text-[#120F1A]">
                    {pt.title}
                  </h3>
                  <p className="text-[0.96rem] leading-relaxed text-[#484256] mt-2">
                    {pt.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bold numeral strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mt-16 pt-12 border-t border-[#120F1A]/10">
            {KEY_NUMERALS.map((stat) => (
              <div key={stat.label} className="reveal-item">
                <div className="stat-numeral text-[#5A2982]">{stat.value}</div>
                <div className="font-display text-[0.98rem] font-semibold text-[#120F1A] mt-2.5">
                  {stat.label}
                </div>
                <div className="text-[0.84rem] text-[#686178] mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>

          {/* 4-Step Participation Pathway (Blueprint §4.3) */}
          <div className="mt-16 pt-12 border-t border-[#120F1A]/10">
            <h3 className="reveal-item font-display text-[1.28rem] sm:text-[1.4rem] font-semibold tracking-[-0.025em] text-[#120F1A] mb-7">
              How participation works
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {WORKSHOP.pathway.map((item) => (
                <div
                  key={item.step}
                  className="reveal-item rounded-2xl border border-[#120F1A]/10 bg-[#FAF9FC] p-5"
                >
                  <div className="font-mono-code text-[0.76rem] font-semibold text-[#5A2982]">
                    Step {item.step}
                  </div>
                  <div className="font-display text-[1.02rem] font-semibold text-[#120F1A] mt-2">
                    {item.title}
                  </div>
                  <p className="text-[0.86rem] leading-relaxed text-[#484256] mt-1.5">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 4: FULL-BLEED SILICON DIE MACRO SHOWCASE (backend-die.jpg)
         ================================================================= */}
      <section data-header-tone="dark" className="relative bg-[#0F0818] text-white overflow-hidden">
        <div className="relative h-[430px] sm:h-[68vh] sm:min-h-[420px] sm:max-h-[680px] overflow-hidden">
          <img
            src={WORKSHOP.assets.backendDie}
            alt="Macro overhead view of a silicon microprocessor die showing routing grids and memory blocks"
            className="parallax-media w-full h-full object-cover object-center will-change-transform"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(15,8,24,0.34) 0%, rgba(15,8,24,0.16) 42%, rgba(15,8,24,0.94) 100%)',
            }}
          />

          <div className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-6xl px-5 sm:px-8 pb-8 sm:pb-14">
            <div className="max-w-2xl">
              <div className="font-mono-code text-[0.8rem] text-[#D8B8FA] mb-3">
                rtl → gate netlist → floorplan → cts → routed die
              </div>
              <h2 className="display-md sm:text-[2.6rem] text-white leading-[1.08]">
                Every command shapes physical silicon.
              </h2>
              <p className="text-[0.98rem] sm:text-[1.04rem] text-white/78 mt-3 max-w-[54ch] leading-relaxed">
                See how timing budgets authored in <span className="font-mono-code text-[#EBD9FF]">dc_shell</span> directly drive placement density, clock skew, and metal congestion inside <span className="font-mono-code text-[#EBD9FF]">icc2_shell</span>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 5: IMMERSIVE DARK PIPELINE (dc_shell -> icc2_shell)
         ================================================================= */}
      <InteractivePipeline />

      {/* =================================================================
          SECTION 6: LEARNING OUTCOMES (Crisp editorial grid)
         ================================================================= */}
      <section className="reveal-group py-24 sm:py-30 bg-white border-b border-[#120F1A]/8">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl mb-14">
            <h2 className="reveal-item display-lg text-[#120F1A]">
              What you leave knowing how to run
            </h2>
            <p className="reveal-item body-lead text-[#484256] mt-4">
              Every outcome maps directly to real commands and QoR checks performed across Day 1 and Day 2.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {WORKSHOP.outcomes.map((outcome) => (
              <div
                key={outcome.title}
                className="reveal-item card-lift rounded-[24px] bg-[#FAF9FC] border border-[#120F1A]/10 p-7 sm:p-8"
              >
                <div className="h-1 w-10 rounded-full bg-[#5A2982] mb-6" />
                <h3 className="font-display text-[1.28rem] font-semibold tracking-[-0.025em] text-[#120F1A]">
                  {outcome.title}
                </h3>
                <p className="text-[0.96rem] leading-relaxed text-[#484256] mt-3 max-w-[48ch]">
                  {outcome.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 7: DETAILED 2-DAY SCHEDULE WITH SCROLL TRACE
         ================================================================= */}
      <ScheduleSection />

      {/* =================================================================
          SECTION 8: LAB & HARDWARE PHOTOGRAPHY GALLERY
         ================================================================= */}
      <section className="reveal-group py-20 sm:py-28 bg-white border-y border-[#120F1A]/8">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <h2 className="reveal-item display-lg text-[#120F1A]">
                Built for serious lab work
              </h2>
              <p className="reveal-item body-lead text-[#484256] mt-3">
                Dedicated workstations, guided Tcl manuals, and uninterrupted implementation time.
              </p>
            </div>
            <span className="reveal-item font-mono-code text-[0.78rem] text-[#686178]">
              SIET lab &amp; workshop visuals
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* SIET EE-VDT VLSI Lab Photo */}
            <div
              className={`lg:col-span-7 reveal-item relative rounded-[26px] overflow-hidden aspect-[16/10] ${
                WORKSHOP.assets.labPhotoUrl
                  ? 'border border-[#120F1A]/10 bg-[#140B21]'
                  : 'border border-dashed border-[#5A2982]/35 bg-[#F6F2FB] flex flex-col items-center justify-center p-6 text-center'
              }`}
            >
              {WORKSHOP.assets.labPhotoUrl ? (
                <>
                  <img
                    src={WORKSHOP.assets.labPhotoUrl}
                    alt="SIET EE-VDT VLSI Design and EDA Lab workstations"
                    className="parallax-media w-full h-full object-cover object-center will-change-transform"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 p-4 sm:p-6 pt-12"
                    style={{ background: 'linear-gradient(to top, rgba(15,8,24,0.88) 0%, rgba(15,8,24,0.35) 60%, transparent 100%)' }}
                  >
                    <div className="font-display text-white text-[1.02rem] sm:text-[1.08rem] font-semibold">
                      SIET EE-VDT VLSI Lab
                    </div>
                    <div className="text-white/80 text-[0.82rem] sm:text-[0.85rem] mt-0.5">
                      No personal Synopsys license required on your laptop.
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div aria-hidden="true" className="absolute inset-0 silicon-grid-light opacity-80 pointer-events-none" />
                  <div className="relative z-10 flex flex-col items-center max-w-sm">
                    <div className="h-14 w-14 rounded-2xl bg-white border border-[#5A2982]/22 shadow-[0_8px_22px_rgba(90,41,130,0.08)] flex items-center justify-center text-[#5A2982] mb-4">
                      <Camera className="w-6 h-6" strokeWidth={1.7} />
                    </div>
                    <div className="font-display text-[1.12rem] sm:text-[1.2rem] font-semibold text-[#120F1A]">
                      VLSI Lab Photo · Placeholder
                    </div>
                    <p className="text-[0.86rem] text-[#524B61] mt-1.5 leading-relaxed">
                      Add the official {INSTITUTION.compactIdentity} lab photograph at{' '}
                      <span className="font-mono-code text-[#5A2982] text-[0.82rem]">public/assets/lab-photo.jpg</span>{' '}
                      and link it in <span className="font-mono-code text-[0.82rem]">src/data/workshop.js</span>.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-5 reveal-item relative rounded-[26px] overflow-hidden border border-[#120F1A]/10 aspect-[16/10] lg:aspect-auto bg-[#140B21]">
              <img
                src={WORKSHOP.assets.siliconDetail}
                alt="Macro stack of 300mm silicon wafers with violet and obsidian light reflections"
                className="parallax-media w-full h-full object-cover object-center will-change-transform"
              />
              <div
                className="absolute inset-x-0 bottom-0 p-4 sm:p-6 pt-12"
                style={{ background: 'linear-gradient(to top, rgba(15,8,24,0.9) 0%, rgba(15,8,24,0.38) 60%, transparent 100%)' }}
              >
                <div className="font-display text-white text-[1.02rem] sm:text-[1.08rem] font-semibold">
                  Backend signoff mindset
                </div>
                <div className="text-white/80 text-[0.82rem] sm:text-[0.85rem] mt-0.5">
                  From library checks and SDC constraints to clean routed blocks.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 9: SPEAKERS & MENTORS
         ================================================================= */}
      <section id="speakers" className="reveal-group py-24 sm:py-30 bg-[#F7F6FA]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-xl mb-12 sm:mb-14">
            <h2 className="reveal-item display-lg text-[#120F1A]">
              Mentors &amp; lab leads
            </h2>
            <p className="reveal-item body-lead text-[#484256] mt-3">
              Placeholder profiles — replace names and drop portraits into{' '}
              <span className="font-mono-code text-[0.88em]">public/assets/</span> via{' '}
              <span className="font-mono-code text-[0.88em]">src/data/workshop.js</span>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {WORKSHOP.speakers.map((speaker) => (
              <article
                key={speaker.name}
                className="reveal-item card-lift rounded-[26px] bg-white border border-[#120F1A]/10 overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] w-full bg-gradient-to-br from-[#230F35] via-[#3B185A] to-[#5A2982] flex items-center justify-center relative overflow-hidden">
                  <div aria-hidden="true" className="absolute inset-0 silicon-grid-subtle opacity-70 pointer-events-none" />
                  {speaker.photoUrl ? (
                    <img
                      src={speaker.photoUrl}
                      alt={speaker.name}
                      className="relative z-10 w-full h-full object-cover"
                    />
                  ) : (
                    <div className="relative z-10 flex flex-col items-center text-center">
                      <div className="font-display h-16 w-16 rounded-2xl bg-white/15 border border-white/30 text-white flex items-center justify-center text-[1.25rem] font-semibold tracking-[-0.02em] shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
                        {speaker.initials}
                      </div>
                      <span className="text-[0.75rem] text-white/80 mt-3 font-medium">
                        Portrait slot · TBD
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-display text-[1.18rem] font-semibold tracking-[-0.02em] text-[#120F1A]">
                    {speaker.name}
                  </h3>
                  <div className="text-[0.9rem] text-[#5A2982] font-medium mt-1">
                    {speaker.role}
                  </div>
                  <div className="text-[0.88rem] text-[#484256] mt-0.5">{speaker.org}</div>
                  <div className="text-[0.84rem] text-[#686178] mt-auto pt-4 border-t border-[#120F1A]/8">
                    Focus: {speaker.focus}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 10: ELIGIBILITY, INTERACTIVE FEE PANEL & PERKS
         ================================================================= */}
      <section id="fees" className="reveal-group py-24 sm:py-32 bg-white border-t border-[#120F1A]/8">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-7">
              <h2 className="reveal-item display-lg text-[#120F1A]">
                Open to students, faculty, and industry teams
              </h2>
              <div className="mt-8 divide-y divide-[#120F1A]/10 border-t border-b border-[#120F1A]/10">
                {WORKSHOP.eligibility.map((row) => (
                  <div key={row.group} className="reveal-item grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 py-5">
                    <div className="sm:col-span-4 font-display font-semibold text-[#120F1A] text-[1.04rem]">
                      {row.group}
                    </div>
                    <div className="sm:col-span-8 text-[0.94rem] leading-relaxed text-[#484256]">
                      {row.detail}
                    </div>
                  </div>
                ))}
              </div>

              <div className="reveal-item mt-9">
                <div className="font-display text-[0.92rem] font-semibold text-[#120F1A] mb-4">
                  Included with registration
                </div>
                <ul className="space-y-3">
                  {WORKSHOP.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-3 text-[0.95rem] text-[#332E40]">
                      <Check className="w-4 h-4 text-[#5A2982] shrink-0 mt-1" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-5 reveal-item">
              <div className="rounded-[28px] overflow-hidden bg-white border border-[#120F1A]/12 shadow-[0_24px_60px_rgba(35,15,53,0.1)]">
                <div className="h-1.5 bg-gradient-to-r from-[#3B185A] via-[#5A2982] to-[#9158C7]" />
                <div className="p-7 sm:p-9">
                  <div className="text-[0.84rem] font-medium text-[#5A2982]">
                    Two-day workshop · 21–22 Jan 2027
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-display text-[3.1rem] sm:text-[3.5rem] font-semibold tracking-[-0.045em] leading-none text-[#120F1A] tabular-nums">
                      {formatINR(WORKSHOP.fees.base)}
                    </span>
                    <span className="text-[0.92rem] text-[#5A5368]">per person</span>
                  </div>
                  <p className="text-[0.85rem] text-[#484256] mt-3 leading-relaxed">
                    {WORKSHOP.fees.note}
                  </p>

                  <div className="mt-6 pt-5 border-t border-[#120F1A]/10">
                    <label className="flex items-start gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={previewStay}
                        onChange={(e) => setPreviewStay(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#5A2982] rounded"
                      />
                      <span className="text-[0.88rem] text-[#211C2C] leading-snug">
                        <strong className="font-semibold">I need optional accommodation</strong>
                        <span className="block text-[0.8rem] text-[#5A5368] mt-1">
                          ₹500 per person per 24 hours from check-in. <strong>Not added to checkout</strong> — volunteers will contact you separately for payment.
                        </span>
                      </span>
                    </label>
                  </div>

                  <div className="mt-6 space-y-2 text-[0.88rem] text-[#332E40] pb-6 border-b border-[#120F1A]/10">
                    <div className="flex justify-between">
                      <span>Workshop fee (paid now)</span>
                      <span className="tabular-nums font-semibold text-[#120F1A]">{formatINR(WORKSHOP.fees.base)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Accommodation</span>
                      <span className="font-medium text-[#5A2982]">
                        {previewStay ? 'Requested (pay later)' : 'Not requested'}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={previewStay ? '/register?accommodation=yes' : '/register'}
                    className="btn-primary-violet w-full mt-6 py-3.5 text-[0.95rem]"
                  >
                    Continue to registration
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <p className="text-[0.78rem] text-[#686178] text-center mt-3">
                    Pay {formatINR(WORKSHOP.fees.base)} via UPI QR + UTR &amp; screenshot upload
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 11: VENUE & TRAVEL — REAL SRI SHAKTHI TECH PARK PHOTO
         ================================================================= */}
      <section id="venue" className="reveal-group py-20 sm:py-28 bg-[#F7F6FA]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div data-header-tone="dark" className="reveal-item rounded-[32px] obsidian-atmosphere text-white overflow-hidden border border-white/10 shadow-[0_28px_70px_rgba(20,10,36,0.22)]">
            {/* Panoramic Sri Shakthi Tech Park Venue Photo — full roof signage uncropped on desktop & mobile */}
            <div className="relative aspect-[16/10] sm:aspect-[16/8.2] w-full overflow-hidden bg-[#230F35]">
              <img
                src={WORKSHOP.assets.techParkVenue}
                alt="Aerial view of Sri Shakthi Tech Park at SIET Coimbatore, the workshop venue building"
                className="w-full h-full object-cover object-[50%_28%]"
              />
              <div
                className="absolute inset-x-0 bottom-0 p-5 sm:p-8 pt-16"
                style={{ background: 'linear-gradient(to top, rgba(15,8,24,0.92) 0%, rgba(15,8,24,0.34) 58%, transparent 100%)' }}
              >
                <div className="inline-flex items-center gap-2 text-[0.8rem] sm:text-[0.84rem] text-[#E6D0FF] font-medium">
                  <MapPin className="w-4 h-4" />
                  Official Venue Building
                </div>
                <div className="font-display text-white text-[1.45rem] sm:text-[2.1rem] font-semibold tracking-[-0.03em] leading-tight mt-1">
                  Sri Shakthi Tech Park
                </div>
                <div className="text-white/82 text-[0.86rem] sm:text-[0.94rem] mt-0.5">
                  {WORKSHOP.event.venueName}
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h2 className="display-md text-white leading-[1.14]">
                  {INSTITUTION.name}
                </h2>
                <address className="not-italic text-[0.92rem] text-white/72 leading-relaxed">
                  {INSTITUTION.addressLines.map((line) => (
                    <span key={line} className="block">{line}</span>
                  ))}
                </address>
                <p className="text-[0.85rem] text-white/62 leading-relaxed">
                  {WORKSHOP.event.mapEmbedNote}
                </p>

                <div className="pt-2 flex flex-wrap gap-3">
                  <a
                    href={INSTITUTION.contactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#230F35] hover:bg-[#EFE8F7] px-5 py-2.5 text-[0.86rem] font-semibold transition-colors"
                  >
                    Directions &amp; contact
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={INSTITUTION.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/8 hover:bg-white/15 text-white px-5 py-2.5 text-[0.86rem] font-medium transition-colors"
                  >
                    siet.ac.in
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/12 lg:pl-10">
                {WORKSHOP.travel.map((item) => (
                  <div key={item.from}>
                    <div className="font-display text-[0.9rem] font-semibold text-white leading-snug">{item.from}</div>
                    <p className="text-[0.8rem] text-white/68 mt-1.5 leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 12: FAQS
         ================================================================= */}
      <section id="faq" className="reveal-group py-24 sm:py-30 bg-white border-t border-[#120F1A]/8">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="mb-12">
            <h2 className="reveal-item display-lg text-[#120F1A]">
              Frequently asked questions
            </h2>
            <p className="reveal-item body-lead text-[#484256] mt-3">
              Clear answers about tools, fees, accommodation, and payment verification.
            </p>
          </div>
          <div className="reveal-item">
            <FaqAccordion items={WORKSHOP.faqs} />
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 13: DRAMATIC CLOSING BANNER + CONTACTS
         ================================================================= */}
      <section data-header-tone="dark" className="relative py-24 sm:py-32 bg-[#0F0818] text-white overflow-hidden">
        <img
          src={WORKSHOP.assets.siliconDetail}
          alt=""
          aria-hidden="true"
          className="parallax-media absolute inset-0 w-full h-full object-cover opacity-35 will-change-transform"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(120deg, rgba(15,8,24,0.92) 0%, rgba(54,23,81,0.78) 55%, rgba(15,8,24,0.92) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 text-center">
          <h2 className="display-xl text-white max-w-3xl mx-auto">
            Step into real Synopsys backend flows.
          </h2>
          <p className="body-lead text-white/78 mt-6 max-w-xl mx-auto">
            21 &amp; 22 January 2027 · {WORKSHOP.brand.institutionShort} Coimbatore. ₹1,000 workshop fee. Optional accommodation (₹500 / 24h) is arranged separately by volunteers.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-white text-[#230F35] hover:bg-[#EFE8F7] px-8 py-4 text-[0.98rem] font-semibold press-tactile transition-all shadow-[0_14px_38px_rgba(0,0,0,0.34)]"
            >
              Register for workshop
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 14: PRIVACY-PROTECTED COORDINATOR DIRECTORY (Icon-only actions, no scraped numbers/emails)
         ================================================================= */}
      <section id="contact" className="reveal-group py-20 sm:py-24 bg-[#F7F6FA] border-t border-[#120F1A]/8">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="reveal-item display-md text-[#120F1A]">
                Organizing contacts
              </h2>
              <p className="reveal-item text-[0.94rem] text-[#484256] mt-1.5">
                Tap an icon below to reach the team directly. Raw contact details are hidden from automated scrapers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openContactAction('email', INSTITUTION.emailEncoded)}
              aria-label="Email EE-VDT Lab Office"
              className="reveal-item inline-flex items-center gap-2 rounded-full bg-white border border-[#120F1A]/12 px-4 py-2.5 text-[0.86rem] font-semibold text-[#5A2982] hover:bg-[#F2ECF8] transition-colors self-start press-tactile"
            >
              <Mail className="w-4 h-4" />
              Email Lab Office
            </button>
          </div>

          {/* Faculty / Staff Coordinators — EMAIL ICON ONLY */}
          <div className="reveal-item">
            <h3 className="text-[0.84rem] font-semibold text-[#5A2982] mb-4">
              Faculty conveners &amp; coordinators
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {INSTITUTION.facultyCoordinators.map((f) => (
                <div key={f.name} className="rounded-2xl bg-white border border-[#120F1A]/10 p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-display text-[1rem] font-semibold text-[#120F1A] truncate">{f.name}</div>
                    <div className="text-[0.78rem] text-[#5A5368] mt-0.5 truncate">{f.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openContactAction('email', f.emailEncoded)}
                    aria-label={`Email ${f.name}`}
                    title="Send email"
                    className="h-10 w-10 shrink-0 rounded-full bg-[#F6F1FC] hover:bg-[#5A2982] text-[#5A2982] hover:text-white border border-[#5A2982]/18 flex items-center justify-center transition-colors press-tactile focus-visible:outline-2 focus-visible:outline-[#5A2982]"
                  >
                    <Mail className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Student Coordinators — 3 ICONS ONLY (Email, WhatsApp, Call) */}
          <div className="reveal-item">
            <h3 className="text-[0.84rem] font-semibold text-[#5A2982] mb-4">
              Student coordinators
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {INSTITUTION.studentCoordinators.map((s) => (
                <div key={s.name} className="rounded-2xl bg-white border border-[#120F1A]/10 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="font-display text-[0.98rem] font-semibold text-[#120F1A]">{s.name}</div>
                    <div className="text-[0.78rem] text-[#5A5368] mt-0.5">{s.role}</div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openContactAction('email', s.emailEncoded)}
                      aria-label={`Email ${s.name}`}
                      title="Send email"
                      className="h-10 w-10 rounded-full bg-[#F6F1FC] hover:bg-[#5A2982] text-[#5A2982] hover:text-white border border-[#5A2982]/18 flex items-center justify-center transition-colors press-tactile focus-visible:outline-2 focus-visible:outline-[#5A2982]"
                    >
                      <Mail className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openContactAction('whatsapp', s.whatsappEncoded)}
                      aria-label={`Message ${s.name} on WhatsApp`}
                      title="WhatsApp message"
                      className="h-10 w-10 rounded-full bg-[#ECFDF3] hover:bg-[#067647] text-[#067647] hover:text-white border border-[#067647]/20 flex items-center justify-center transition-colors press-tactile focus-visible:outline-2 focus-visible:outline-[#067647]"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openContactAction('phone', s.phoneEncoded)}
                      aria-label={`Call ${s.name}`}
                      title="Phone call"
                      className="h-10 w-10 rounded-full bg-[#F4F3F7] hover:bg-[#120F1A] text-[#120F1A] hover:text-white border border-[#120F1A]/15 flex items-center justify-center transition-colors press-tactile focus-visible:outline-2 focus-visible:outline-[#120F1A]"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[0.76rem] text-[#686178]">
            Edit coordinator names and encoded contacts inside <span className="font-mono-code">src/data/institution.js</span> before final publishing.
          </p>
        </div>
      </section>
    </div>
  );
}
