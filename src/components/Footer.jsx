import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Mail } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { InstagramIcon, LinkedInIcon } from './SocialIcons';
import { WORKSHOP } from '../data/workshop';
import { INSTITUTION, openContactAction } from '../data/institution';

const FOOTER_LINKS = [
  { label: 'Overview', id: 'about' },
  { label: 'dc_shell & icc2_shell', id: 'pipeline' },
  { label: '2-Day Schedule', id: 'schedule' },
  { label: 'Venue (Tech Park)', id: 'venue' },
  { label: 'FAQs', id: 'faq' },
  { label: 'Contacts', id: 'contact' },
];

export function Footer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLink = (e, id) => {
    e.preventDefault();
    if (pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer data-header-tone="dark" className="no-print bg-[#140B21] text-white border-t border-white/10 pb-24 md:pb-0">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/12">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark size={34} light />
              <div>
                <div className="font-display text-[1rem] font-semibold tracking-[-0.02em]">
                  {WORKSHOP.brand.title}
                </div>
                <div className="text-[0.8rem] text-[#D8B8FA]">
                  {INSTITUTION.compactIdentity} · {WORKSHOP.event.datesDisplay}
                </div>
              </div>
            </div>
            <p className="text-[0.9rem] leading-relaxed text-white/75 max-w-sm">
              {INSTITUTION.department}<br />
              {INSTITUTION.name}<br />
              {INSTITUTION.addressSingleLine}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] text-white/80">
              <button
                type="button"
                onClick={() => openContactAction('email', INSTITUTION.emailEncoded)}
                aria-label="Email EE-VDT Lab Office"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                Email Lab Office
              </button>
              <a
                href={INSTITUTION.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-white transition-colors"
              >
                siet.ac.in
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-[0.76rem] text-white/50">
              Synopsys, Design Compiler (<span className="font-mono-code">dc_shell</span>), and IC Compiler II (<span className="font-mono-code">icc2_shell</span>) are trademarks of Synopsys, Inc. Listed for academic workshop identification.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="text-[0.82rem] font-medium text-white/55">Workshop &amp; Links</div>
            <ul className="space-y-2.5 text-[0.9rem] text-white/82">
              {FOOTER_LINKS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => handleLink(e, item.id)}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <div className="text-[0.82rem] font-medium text-white/55">Connect &amp; Register</div>
            <p className="text-[0.9rem] text-white/80 leading-relaxed">
              Two-day workshop fee is ₹1,000 per participant. Optional accommodation (₹500 per 24h) is requested in the form and arranged separately by volunteers.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-white text-[#230F35] hover:bg-[#F2ECF8] px-5 py-2.5 text-[0.9rem] font-semibold press-tactile transition-colors"
            >
              Register for workshop
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <div className="pt-2 flex flex-col gap-2.5 text-[0.84rem] text-white/82">
              <a
                href={INSTITUTION.social.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <InstagramIcon className="w-4 h-4 shrink-0" />
                <span>{INSTITUTION.social.instagramHandle}</span>
                <ExternalLink className="w-3 h-3 opacity-65" />
              </a>
              <a
                href={INSTITUTION.social.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <LinkedInIcon className="w-4 h-4 shrink-0" />
                <span>{INSTITUTION.social.linkedinLabel}</span>
                <ExternalLink className="w-3 h-3 opacity-65" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[0.8rem] text-white/55">
          <span>© 2027 {INSTITUTION.compactIdentity} · {INSTITUTION.name}, {INSTITUTION.city}</span>
          <span>{WORKSHOP.brand.edition} · {WORKSHOP.event.datesDisplay}</span>
        </div>
      </div>
    </footer>
  );
}
