import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';

export function StickyRegisterBar() {
  const { pathname } = useLocation();
  if (pathname === '/register' || pathname === '/privacy-policy' || pathname.startsWith('/admin')) return null;

  return (
    <div className="no-print md:hidden fixed bottom-4 left-4 right-4 z-40 pointer-events-none">
      <div
        data-refract
        data-bezel="14"
        data-scale="28"
        className="lg-surface pointer-events-auto flex items-center justify-between gap-3 rounded-full pl-5 pr-2 py-2"
      >
        <div className="min-w-0">
          <div className="text-[0.82rem] font-semibold text-[#14121B] whitespace-nowrap">
            21–22 Jan · {formatINR(WORKSHOP.fees.base)}
          </div>
          <div className="text-[0.72rem] text-[#554E63] whitespace-nowrap">
            2-day workshop · Stay optional
          </div>
        </div>
        <Link
          to="/register"
          className="btn-primary-violet shrink-0 px-4 py-2.5 text-[0.86rem]"
        >
          Register
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
