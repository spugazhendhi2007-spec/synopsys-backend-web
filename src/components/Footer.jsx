import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { WORKSHOP } from '../data/workshop';

const FOOTER_LINKS = [
  { label: 'Overview', id: 'about' },
  { label: 'dc_shell & icc2_shell', id: 'pipeline' },
  { label: '2-Day Schedule', id: 'schedule' },
  { label: 'Venue & Travel', id: 'venue' },
  { label: 'FAQs', id: 'faq' },
];

export function Footer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLink = (e, id) => {
    e.preventDefault();
    if (pathname === '/register') {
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
                <div className="text-[0.98rem] font-semibold tracking-[-0.015em]">
                  {WORKSHOP.brand.title}
                </div>
                <div className="text-[0.8rem] text-white/65">
                  {WORKSHOP.event.datesDisplay}
                </div>
              </div>
            </div>
            <p className="text-[0.92rem] leading-relaxed text-white/70 max-w-sm">
              {WORKSHOP.brand.department}, {WORKSHOP.brand.institution}, {WORKSHOP.brand.city}.
            </p>
            <p className="text-[0.78rem] text-white/50">
              Synopsys, Design Compiler (<span className="font-mono-code">dc_shell</span>), and IC Compiler II (<span className="font-mono-code">icc2_shell</span>) are trademarks of Synopsys, Inc. Listed for academic workshop identification.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="text-[0.82rem] font-medium text-white/55">Workshop</div>
            <ul className="space-y-2.5 text-[0.92rem] text-white/80">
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
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <div className="text-[0.82rem] font-medium text-white/55">Ready to join?</div>
            <p className="text-[0.94rem] text-white/80 leading-relaxed">
              Two-day workshop fee is ₹1,000 per participant. Optional accommodation (₹500 per 24h) is requested in the form and arranged separately by volunteers.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-white text-[#230F35] hover:bg-[#F2ECF8] px-5 py-2.5 text-[0.9rem] font-semibold press-tactile transition-colors"
              >
                Register for workshop
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/admin"
                className="inline-flex items-center px-3.5 py-2 text-[0.84rem] text-white/65 hover:text-white transition-colors"
              >
                Admin portal
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[0.82rem] text-white/55">
          <span>© 2027 {WORKSHOP.brand.institutionShort} · Dept. of {WORKSHOP.brand.departmentShort}</span>
          <span>Event dates: {WORKSHOP.event.datesDisplay} · Sample fields editable in src/data/workshop.js</span>
        </div>
      </div>
    </footer>
  );
}
