import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, ArrowLeft } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { WORKSHOP } from '../data/workshop';

const NAV_LINKS = [
  { label: 'Overview', href: '#about', id: 'about' },
  { label: 'Pipeline', href: '#pipeline', id: 'pipeline' },
  { label: 'Schedule', href: '#schedule', id: 'schedule' },
  { label: 'Venue', href: '#venue', id: 'venue' },
  { label: 'FAQ', href: '#faq', id: 'faq' },
];

export function Navbar({ scrollProgress = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overDark, setOverDark] = useState(false);
  const [activeId, setActiveId] = useState('about');
  const [hoveredId, setHoveredId] = useState(null);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const linkRefs = useRef({});
  const trackRef = useRef(null);
  const lockSpyUntilRef = useRef(0);

  const location = useLocation();
  const navigate = useNavigate();
  const isSubPage = location.pathname === '/register' || location.pathname === '/privacy-policy';

  const targetPillId = hoveredId || activeId;

  const measurePill = useCallback((id) => {
    const el = linkRefs.current[id];
    const track = trackRef.current;
    if (!el || !track) return;
    setPillStyle({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    });
  }, []);

  // Slide glass pill smoothly whenever activeId or hoveredId changes
  useEffect(() => {
    if (isSubPage) return;
    measurePill(targetPillId);
  }, [targetPillId, isSubPage, measurePill]);

  // Keep glass pill aligned on viewport resize / font load
  useEffect(() => {
    if (isSubPage) return undefined;
    const onResize = () => measurePill(targetPillId);
    window.addEventListener('resize', onResize, { passive: true });
    const t = window.setTimeout(() => measurePill(targetPillId), 120);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(t);
    };
  }, [isSubPage, targetPillId, measurePill]);

  // Adaptive light/dark tone + scroll-spy so the glass pill stays on the current section
  useEffect(() => {
    let rafId = 0;

    const updateHeaderState = () => {
      rafId = 0;
      setScrolled(window.scrollY > 28);

      if (isSubPage) {
        setOverDark(false);
        return;
      }

      const probeY = 44;
      const darkSections = document.querySelectorAll('[data-header-tone="dark"]');
      let isDarkBehind = false;
      for (const section of darkSections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          isDarkBehind = true;
          break;
        }
      }
      setOverDark(isDarkBehind);

      // Update active section on manual scroll (paused briefly while clicking a nav link)
      if (Date.now() > lockSpyUntilRef.current) {
        const spyLine = window.innerHeight * 0.32;
        let current = NAV_LINKS[0].id;
        for (const item of NAV_LINKS) {
          const sec = document.getElementById(item.id);
          if (!sec) continue;
          const rect = sec.getBoundingClientRect();
          if (rect.top <= spyLine) {
            current = item.id;
          }
        }
        setActiveId(current);
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateHeaderState);
    };

    updateHeaderState();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [isSubPage, location.pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Close mobile expandable header with Escape key
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleAnchorClick = (e, item) => {
    e.preventDefault();
    setMenuOpen(false);
    setActiveId(item.id);
    setHoveredId(null);
    lockSpyUntilRef.current = Date.now() + 900;

    if (isSubPage) {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(item.id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      return;
    }
    const el = document.getElementById(item.id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4 pointer-events-none">
      {/* Subtle tap-to-close scrim behind expanded mobile header so crystal-clear glass stays effortless to read */}
      {!isSubPage && (
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className={`md:hidden fixed inset-0 z-0 transition-opacity duration-250 ${
            overDark ? 'nav-mobile-scrim-dark' : 'nav-mobile-scrim'
          } ${menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        />
      )}

      {/* Scroll progress hairline along viewport top edge */}
      {!isSubPage && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none origin-left bg-[#5A2982]"
          style={{
            transform: `scaleX(${Math.min(1, Math.max(0, scrollProgress))})`,
            opacity: scrolled ? 0.9 : 0,
            transition: 'opacity 220ms ease',
          }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-6xl pointer-events-auto">
        <nav
          aria-label="Primary navigation"
          data-refract
          data-chromatic="false"
          data-blur="0"
          data-saturate="150"
          data-bezel={menuOpen ? '14' : '16'}
          data-scale={menuOpen ? '10' : '22'}
          className={`${
            overDark ? 'lg-header-clear-dark' : 'lg-header-clear'
          } rounded-[30px] px-3 py-2 sm:px-4 transition-[background,color,box-shadow] duration-200 ${
            scrolled && !overDark ? 'shadow-[0_14px_38px_rgba(25,13,42,0.1)]' : ''
          }`}
        >
          {/* Persistent top bar row */}
          <div className="flex items-center justify-between gap-3">
            {/* Brand */}
            <Link
              to="/"
              onClick={() => {
                setMenuOpen(false);
                if (!isSubPage) {
                  setActiveId('about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 focus-visible:outline-2 focus-visible:outline-[#5A2982] focus-visible:outline-offset-2"
            >
              <BrandMark size={28} light={overDark} />
              <div className="flex flex-col leading-none">
                <span
                  className={`font-display whitespace-nowrap text-[0.9rem] font-semibold tracking-[-0.025em] transition-colors duration-200 ${
                    overDark ? 'text-white' : 'text-[#120F1A]'
                  }`}
                >
                  {WORKSHOP.brand.institutionShort}
                  <span className="hidden min-[380px]:inline"> · {WORKSHOP.brand.departmentShort}</span>
                </span>
                <span
                  className={`whitespace-nowrap text-[0.72rem] tracking-[0.005em] mt-0.5 hidden sm:block transition-colors duration-200 ${
                    overDark ? 'text-white/75' : 'text-[#4E475D]'
                  }`}
                >
                  {WORKSHOP.brand.shortTitle}
                </span>
              </div>
            </Link>

            {/* Desktop links with persistent sliding Apple Liquid Glass capsule pill */}
            {!isSubPage && (
              <div
                ref={trackRef}
                onPointerLeave={() => setHoveredId(null)}
                className="hidden md:flex items-center relative"
              >
                {pillStyle.ready && (
                  <span
                    aria-hidden="true"
                    className={`nav-glass-pill ${overDark ? 'is-dark' : ''}`}
                    style={{
                      width: `${pillStyle.width}px`,
                      transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                    }}
                  />
                )}
                {NAV_LINKS.map((link) => {
                  const isSelected = activeId === link.id;
                  const isHighlighted = targetPillId === link.id;
                  return (
                    <a
                      key={link.href}
                      ref={(el) => {
                        linkRefs.current[link.id] = el;
                      }}
                      href={link.href}
                      aria-current={isSelected ? 'location' : undefined}
                      onPointerEnter={() => setHoveredId(link.id)}
                      onFocus={() => setHoveredId(link.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={(e) => handleAnchorClick(e, link)}
                      className={`relative z-10 px-4 py-2 text-[0.89rem] font-medium rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        overDark
                          ? isHighlighted
                            ? 'text-white focus-visible:outline-white'
                            : 'text-white/78 hover:text-white focus-visible:outline-white'
                          : isHighlighted
                          ? 'text-[#120F1A] font-semibold focus-visible:outline-[#5A2982]'
                          : 'text-[#393347] hover:text-[#120F1A] focus-visible:outline-[#5A2982]'
                      }`}
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            )}

            {/* Action cluster */}
            <div className="flex items-center gap-2">
              {isSubPage ? (
                <Link
                  to="/"
                  className="btn-secondary-quiet inline-flex items-center gap-1.5 px-4 py-2 text-[0.86rem] sm:px-5 sm:py-2 sm:text-[0.9rem]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to workshop</span>
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="btn-primary-violet px-4 py-2 text-[0.86rem] sm:px-5 sm:py-2.5 sm:text-[0.9rem]"
                  >
                    <span>Register</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-nav-panel"
                    className={`md:hidden inline-flex h-11 w-11 items-center justify-center rounded-full press-tactile focus-visible:outline-2 transition-colors ${
                      overDark
                        ? 'text-white hover:bg-white/12 focus-visible:outline-white'
                        : 'text-[#14121B] hover:bg-black/5 focus-visible:outline-[#5A2982]'
                    }`}
                  >
                    {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mobile expandable crystal-clear Liquid Glass section (single unified surface) */}
          {!isSubPage && (
            <div
              id="mobile-nav-panel"
              data-open={menuOpen ? 'true' : 'false'}
              aria-hidden={!menuOpen}
              className="md:hidden nav-expand-body"
            >
              <div className="nav-expand-inner">
                <div
                  className={`mt-2.5 pt-2.5 pb-1.5 px-0.5 border-t ${
                    overDark ? 'border-white/18' : 'border-[#120F1A]/12'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    {NAV_LINKS.map((link) => {
                      const isSelected = activeId === link.id;
                      return (
                        <a
                          key={link.href}
                          href={link.href}
                          tabIndex={menuOpen ? 0 : -1}
                          aria-current={isSelected ? 'location' : undefined}
                          onClick={(e) => handleAnchorClick(e, link)}
                          className={`px-4 py-3 text-[0.98rem] rounded-2xl transition-colors press-tactile flex items-center justify-between focus-visible:outline-2 focus-visible:outline-offset-1 ${
                            overDark
                              ? isSelected
                                ? 'nav-mobile-active-dark text-white font-semibold focus-visible:outline-white'
                                : 'text-white/92 font-medium hover:bg-white/10 focus-visible:outline-white'
                              : isSelected
                              ? 'nav-mobile-active text-[#120F1A] font-semibold focus-visible:outline-[#5A2982]'
                              : 'text-[#1B1626] font-medium hover:bg-white/35 focus-visible:outline-[#5A2982]'
                          }`}
                        >
                          <span>{link.label}</span>
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${overDark ? 'bg-white' : 'bg-[#5A2982]'}`}
                            />
                          )}
                        </a>
                      );
                    })}
                  </div>
                  <div
                    className={`mt-2.5 pt-2.5 border-t ${
                      overDark ? 'border-white/16' : 'border-[#120F1A]/10'
                    }`}
                  >
                    <Link
                      to="/register"
                      tabIndex={menuOpen ? 0 : -1}
                      onClick={() => setMenuOpen(false)}
                      className="btn-primary-violet w-full py-3 text-[0.95rem]"
                    >
                      Register for workshop
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
