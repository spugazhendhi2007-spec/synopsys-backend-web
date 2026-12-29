import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Clock, CalendarPlus, Printer, ArrowLeft, Info, BedDouble } from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { downloadWorkshopIcs } from '../lib/calendar';
import { formatDateTimeIST } from '../lib/accommodation';
import { BrandMark } from './BrandMark';

export function RegistrationPass({ record }) {
  const passRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.pass-head', { y: 16, duration: 0.42, clearProps: 'transform' })
          .from('.pass-card', { y: 20, scale: 0.985, duration: 0.48, clearProps: 'transform' }, '-=0.22')
          .from('.pass-actions', { y: 10, duration: 0.34, clearProps: 'transform' }, '-=0.18');
      });
      return () => mm.revert();
    },
    { scope: passRef }
  );

  return (
    <div ref={passRef} className="mx-auto max-w-2xl">
      <div className="pass-head text-center mb-7 no-print">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#F2ECF8] text-[#5A2982] mb-4">
          <Clock className="w-7 h-7" />
        </div>
        <h1 className="display-md text-[#120F1A]">
          Registration received · Verification pending
        </h1>
        <p className="text-[0.95rem] text-[#484256] mt-2 max-w-lg mx-auto leading-relaxed">
          Your form and UPI payment evidence were submitted. This acknowledgement is <strong>not</strong> a confirmed seat until our team verifies your payment against bank records.
        </p>
      </div>

      {record.isDemo && (
        <div className="no-print mb-5 rounded-2xl border border-[#5A2982]/25 bg-[#F2ECF8]/80 px-4 py-3 text-[0.84rem] text-[#361751] flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#5A2982]" />
          <span>
            <strong>Preview mode:</strong> Saved in this browser session so you can inspect it inside{' '}
            <Link to="/admin" className="underline font-semibold">/admin</Link>. Connect Supabase env vars for live persistence (see <span className="font-mono-code">supabase/README.md</span>).
          </span>
        </div>
      )}

      <article className="pass-card print-pass overflow-hidden rounded-[26px] bg-white border border-[#120F1A]/12 shadow-[0_22px_54px_rgba(35,15,53,0.12)]">
        <div className="bg-[#180E25] text-white px-5 py-5 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark size={34} light />
            <div>
              <div className="text-[0.74rem] text-[#D8B8FA] font-medium">
                {WORKSHOP.brand.institutionShort} · {WORKSHOP.brand.departmentShort}
              </div>
              <div className="font-display text-[1.1rem] sm:text-[1.18rem] font-semibold tracking-[-0.02em]">
                {WORKSHOP.brand.title}
              </div>
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-[0.72rem] text-white/60">Registration ID</div>
            <div className="font-mono-code text-[1rem] sm:text-[1.06rem] font-medium text-white">
              {record.regId}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FEF6E7] border border-[#E5B85B]/45 px-3.5 py-1.5 text-[0.78rem] font-semibold text-[#7A4F01]">
            <span className="h-2 w-2 rounded-full bg-[#D97706]" />
            Payment verification pending
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-dashed border-[#120F1A]/14">
            <div>
              <div className="text-[0.74rem] text-[#686178]">Participant</div>
              <div className="font-display text-[1.04rem] font-semibold text-[#120F1A] mt-0.5">{record.fullName}</div>
              <div className="text-[0.86rem] text-[#484256] break-all">{record.email}</div>
              <div className="text-[0.86rem] text-[#484256]">{record.phone}</div>
            </div>
            <div>
              <div className="text-[0.74rem] text-[#686178]">Category &amp; Organization</div>
              <div className="text-[1rem] font-medium text-[#120F1A] mt-0.5">{record.category}</div>
              <div className="text-[0.86rem] text-[#484256]">
                {record.organization} · {record.roleDetail}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-5 border-b border-[#120F1A]/10">
            <div>
              <div className="text-[0.74rem] text-[#686178]">Event Dates</div>
              <div className="text-[0.92rem] font-semibold text-[#120F1A] mt-0.5">
                {WORKSHOP.event.datesDisplay}
              </div>
            </div>
            <div>
              <div className="text-[0.74rem] text-[#686178]">Tools Covered</div>
              <div className="font-mono-code text-[0.85rem] font-medium text-[#5A2982] mt-0.5">
                dc_shell &amp; icc2_shell
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[0.74rem] text-[#686178]">Workshop Fee Submitted</div>
              <div className="font-display text-[1.2rem] font-semibold text-[#120F1A] tabular-nums mt-0.5">
                {formatINR(record.eventFeeInr || WORKSHOP.fees.base)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[0.74rem] text-[#686178]">UPI Reference / UTR</div>
              <div className="font-mono-code text-[0.92rem] font-medium text-[#120F1A] mt-0.5">
                {record.upiUtr}
              </div>
            </div>
            <span className="text-[0.76rem] text-[#5A5368]">
              Consent: {record.consentVersion || 'v1.0-2027'}
            </span>
          </div>

          {record.needAccommodation && (
            <div className="rounded-2xl bg-[#F6F1FC] border border-[#5A2982]/20 p-4 text-[0.86rem] leading-relaxed text-[#33184C]">
              <div className="flex items-center gap-2 font-semibold text-[#5A2982] mb-1.5">
                <BedDouble className="w-4 h-4 shrink-0" />
                Accommodation request received (separate — not confirmed yet)
              </div>
              <p>
                Planned stay: <strong>{formatDateTimeIST(record.accommodationCheckIn)}</strong> to{' '}
                <strong>{formatDateTimeIST(record.accommodationCheckOut)}</strong> (
                {record.accommodationPeriods} × 24h period{record.accommodationPeriods === 1 ? '' : 's'}, indicative{' '}
                <strong>{formatINR(record.accommodationEstimatedInr)}</strong>).
              </p>
              <p className="mt-1.5 text-[0.82rem] text-[#4A206D]">
                You did not pay for accommodation at checkout. Our accommodation volunteers will contact you separately to confirm availability and payment.
              </p>
            </div>
          )}
        </div>
      </article>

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
          className="inline-flex items-center gap-1.5 px-4 py-3 text-[0.92rem] font-medium text-[#484256] hover:text-[#5A2982] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to workshop
        </Link>
      </div>
    </div>
  );
}
