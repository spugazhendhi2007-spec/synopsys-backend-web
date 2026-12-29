import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Clock,
  CalendarPlus,
  Printer,
  ArrowLeft,
  Info,
  BedDouble,
  Copy,
  Check,
  MailCheck,
  BadgeCheck,
  ShieldCheck,
} from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { downloadWorkshopIcs } from '../lib/calendar';
import { formatDateTimeIST } from '../lib/accommodation';
import { BrandMark } from './BrandMark';

export function RegistrationPass({ record }) {
  const passRef = useRef(null);
  const [copiedId, setCopiedId] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.pass-head', { y: 14, duration: 0.38, clearProps: 'transform' })
          .from('.pass-card', { y: 18, scale: 0.985, duration: 0.44, clearProps: 'transform' }, '-=0.2')
          .from('.pass-actions', { y: 10, duration: 0.3, clearProps: 'transform' }, '-=0.16');
      });
      return () => mm.revert();
    },
    { scope: passRef }
  );

  const handleCopyRegId = async () => {
    try {
      await navigator.clipboard.writeText(record.regId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      setCopiedId(false);
    }
  };

  return (
    <div ref={passRef} className="mx-auto max-w-2xl">
      {/* Calm, Honest Header */}
      <div className="pass-head text-center mb-6 sm:mb-8 no-print">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FEF6E7] border border-[#E5B85B]/50 px-3.5 py-1.5 text-[0.78rem] font-semibold text-[#8A5600] mb-4">
          <Clock className="w-3.5 h-3.5" />
          Payment verification pending
        </div>
        <h1 className="font-display text-[1.75rem] sm:text-[2.2rem] font-semibold tracking-[-0.03em] leading-[1.1] text-[#120F1A]">
          Registration submitted
        </h1>
        <p className="text-[0.94rem] text-[#524B60] mt-2.5 max-w-lg mx-auto leading-relaxed">
          Save your Registration ID below. Your seat is confirmed only after our team verifies your UPI payment against bank records.
        </p>
      </div>

      {record.isDemo && (
        <div className="no-print mb-5 rounded-2xl border border-[#5A2982]/25 bg-[#F2ECF8]/80 px-4 py-3 text-[0.82rem] text-[#361751] flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#5A2982]" />
          <span>
            <strong>Preview mode:</strong> Saved in this browser session only. Connect Supabase env vars for live persistence.
          </span>
        </div>
      )}

      {/* Clean Two-Section Receipt Ticket */}
      <article className="pass-card print-pass overflow-hidden rounded-[28px] bg-white border border-[#120F1A]/10 shadow-[0_24px_60px_rgba(32,14,50,0.1)]">
        {/* Top Dark-Violet Silicon Pass Band */}
        <div className="relative bg-gradient-to-br from-[#160C22] via-[#26113D] to-[#3B185A] text-white px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <BrandMark size={36} light />
              <div className="min-w-0">
                <div className="text-[0.72rem] text-[#D8B8FA] font-medium tracking-[0.01em] truncate">
                  {WORKSHOP.brand.institutionShort} · {WORKSHOP.brand.departmentShort}
                </div>
                <div className="font-display text-[1.12rem] sm:text-[1.24rem] font-semibold tracking-[-0.02em] leading-tight">
                  {WORKSHOP.brand.title}
                </div>
                <div className="text-[0.78rem] text-white/70 mt-0.5">
                  {WORKSHOP.event.datesDisplay} · {WORKSHOP.event.venueName}
                </div>
              </div>
            </div>
          </div>

          {/* Registration ID Strip with Copy Button */}
          <div className="mt-6 rounded-2xl bg-white/[0.08] border border-white/[0.14] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[0.68rem] uppercase tracking-[0.08em] text-[#D8B8FA] font-medium">
                Registration ID
              </div>
              <div className="font-mono-code text-[1.2rem] sm:text-[1.35rem] font-semibold text-white tracking-[0.02em] mt-0.5">
                {record.regId}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyRegId}
              className="no-print inline-flex items-center gap-1.5 rounded-full bg-white text-[#1E1030] hover:bg-[#F2ECF8] px-3.5 py-2 text-[0.78rem] font-semibold transition-colors press-tactile"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-[#067647]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId ? 'Copied' : 'Copy ID'}
            </button>
          </div>
        </div>

        {/* Receipt Cutout Divider */}
        <div className="relative h-0 border-t border-dashed border-[#120F1A]/15 no-print">
          <span className="hidden sm:block absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#F7F6FA] border border-[#120F1A]/10" />
          <span className="hidden sm:block absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#F7F6FA] border border-[#120F1A]/10" />
        </div>

        {/* Structured Details Body */}
        <div className="p-5 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1">
              <div className="text-[0.72rem] font-medium text-[#706980]">Participant</div>
              <div className="font-display text-[1.08rem] font-semibold text-[#120F1A]">
                {record.fullName}
              </div>
              <div className="text-[0.84rem] text-[#484256] break-all">{record.email}</div>
              <div className="text-[0.84rem] text-[#484256] font-mono-code">+91 {record.phone}</div>
            </div>

            <div className="space-y-1">
              <div className="text-[0.72rem] font-medium text-[#706980]">Category &amp; Organization</div>
              <div className="text-[0.98rem] font-semibold text-[#120F1A]">{record.category}</div>
              <div className="text-[0.84rem] text-[#484256]">{record.organization}</div>
              <div className="text-[0.82rem] text-[#686178]">{record.roleDetail}</div>
            </div>
          </div>

          {/* Payment Snapshot Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[#F8F6FB] border border-[#120F1A]/8 p-4">
            <div>
              <div className="text-[0.72rem] text-[#706980]">Fee Submitted</div>
              <div className="font-display text-[1.22rem] font-semibold text-[#120F1A] tabular-nums mt-0.5">
                {formatINR(record.eventFeeInr || WORKSHOP.fees.base)}
              </div>
            </div>
            <div>
              <div className="text-[0.72rem] text-[#706980]">UPI UTR / Ref No.</div>
              <div className="font-mono-code text-[0.92rem] font-semibold text-[#5A2982] mt-1">
                {record.upiUtr}
              </div>
            </div>
            <div>
              <div className="text-[0.72rem] text-[#706980]">Tools Covered</div>
              <div className="font-mono-code text-[0.82rem] font-medium text-[#120F1A] mt-1">
                dc_shell · icc2_shell
              </div>
            </div>
          </div>

          {record.needAccommodation && (
            <div className="rounded-2xl bg-[#F6F1FC] border border-[#5A2982]/20 p-4 text-[0.84rem] leading-relaxed text-[#33184C]">
              <div className="flex items-center gap-2 font-semibold text-[#5A2982] mb-1">
                <BedDouble className="w-4 h-4 shrink-0" />
                Accommodation requested (separate · pay later)
              </div>
              <p>
                <strong>{formatDateTimeIST(record.accommodationCheckIn)}</strong> to{' '}
                <strong>{formatDateTimeIST(record.accommodationCheckOut)}</strong> ·{' '}
                {record.accommodationPeriods} × 24h ({formatINR(record.accommodationEstimatedInr)} est.).
              </p>
              <p className="mt-1 text-[0.79rem] text-[#4A206D]">
                Volunteers will contact you separately to confirm room availability and payment.
              </p>
            </div>
          )}

          {/* Clear 3-Step Next Steps Timeline */}
          <div className="pt-5 border-t border-[#120F1A]/10">
            <h2 className="text-[0.82rem] font-semibold text-[#120F1A] mb-3.5">
              What happens next
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="flex sm:flex-col items-start gap-3 sm:gap-2">
                <span className="h-8 w-8 rounded-full bg-[#FEF6E7] text-[#9A5B00] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[0.82rem] font-semibold text-[#120F1A]">1. Bank check</div>
                  <p className="text-[0.76rem] text-[#686178] leading-snug mt-0.5">
                    Our team matches your 12-digit UTR with the account statement.
                  </p>
                </div>
              </div>
              <div className="flex sm:flex-col items-start gap-3 sm:gap-2">
                <span className="h-8 w-8 rounded-full bg-[#F2ECF8] text-[#5A2982] flex items-center justify-center shrink-0">
                  <MailCheck className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[0.82rem] font-semibold text-[#120F1A]">2. Email confirmation</div>
                  <p className="text-[0.76rem] text-[#686178] leading-snug mt-0.5">
                    Once verified, your confirmation email is sent to {record.email}.
                  </p>
                </div>
              </div>
              <div className="flex sm:flex-col items-start gap-3 sm:gap-2">
                <span className="h-8 w-8 rounded-full bg-[#ECFDF3] text-[#067647] flex items-center justify-center shrink-0">
                  <BadgeCheck className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[0.82rem] font-semibold text-[#120F1A]">3. Attend workshop</div>
                  <p className="text-[0.76rem] text-[#686178] leading-snug mt-0.5">
                    Carry your college/work ID and this Registration ID on 21 Jan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Clean Actions */}
      <div className="pass-actions no-print mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary-violet px-6 py-3 text-[0.92rem] justify-center"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF
        </button>
        <button
          type="button"
          onClick={() => downloadWorkshopIcs(record.regId)}
          className="btn-secondary-quiet px-5 py-3 text-[0.92rem] justify-center"
        >
          <CalendarPlus className="w-4 h-4" />
          Add to calendar (.ics)
        </button>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-[0.9rem] font-medium text-[#484256] hover:text-[#5A2982] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to workshop
        </Link>
      </div>
    </div>
  );
}
