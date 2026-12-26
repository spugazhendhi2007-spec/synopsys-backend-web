import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { CheckCircle2, CalendarPlus, Printer, ArrowLeft, Info } from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { downloadWorkshopIcs } from '../lib/calendar';
import { BrandMark } from './BrandMark';

export function RegistrationPass({ record }) {
  const passRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.pass-head', { y: 18, opacity: 0, duration: 0.45 })
          .from('.pass-card', { y: 26, scale: 0.975, opacity: 0, duration: 0.55 }, '-=0.22')
          .from('.pass-row', { y: 10, opacity: 0, duration: 0.35, stagger: 0.05 }, '-=0.25')
          .from('.pass-actions', { y: 12, opacity: 0, duration: 0.38 }, '-=0.18');
      });
      return () => mm.revert();
    },
    { scope: passRef }
  );

  return (
    <div ref={passRef} className="mx-auto max-w-2xl">
      <div className="pass-head text-center mb-8 no-print">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#F2ECF8] text-[#5A2982] mb-4">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h1 className="display-md text-[#14121B]">
          {record.isDemo ? 'Preview pass generated' : 'Registration received'}
        </h1>
        <p className="text-[0.98rem] text-[#4A4557] mt-2 max-w-lg mx-auto">
          {record.isDemo
            ? 'The Google Apps Script webhook URL is not connected yet, so this confirmation is a local preview only. Nothing was sent to Google Sheets.'
            : 'Your details and UPI reference are saved. The EE (VDT) team will verify your payment and confirm before 21 January 2027.'}
        </p>
      </div>

      {record.isDemo && (
        <div className="no-print mb-6 rounded-2xl border border-[#5A2982]/25 bg-[#F2ECF8]/75 px-4 py-3 text-[0.87rem] text-[#361751] flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#5A2982]" />
          <span>
            To store live registrations and payment screenshots, paste your deployed Apps Script URL into{' '}
            <span className="font-mono-code">src/data/workshop.js</span> (see <span className="font-mono-code">google-apps-script/README.md</span>).
          </span>
        </div>
      )}

      {/* Printable Digital Pass */}
      <article className="pass-card print-pass overflow-hidden rounded-[28px] bg-white border border-[#14121B]/12 shadow-[0_24px_60px_rgba(35,15,53,0.12)]">
        <div className="bg-[#180E25] text-white px-6 py-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark size={36} light />
            <div>
              <div className="text-[0.76rem] text-[#D4B6F7] font-medium">
                {WORKSHOP.brand.institutionShort} · {WORKSHOP.brand.departmentShort}
              </div>
              <div className="text-[1.15rem] font-semibold tracking-[-0.02em]">
                {WORKSHOP.brand.title}
              </div>
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-[0.72rem] text-white/60">Registration ID</div>
            <div className="font-mono-code text-[1.05rem] font-medium text-white tracking-[0.02em]">
              {record.regId}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="pass-row grid grid-cols-1 sm:grid-cols-2 gap-5 pb-5 border-b border-dashed border-[#14121B]/16">
            <div>
              <div className="text-[0.76rem] text-[#6A6479]">Participant</div>
              <div className="text-[1.05rem] font-semibold text-[#14121B] mt-0.5">{record.fullName}</div>
              <div className="text-[0.88rem] text-[#4A4557]">{record.email} · {record.phone}</div>
            </div>
            <div>
              <div className="text-[0.76rem] text-[#6A6479]">Category &amp; Organization</div>
              <div className="text-[1.02rem] font-medium text-[#14121B] mt-0.5">{record.category}</div>
              <div className="text-[0.88rem] text-[#4A4557]">
                {record.organization} · {record.roleDetail}
              </div>
            </div>
          </div>

          <div className="pass-row grid grid-cols-2 sm:grid-cols-3 gap-5 pb-5 border-b border-[#14121B]/10">
            <div>
              <div className="text-[0.76rem] text-[#6A6479]">Dates</div>
              <div className="text-[0.94rem] font-semibold text-[#14121B] mt-0.5">
                {WORKSHOP.event.datesDisplay}
              </div>
            </div>
            <div>
              <div className="text-[0.76rem] text-[#6A6479]">Tools</div>
              <div className="font-mono-code text-[0.88rem] font-medium text-[#5A2982] mt-0.5">
                dc_shell &amp; icc2_shell
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[0.76rem] text-[#6A6479]">Accommodation</div>
              <div className="text-[0.94rem] font-semibold text-[#14121B] mt-0.5">
                {record.needAccommodation === 'Yes' ? 'Yes (+₹500)' : 'No'}
              </div>
            </div>
          </div>

          <div className="pass-row flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[0.76rem] text-[#6A6479]">UPI Reference / UTR</div>
              <div className="font-mono-code text-[0.94rem] font-medium text-[#14121B] mt-0.5">
                {record.upiTransactionId}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[0.76rem] text-[#6A6479]">Total Paid</div>
              <div className="text-[1.45rem] font-semibold tracking-[-0.03em] text-[#5A2982] tabular-nums">
                {formatINR(record.totalFee)}
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Actions */}
      <div className="pass-actions no-print mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary-violet px-6 py-3 text-[0.92rem]"
        >
          <Printer className="w-4 h-4" />
          Print pass
        </button>
        <button
          type="button"
          onClick={() => downloadWorkshopIcs(record.regId)}
          className="btn-secondary-quiet px-5 py-3 text-[0.92rem]"
        >
          <CalendarPlus className="w-4 h-4" />
          Download .ics
        </button>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-4 py-3 text-[0.92rem] font-medium text-[#4A4557] hover:text-[#5A2982] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to workshop
        </Link>
      </div>
    </div>
  );
}
