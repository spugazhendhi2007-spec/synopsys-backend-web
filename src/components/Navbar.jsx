import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, ArrowLeft } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { WORKSHOP } from '../data/workshop';

const NAV_LINKS = [
  { label: 'Overview', href: '#about' },
  { label: 'Pipeline', href: '#pipeline' },
  { label: 'Schedule', href: '#schedule' },
  { label: 'Venue', href: '#venue' },
  { label: 'FAQ', href: '#faq' },
];

export function Navbar({ scrollProgress = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overDark, setOverDark] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isSubPage = location.pathname === '/register' || location.pathname === '/privacy-policy';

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

  const handleAnchorClick = (e, href) => {
    e.preventDefault();
    setMenuOpen(false);
    const id = href.replace('#', '');
    if (isSubPage) {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4 pointer-events-none">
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

      <div className="mx-auto max-w-6xl pointer-events-auto">
        <nav
          aria-label="Primary navigation"
          data-refract
          data-chromatic="false"
          data-blur="0"
          data-saturate="150"
          data-bezel="16"
          data-scale="28"
          className={`${
            overDark ? 'lg-header-clear-dark' : 'lg-header-clear'
          } flex items-center justify-between gap-3 rounded-full px-3 py-2 sm:px-4 transition-colors duration-200 ${
            scrolled && !overDark ? 'shadow-[0_14px_38px_rgba(25,13,42,0.1)]' : ''
          }`}
        >
          {/* Brand */}
          <Link
            to="/"
            onClick={() => {
              if (!isSubPage) window.scrollTo({ top: 0, behavior: 'smooth' });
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

          {/* Desktop links (plain items on shared glass — no glass on glass) */}
          {!isSubPage && (
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className={`px-3.5 py-2 text-[0.9rem] font-medium rounded-full transition-colors duration-150 focus-visible:outline-2 ${
                    overDark
                      ? 'text-white/92 hover:text-white hover:bg-white/10 focus-visible:outline-white'
                      : 'text-[#211C2C] hover:text-[#5A2982] hover:bg-black/[0.04] focus-visible:outline-[#5A2982]'
                  }`}
                >
                  {link.label}
                </a>
              ))}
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
        </nav>

        {/* Mobile Dropdown Sheet (solid high-contrast panel for readability) */}
        {!isSubPage && menuOpen && (
          <div
            className="md:hidden mt-2 rounded-3xl bg-white/98 border border-[#14121B]/12 shadow-[0_20px_50px_rgba(20,12,34,0.16)] p-2"
            role="dialog"
            aria-label="Mobile menu"
          >
            <div className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className="px-4 py-3 text-[0.98rem] font-medium text-[#14121B] hover:bg-[#F2ECF8] hover:text-[#5A2982] rounded-2xl transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-1 pt-2 border-t border-[#14121B]/8 px-2 pb-1">
                <Link
                  to="/register"
                  className="btn-primary-violet w-full py-3 text-[0.95rem]"
                >
                  Register for workshop
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
