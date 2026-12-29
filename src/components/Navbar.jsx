import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, ArrowLeft } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { InstagramIcon, LinkedInIcon } from './SocialIcons';
import { WORKSHOP } from '../data/workshop';
import { INSTITUTION } from '../data/institution';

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
  const popoverRef = useRef(null);
  const lockSpyUntilRef = useRef(0);

  const location = useLocation();
  const navigate = useNavigate();
  const isSubPage = location.pathname === '/register' || location.pathname === '/privacy-policy';

  const targetPillId = hoveredId && linkRefs.current[hoveredId] ? hoveredId : activeId;

  const measurePill = useCallback((id) => {
    const el = linkRefs.current[id];
    const track = trackRef.current;
    if (!el || !track || el.offsetWidth === 0) return;
    setPillStyle({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    });
  }, []);

  // Slide glass pill smoothly whenever target changes (never collapses to 0 width)
  useEffect(() => {
    if (isSubPage) return;
    measurePill(targetPillId);
  }, [targetPillId, isSubPage, measurePill]);

  // Keep glass pill aligned on resize, font load, and track layout changes
  useEffect(() => {
    if (isSubPage) return undefined;
    const onResize = () => measurePill(targetPillId);
    window.addEventListener('resize', onResize, { passive: true });
    const track = trackRef.current;
    let ro;
    if (track && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measurePill(targetPillId));
      ro.observe(track);
    }
    const t1 = window.setTimeout(() => measurePill(targetPillId), 120);
    const t2 = window.setTimeout(() => measurePill(targetPillId), 450);
    return () => {
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isSubPage, targetPillId, measurePill]);

  // Adaptive light/dark tone + scroll-spy so the glass pill persists on the active section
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

      if (Date.now() > lockSpyUntilRef.current) {
        const spyLine = window.innerHeight * 0.34;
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

    const releaseSpyLock = () => {
      lockSpyUntilRef.current = 0;
    };

    updateHeaderState();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('wheel', releaseSpyLock, { passive: true });
    window.addEventListener('touchstart', releaseSpyLock, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('wheel', releaseSpyLock);
      window.removeEventListener('touchstart', releaseSpyLock);
    };
  }, [isSubPage, location.pathname]);

  // Close mobile popover on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Scroll-lock & automatic close when user tries to scroll with mobile menu open
  // (page never scrolls behind the open popover; first scroll/swipe closes it cleanly)
  useEffect(() => {
    if (!menuOpen) return undefined;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    let touchStartY = 0;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onWheel = (e) => {
      e.preventDefault();
      setMenuOpen(false);
    };
    const onTouchStart = (e) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e) => {
      const currentY = e.touches[0]?.clientY ?? touchStartY;
      if (Math.abs(currentY - touchStartY) > 6) {
        e.preventDefault();
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [menuOpen]);

  // Trigger Chromium SDF refraction recalculation right after the 5 floating pills mount
  useEffect(() => {
    if (!menuOpen || !popoverRef.current) return undefined;
    const raf = window.requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('lg:refresh'));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [menuOpen]);

  const handleAnchorClick = (e, item) => {
    e.preventDefault();
    setMenuOpen(false);
    setActiveId(item.id);
    setHoveredId(null);
    lockSpyUntilRef.current = Date.now() + 1300;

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
      {/* Transparent tap-outside closer (zero blur, zero tint — page stays 100% sharp) */}
      {!isSubPage && menuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className="md:hidden fixed inset-0 z-0 bg-transparent pointer-events-auto"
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
        {/* Top short clear Liquid Glass header bar (always compact — never turns into a giant box) */}
        <nav
          aria-label="Primary navigation"
          data-refract
          data-chromatic="false"
          data-blur="0"
          data-saturate="150"
          data-bezel="16"
          data-scale="22"
          className={`${
            overDark ? 'lg-header-clear-dark' : 'lg-header-clear'
          } flex items-center justify-between gap-3 rounded-full px-3 py-2 sm:px-4 transition-[background,color,box-shadow] duration-200 ${
            scrolled && !overDark ? 'shadow-[0_14px_38px_rgba(25,13,42,0.1)]' : ''
          }`}
        >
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
                    onBlur={(e) => {
                      if (!trackRef.current?.contains(e.relatedTarget)) {
                        setHoveredId(null);
                      }
                    }}
                    onClick={(e) => handleAnchorClick(e, link)}
                    className={`relative z-10 px-4 py-2 text-[0.89rem] font-medium rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      overDark
                        ? isHighlighted
                          ? 'text-white focus-visible:outline-white'
                          : 'text-white/80 hover:text-white focus-visible:outline-white'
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
                  aria-controls="mobile-nav-popover"
                  className={`md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full press-tactile focus-visible:outline-2 transition-colors ${
                    overDark
                      ? 'text-white hover:bg-white/14 focus-visible:outline-white'
                      : 'text-[#14121B] hover:bg-black/6 focus-visible:outline-[#5A2982]'
                  }`}
                >
                  {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>
        </nav>

        {/* Mobile separate floating magnifying crystal-glass pills — NO outer box, staggered unfold + social pills */}
        {!isSubPage && menuOpen && (
          <div
            ref={popoverRef}
            id="mobile-nav-popover"
            role="menu"
            aria-label="Workshop sections"
            className="md:hidden mt-3 flex flex-col items-end gap-2 pr-0.5 pointer-events-none"
          >
            {NAV_LINKS.map((link, idx) => {
              const isSelected = activeId === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  role="menuitem"
                  aria-current={isSelected ? 'location' : undefined}
                  onClick={(e) => handleAnchorClick(e, link)}
                  data-refract
                  data-chromatic="false"
                  data-blur="0"
                  data-saturate="155"
                  data-bezel="14"
                  data-scale="20"
                  style={{ animationDelay: `${idx * 42}ms` }}
                  className={`pointer-events-auto lg-float-pill-enter min-w-[148px] px-5 py-2.5 text-[0.95rem] rounded-full press-tactile flex items-center justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    overDark
                      ? isSelected
                        ? 'lg-chip-clear-dark is-active text-white font-semibold focus-visible:outline-white'
                        : 'lg-chip-clear-dark text-white font-medium focus-visible:outline-white'
                      : isSelected
                      ? 'lg-chip-clear is-active text-[#120F1A] font-semibold focus-visible:outline-[#5A2982]'
                      : 'lg-chip-clear text-[#120F1A] font-medium focus-visible:outline-[#5A2982]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${overDark ? 'bg-white' : 'bg-[#5A2982]'}`}
                    />
                  )}
                </a>
              );
            })}

            {/* Official Instagram & LinkedIn circular crystal-glass pills */}
            <div className="flex items-center gap-2 mt-0.5 pointer-events-none">
              <a
                href={INSTITUTION.social.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram ${INSTITUTION.social.instagramHandle}`}
                data-refract
                data-chromatic="false"
                data-blur="0"
                data-saturate="155"
                data-bezel="12"
                data-scale="18"
                style={{ animationDelay: `${NAV_LINKS.length * 42}ms` }}
                className={`pointer-events-auto lg-float-pill-enter h-11 w-11 rounded-full flex items-center justify-center press-tactile focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  overDark
                    ? 'lg-chip-clear-dark text-white focus-visible:outline-white'
                    : 'lg-chip-clear text-[#120F1A] focus-visible:outline-[#5A2982]'
                }`}
              >
                <InstagramIcon className="w-[18px] h-[18px]" />
              </a>
              <a
                href={INSTITUTION.social.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`LinkedIn ${INSTITUTION.social.linkedinLabel}`}
                data-refract
                data-chromatic="false"
                data-blur="0"
                data-saturate="155"
                data-bezel="12"
                data-scale="18"
                style={{ animationDelay: `${(NAV_LINKS.length + 1) * 42}ms` }}
                className={`pointer-events-auto lg-float-pill-enter h-11 w-11 rounded-full flex items-center justify-center press-tactile focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  overDark
                    ? 'lg-chip-clear-dark text-white focus-visible:outline-white'
                    : 'lg-chip-clear text-[#120F1A] focus-visible:outline-[#5A2982]'
                }`}
              >
                <LinkedInIcon className="w-[18px] h-[18px]" />
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
