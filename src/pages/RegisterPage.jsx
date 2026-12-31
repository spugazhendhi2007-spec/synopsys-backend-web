import { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  Check,
  Copy,
  Upload,
  X,
  AlertCircle,
  Loader2,
  QrCode,
  ExternalLink,
  BedDouble,
  ShieldCheck,
  Lock,
  Unlock,
  FileText,
} from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { decodeContact } from '../data/institution';
import { RegistrationPass } from '../components/RegistrationPass';
import { isSupabaseConfigured } from '../lib/supabase';
import { calculateStayPeriods, ACCOMMODATION_RATE_PER_24H } from '../lib/accommodation';
import { getPublicEventStatus, submitRegistration } from '../lib/workshopApi';

const CATEGORIES = [
  {
    value: 'Student',
    orgLabel: 'College / University',
    orgPlaceholder: 'Sri Shakthi Institute of Engineering and Technology',
    roleLabel: 'Department & Year',
    rolePlaceholder: 'EE (VDT) · III Year',
  },
  {
    value: 'Faculty',
    orgLabel: 'Institution Name',
    orgPlaceholder: 'Institution or University name',
    roleLabel: 'Department & Designation',
    rolePlaceholder: 'Assistant Professor, ECE / VLSI',
  },
  {
    value: 'Industry Professional',
    orgLabel: 'Company / Organization',
    orgPlaceholder: 'Organization name',
    roleLabel: 'Role / Experience',
    rolePlaceholder: 'Physical Design Engineer · 2 yrs',
  },
];

const DEFAULT_CHECK_IN = '2027-01-22T08:30';
const DEFAULT_CHECK_OUT = '2027-01-23T08:30';

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

function normalizeUtr(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 12);
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialNeedStay = searchParams.get('accommodation') === 'yes';

  const pageRef = useRef(null);
  const [eventStatus, setEventStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    category: 'Student',
    organization: '',
    roleDetail: '',
    needAccommodation: initialNeedStay,
    accommodationCheckIn: DEFAULT_CHECK_IN,
    accommodationCheckOut: DEFAULT_CHECK_OUT,
    upiUtr: '',
    acceptTerms: false,
    acceptRefund: false,
    acceptAccuracy: false,
  });

  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [termsOpen, setTermsOpen] = useState(false);

  const eventFee = eventStatus?.eventFeeInr ?? WORKSHOP.fees.base;
  const accommodationEnabled = eventStatus?.accommodationEnabled ?? true;
  const activeCategory = CATEGORIES.find((c) => c.value === form.category) || CATEGORIES[0];

  const stayEstimate = form.needAccommodation
    ? calculateStayPeriods(form.accommodationCheckIn, form.accommodationCheckOut)
    : { valid: true, hours: 0, periods: 0, estimatedFee: 0, error: '' };

  const checkedCount =
    Number(form.acceptTerms) + Number(form.acceptRefund) + Number(form.acceptAccuracy);
  const qrUnlocked = checkedCount === 3;
  const phoneValid = /^[6-9]\d{9}$/.test(form.phone);
  const utrValid = /^\d{12}$/.test(form.upiUtr);

  // Strictly decode QR URL, Payee, and UPI ID ONLY after all 3 mandatory checkboxes are ticked (anti-scraper)
  const unlockedUpiId = qrUnlocked ? decodeContact(WORKSHOP.registration.upiIdEncoded) : '';
  const unlockedPayee = qrUnlocked ? decodeContact(WORKSHOP.registration.upiPayeeNameEncoded) : '';
  const unlockedQrUrl = qrUnlocked ? decodeContact(WORKSHOP.registration.upiQrImageUrlEncoded) : '';
  const hasPaymentDetails = Boolean(unlockedUpiId || unlockedQrUrl);
  const upiDeepLink =
    qrUnlocked && unlockedUpiId
      ? `upi://pay?pa=${encodeURIComponent(unlockedUpiId)}&pn=${encodeURIComponent(
          unlockedPayee
        )}&am=${eventFee}&cu=INR&tn=${encodeURIComponent('ASIC Physical Design Workshop (Synopsys)')}`
      : '';

  useEffect(() => {
    if (!termsOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setTermsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [termsOpen]);

  useEffect(() => {
    let active = true;
    getPublicEventStatus()
      .then((data) => {
        if (active) setEventStatus(data);
      })
      .catch(() => {
        if (active) setEventStatus(null);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.reg-reveal', {
          y: 14,
          duration: 0.42,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      });
      return () => mm.revert();
    },
    { scope: pageRef }
  );

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    setSubmitError('');
  };

  const toggleAccommodation = (checked) => {
    setForm((prev) => ({
      ...prev,
      needAccommodation: checked,
      accommodationCheckIn: checked ? prev.accommodationCheckIn || DEFAULT_CHECK_IN : DEFAULT_CHECK_IN,
      accommodationCheckOut: checked ? prev.accommodationCheckOut || DEFAULT_CHECK_OUT : DEFAULT_CHECK_OUT,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.accommodation;
      return next;
    });
  };

  const handleCopyUpi = async () => {
    if (!qrUnlocked || !unlockedUpiId) return;
    try {
      await navigator.clipboard.writeText(unlockedUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const maxBytes = WORKSHOP.registration.maxFileSizeMB * 1024 * 1024;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrors((prev) => ({ ...prev, screenshot: 'Upload a PNG, JPG, or WEBP payment screenshot.' }));
      return;
    }
    if (file.size > maxBytes) {
      setErrors((prev) => ({
        ...prev,
        screenshot: `Screenshot must be under ${WORKSHOP.registration.maxFileSizeMB} MB.`,
      }));
      return;
    }
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.screenshot;
      return next;
    });
  };

  const clearScreenshot = () => {
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(null);
    setProofPreview('');
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Enter your full name as it should appear on the certificate.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address for confirmation.';
    }
    if (!phoneValid) {
      next.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
    }
    if (!form.organization.trim()) {
      next.organization = `Enter your ${activeCategory.orgLabel.toLowerCase()}.`;
    }
    if (!form.roleDetail.trim()) {
      next.roleDetail = `Enter your ${activeCategory.roleLabel.toLowerCase()}.`;
    }
    if (accommodationEnabled && form.needAccommodation && !stayEstimate.valid) {
      next.accommodation = stayEstimate.error;
    }
    if (!qrUnlocked) {
      next.consentAccepted = 'Check all 3 acknowledgements to unlock the payment QR and continue.';
    }
    if (!utrValid) {
      next.upiUtr = 'Enter the exact 12-digit numeric UPI UTR / Ref No. from your payment app.';
    }
    if (!proofFile) {
      next.screenshot = 'Attach your UPI payment screenshot for verification.';
    }
    setErrors(next);
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const validationErrors = validate();
    const errorKeys = Object.keys(validationErrors);
    if (errorKeys.length > 0) {
      const target = document.getElementById(`field-${errorKeys[0]}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitRegistration(
        {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone,
          category: form.category,
          organization: form.organization.trim(),
          roleDetail: form.roleDetail.trim(),
          upiUtr: form.upiUtr,
          consentVersion: WORKSHOP.registration.consentVersion,
          needAccommodation: accommodationEnabled && form.needAccommodation,
          accommodationCheckIn: form.accommodationCheckIn,
          accommodationCheckOut: form.accommodationCheckOut,
        },
        proofFile
      );
      setSubmittedRecord(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to submit registration right now. Check your connection and retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <main className="min-h-screen pt-24 sm:pt-28 pb-20 px-4 sm:px-8 bg-[#F7F6FA]">
        <RegistrationPass record={submittedRecord} />
      </main>
    );
  }

  const isClosed = eventStatus && eventStatus.effectiveState !== 'open';
  const showSeatUrgency = (() => {
    if (!eventStatus || isClosed) return false;
    const cap = Number(eventStatus.seatCapacity || 0);
    if (cap <= 0) return false;
    const occ =
      eventStatus.occupiedSeats != null
        ? Number(eventStatus.occupiedSeats)
        : eventStatus.availableSeats != null
        ? cap - Number(eventStatus.availableSeats)
        : null;
    if (occ === null) return Boolean(eventStatus.almostFull);
    return occ / cap >= 25 / 30 || cap - occ <= 5;
  })();
  const filledCount =
    eventStatus?.occupiedSeats != null
      ? Number(eventStatus.occupiedSeats)
      : eventStatus?.availableSeats != null && eventStatus?.seatCapacity != null
      ? Number(eventStatus.seatCapacity) - Number(eventStatus.availableSeats)
      : null;

  return (
    <main ref={pageRef} className="min-h-screen overflow-x-clip pt-24 sm:pt-28 pb-24 bg-[#F7F6FA]">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="reg-reveal mb-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.88rem] font-medium text-[#5A5368] hover:text-[#5A2982] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to workshop details
          </Link>
        </div>

        <div className="reg-reveal max-w-2xl mb-6 sm:mb-8">
          <h1 className="display-lg text-[#120F1A]">
            Register for the workshop
          </h1>
          <p className="body-lead text-[#484256] mt-2">
            Two-day hands-on workshop ({WORKSHOP.event.datesDisplay}) ·{' '}
            <span className="font-mono-code text-[#5A2982] text-[0.92em]">dc_shell</span> &amp;{' '}
            <span className="font-mono-code text-[#5A2982] text-[0.92em]">icc2_shell</span> ·{' '}
            <strong className="text-[#120F1A] tabular-nums">{formatINR(eventFee)}</strong>
          </p>
        </div>

        {/* Status notice */}
        {!statusLoading && eventStatus && (
          <div
            className={`reg-reveal mb-6 rounded-2xl px-4 py-3 text-[0.85rem] border flex flex-wrap items-center justify-between gap-2 ${
              isClosed
                ? 'bg-[#FEF3F2] border-[#B42318]/25 text-[#912018]'
                : 'bg-white border-[#120F1A]/10 text-[#332E40]'
            }`}
          >
            <span className="font-medium">
              {isClosed
                ? eventStatus.effectiveState === 'full'
                  ? 'All workshop seats are currently filled.'
                  : eventStatus.effectiveState === 'closed_deadline'
                  ? 'The registration deadline has passed.'
                  : eventStatus.closedReason || 'Registrations are currently closed by the organizers.'
                : showSeatUrgency && filledCount !== null
                ? `Filling fast · ${filledCount} filled out of ${eventStatus.seatCapacity}`
                : 'Registrations open'}
            </span>
            {!isSupabaseConfigured && (
              <span className="text-[0.76rem] font-medium px-2.5 py-0.5 rounded-full bg-[#F2ECF8] text-[#5A2982]">
                Preview mode
              </span>
            )}
          </div>
        )}

        {isClosed ? (
          <div className="rounded-[24px] bg-white border border-[#120F1A]/10 p-7 sm:p-10 max-w-2xl">
            <h2 className="display-md text-[#120F1A]">Registration unavailable</h2>
            <p className="text-[0.95rem] text-[#484256] mt-3 leading-relaxed">
              New registrations are currently paused. If you already paid and need help, contact the EE (VDT) coordinators on the home page.
            </p>
            <Link to="/" className="btn-primary-violet mt-6 px-6 py-3 text-[0.92rem]">
              Back to workshop
            </Link>
          </div>
        ) : (
          /*
            EXACT NATURAL FLOW:
            - Mobile (DOM order): Details → Optional Accommodation → 3 Terms Tick Boxes → Payment QR → UTR & Upload Screenshot → Submit
            - Desktop (lg: grid): Left column = Details → Accommodation → Terms → UTR & Upload Screenshot → Submit;
                                  Right sticky column = ONLY the Payment QR Card!
          */
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_auto_1fr] gap-5 lg:gap-x-9 lg:gap-y-5 items-start"
          >
            {/* 1. Participant Details */}
            <section className="reg-reveal lg:col-start-1 lg:col-span-7 lg:row-start-1 rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-7 space-y-4">
              <div className="pb-3.5 border-b border-[#120F1A]/8 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[1.16rem] font-semibold tracking-[-0.02em] text-[#120F1A]">
                    Participant details
                  </h2>
                  <p className="text-[0.83rem] text-[#5A5368] mt-0.5">
                    Used for attendance, lab access, and your certificate.
                  </p>
                </div>
                <span className="text-[0.72rem] font-semibold px-2.5 py-1 rounded-full bg-[#F2ECF8] text-[#5A2982] shrink-0">
                  Step 1 of 4
                </span>
              </div>

              <div>
                <label htmlFor="field-fullName" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                  Full name
                </label>
                <input
                  id="field-fullName"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="Enter your full name"
                  className={`field-input ${errors.fullName ? 'has-error' : ''}`}
                />
                {errors.fullName && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.fullName}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="field-email" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                    Email address
                  </label>
                  <input
                    id="field-email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="you@example.com"
                    className={`field-input ${errors.email ? 'has-error' : ''}`}
                  />
                  {errors.email && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.email}</p>}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="field-phone" className="block text-[0.84rem] font-medium text-[#2E293B]">
                      Mobile / WhatsApp
                    </label>
                    <span
                      className={`text-[0.72rem] font-mono-code tabular-nums ${
                        phoneValid ? 'text-[#067647] font-semibold' : 'text-[#686178]'
                      }`}
                    >
                      {form.phone.length}/10
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[0.88rem] font-medium text-[#686178] pointer-events-none">
                      +91
                    </span>
                    <input
                      id="field-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={10}
                      value={form.phone}
                      onChange={(e) => updateField('phone', normalizePhone(e.target.value))}
                      onPaste={(e) => {
                        e.preventDefault();
                        updateField('phone', normalizePhone(e.clipboardData.getData('text')));
                      }}
                      placeholder="9876543210"
                      className={`field-input pl-12 font-mono-code tracking-[0.03em] ${errors.phone ? 'has-error' : ''}`}
                    />
                  </div>
                  {errors.phone && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.phone}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="field-category" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                  Participant category
                </label>
                <select
                  id="field-category"
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="field-input"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.value}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="field-organization" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                    {activeCategory.orgLabel}
                  </label>
                  <input
                    id="field-organization"
                    type="text"
                    value={form.organization}
                    onChange={(e) => updateField('organization', e.target.value)}
                    placeholder={activeCategory.orgPlaceholder}
                    className={`field-input ${errors.organization ? 'has-error' : ''}`}
                  />
                  {errors.organization && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.organization}</p>}
                </div>
                <div>
                  <label htmlFor="field-roleDetail" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                    {activeCategory.roleLabel}
                  </label>
                  <input
                    id="field-roleDetail"
                    type="text"
                    value={form.roleDetail}
                    onChange={(e) => updateField('roleDetail', e.target.value)}
                    placeholder={activeCategory.rolePlaceholder}
                    className={`field-input ${errors.roleDetail ? 'has-error' : ''}`}
                  />
                  {errors.roleDetail && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.roleDetail}</p>}
                </div>
              </div>
            </section>

            {/* 2. Optional Accommodation Request (completely separate from ₹1,000 checkout) */}
            {accommodationEnabled && (
              <section className="reg-reveal lg:col-start-1 lg:col-span-7 lg:row-start-2 rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-7">
                <label className="flex items-start gap-3.5 cursor-pointer select-none min-h-[44px]">
                  <input
                    id="field-accommodation"
                    type="checkbox"
                    checked={form.needAccommodation}
                    onChange={(e) => toggleAccommodation(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded border-[#120F1A]/30 accent-[#5A2982] shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-display text-[1.02rem] font-semibold text-[#120F1A] flex items-center gap-2">
                      <BedDouble className="w-4 h-4 text-[#5A2982] shrink-0" />
                      I require accommodation (optional)
                    </span>
                    <span className="block text-[0.82rem] text-[#5A5368] mt-1">
                      ₹{ACCOMMODATION_RATE_PER_24H} per person per 24 hours — <strong>paid later</strong> after volunteers contact you.
                    </span>
                  </div>
                </label>

                <div className="accordion-body" data-open={form.needAccommodation}>
                  <div className="accordion-inner">
                    <div className="mt-5 pt-5 border-t border-[#120F1A]/10 space-y-4">
                      <div className="rounded-2xl bg-[#F6F1FC] border border-[#5A2982]/18 p-4 text-[0.82rem] leading-relaxed text-[#35184D]">
                        <p className="font-semibold text-[#5A2982]">
                          Billed separately from your {formatINR(eventFee)} workshop fee
                        </p>
                        <p className="mt-1">
                          Calculated in 24-hour periods from your actual check-in time. Do <strong>not</strong> add stay charges to your workshop UPI payment now.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="field-accom-in" className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                            Expected check-in
                          </label>
                          <input
                            id="field-accom-in"
                            type="datetime-local"
                            value={form.accommodationCheckIn}
                            onChange={(e) => updateField('accommodationCheckIn', e.target.value)}
                            className="field-input"
                          />
                        </div>
                        <div>
                          <label htmlFor="field-accom-out" className="block text-[0.82rem] font-medium text-[#2E293B] mb-1.5">
                            Intended check-out
                          </label>
                          <input
                            id="field-accom-out"
                            type="datetime-local"
                            value={form.accommodationCheckOut}
                            onChange={(e) => updateField('accommodationCheckOut', e.target.value)}
                            className="field-input"
                          />
                        </div>
                      </div>

                      {stayEstimate.valid ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#120F1A]/10 bg-[#FAF9FC] px-4 py-3 text-[0.84rem]">
                          <span className="text-[#484256]">
                            1 person · {stayEstimate.hours}h (~{stayEstimate.periods} × 24h period{stayEstimate.periods === 1 ? '' : 's'})
                          </span>
                          <span className="font-semibold text-[#5A2982] tabular-nums">
                            {formatINR(stayEstimate.estimatedFee)} (pay later)
                          </span>
                        </div>
                      ) : (
                        <p className="text-[0.8rem] text-[#B42318]">{stayEstimate.error}</p>
                      )}
                      {errors.accommodation && (
                        <p className="text-[0.8rem] text-[#B42318]">{errors.accommodation}</p>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 3. Mandatory Consent Checkboxes (Unlocks QR!) */}
            <section
              id="field-consentAccepted"
              tabIndex={-1}
              className="reg-reveal lg:col-start-1 lg:col-span-7 lg:row-start-3 rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-7 space-y-4 outline-none focus-visible:ring-2 focus-visible:ring-[#5A2982]/40"
            >
              <div className="pb-3.5 border-b border-[#120F1A]/8 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[1.16rem] font-semibold tracking-[-0.02em] text-[#120F1A]">
                    Terms &amp; refund confirmation
                  </h2>
                  <p className="text-[0.83rem] text-[#5A5368] mt-0.5">
                    Tick all 3 boxes to reveal the payment QR code {''}
                    <span className="lg:hidden">below.</span>
                    <span className="hidden lg:inline">on the right.</span>
                  </p>
                </div>
                <span
                  className={`text-[0.72rem] font-semibold px-2.5 py-1 rounded-full shrink-0 tabular-nums ${
                    qrUnlocked
                      ? 'bg-[#ECFDF3] text-[#067647]'
                      : 'bg-[#F2ECF8] text-[#5A2982]'
                  }`}
                >
                  {qrUnlocked ? 'Unlocked' : `${checkedCount}/3 ticked`}
                </span>
              </div>

              <div className="space-y-3.5">
                <label className="flex items-start gap-3 cursor-pointer select-none min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={form.acceptTerms}
                    onChange={(e) => {
                      updateField('acceptTerms', e.target.checked);
                      setErrors((prev) => ({ ...prev, consentAccepted: '' }));
                    }}
                    className="mt-0.5 h-4.5 w-4.5 rounded accent-[#5A2982] shrink-0"
                  />
                  <span className="text-[0.86rem] leading-snug text-[#2E293B]">
                    I have read and agree to the{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setTermsOpen(true);
                      }}
                      className="font-semibold text-[#5A2982] underline underline-offset-2 hover:text-[#361751] inline"
                    >
                      Terms and Conditions
                    </button>
                    .
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer select-none min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={form.acceptRefund}
                    onChange={(e) => {
                      updateField('acceptRefund', e.target.checked);
                      setErrors((prev) => ({ ...prev, consentAccepted: '' }));
                    }}
                    className="mt-0.5 h-4.5 w-4.5 rounded accent-[#5A2982] shrink-0"
                  />
                  <span className="text-[0.86rem] leading-snug text-[#2E293B]">
                    I understand the registration fee is <strong>non-refundable</strong> if I cancel or fail to attend, except where required by law.
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer select-none min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={form.acceptAccuracy}
                    onChange={(e) => {
                      updateField('acceptAccuracy', e.target.checked);
                      setErrors((prev) => ({ ...prev, consentAccepted: '' }));
                    }}
                    className="mt-0.5 h-4.5 w-4.5 rounded accent-[#5A2982] shrink-0"
                  />
                  <span className="text-[0.86rem] leading-snug text-[#2E293B]">
                    I confirm my details are accurate and I will submit valid {formatINR(eventFee)} payment proof.
                  </span>
                </label>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTermsOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-[#5A2982] hover:underline"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Read all 10 workshop terms
                </button>
                <span className="text-[0.74rem] text-[#686178]">
                  Step 2 of 4
                </span>
              </div>

              {errors.consentAccepted && (
                <p className="text-[0.8rem] text-[#B42318] font-medium">{errors.consentAccepted}</p>
              )}
            </section>

            {/* 4. Payment QR Card (Natural Step 3 on Mobile; ONLY sticky side panel on Desktop!) */}
            <aside className="reg-reveal lg:col-start-8 lg:col-span-5 lg:row-start-1 lg:row-span-4 self-start lg:sticky lg:top-24 space-y-4">
              <div className="rounded-[24px] overflow-hidden bg-white border border-[#120F1A]/12 shadow-[0_18px_46px_rgba(35,15,53,0.08)]">
                <div className="h-1.5 bg-gradient-to-r from-[#3B185A] via-[#5A2982] to-[#9158C7]" />
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#120F1A]/10">
                    <div>
                      <span className="text-[0.8rem] font-medium text-[#5A5368] block">
                        Pay now · Workshop fee
                      </span>
                      <span className="text-[0.73rem] text-[#686178]">
                        {form.needAccommodation && stayEstimate.valid
                          ? `Stay (${formatINR(stayEstimate.estimatedFee)} est.) paid later`
                          : '2-day hands-on lab access'}
                      </span>
                    </div>
                    <span className="font-display text-[2rem] font-semibold tracking-[-0.04em] text-[#5A2982] tabular-nums leading-none">
                      {formatINR(eventFee)}
                    </span>
                  </div>

                  <div className="pt-5">
                    {!qrUnlocked ? (
                      <div className="rounded-2xl border border-dashed border-[#5A2982]/35 bg-[#F8F5FC] px-5 py-8 text-center">
                        <div className="mx-auto h-12 w-12 rounded-2xl bg-white border border-[#5A2982]/20 shadow-[0_6px_16px_rgba(90,41,130,0.08)] flex items-center justify-center text-[#5A2982]">
                          <Lock className="w-5 h-5" />
                        </div>
                        <div className="font-display text-[1.04rem] font-semibold text-[#120F1A] mt-3.5">
                          Payment QR locked
                        </div>
                        <p className="text-[0.82rem] text-[#5A5368] mt-1.5 leading-relaxed max-w-[260px] mx-auto">
                          Confirm all 3 boxes in{' '}
                          <strong className="text-[#361751]">Terms &amp; refund confirmation</strong>{' '}
                          to unlock the QR code and UPI ID.
                        </p>
                        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#5A2982]/20 px-3.5 py-1 text-[0.76rem] font-semibold text-[#5A2982] tabular-nums">
                          {checkedCount} / 3 confirmed
                        </div>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className={`mb-3.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.75rem] font-semibold ${hasPaymentDetails ? 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]' : 'bg-[#F8F5FC] border-[#5A2982]/25 text-[#5A2982]'}`}>
                          <Unlock className="w-3.5 h-3.5" />
                          {hasPaymentDetails ? `Scan to pay ${formatINR(eventFee)}` : 'Payment details pending'}
                        </div>

                        {/* Large trimmed square QR — fills the box cleanly for instant scanning */}
                        <div className="mx-auto w-full max-w-[300px] sm:max-w-[320px] aspect-square rounded-2xl border border-[#120F1A]/12 bg-white p-2 shadow-[0_10px_28px_rgba(25,13,42,0.08)] flex items-center justify-center overflow-hidden">
                          {unlockedQrUrl ? (
                            <img
                              src={unlockedQrUrl}
                              alt={`Verified UPI QR code to pay ${formatINR(eventFee)}`}
                              className="w-full h-full object-contain rounded-xl"
                            />
                          ) : (
                            <div className="px-6 text-center">
                              <QrCode className="w-16 h-16 mx-auto text-[#5A2982]/60" strokeWidth={1.35} />
                              <p className="mt-3 text-[0.84rem] font-medium text-[#361751]">
                                New payment QR is being updated.
                              </p>
                            </div>
                          )}
                        </div>

                        {unlockedPayee && (
                          <div className="mt-3.5 text-[0.84rem] text-[#5A5368]">
                            Payee: <span className="font-semibold text-[#120F1A]">{unlockedPayee}</span>
                          </div>
                        )}

                        {unlockedUpiId && (
                          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#120F1A]/12 bg-[#F7F6FA] px-3.5 py-2.5">
                            <span className="font-mono-code text-[0.84rem] text-[#120F1A] truncate">
                              {unlockedUpiId}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-[#5A2982] hover:text-[#361751] shrink-0 press-tactile"
                            >
                              {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              {copiedUpi ? 'Copied' : 'Copy UPI'}
                            </button>
                          </div>
                        )}

                        {upiDeepLink && (
                          <a
                            href={upiDeepLink}
                            className="btn-secondary-quiet w-full mt-3 py-2.5 text-[0.86rem]"
                          >
                            Open UPI app ({formatINR(eventFee)})
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="hidden lg:block rounded-2xl bg-[#F2EFF8] border border-[#5A2982]/14 p-4 text-[0.81rem] leading-relaxed text-[#361751]">
                <strong>After paying:</strong> copy the <strong>12-digit UTR</strong> from your UPI receipt and upload the screenshot in the final section on the left.
              </div>
            </aside>

            {/* 5. Payment Proof & Submit */}
            <section className="reg-reveal lg:col-start-1 lg:col-span-7 lg:row-start-4 rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-7 space-y-5">
              <div className="pb-3.5 border-b border-[#120F1A]/8 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[1.16rem] font-semibold tracking-[-0.02em] text-[#120F1A]">
                    Upload payment proof
                  </h2>
                  <p className="text-[0.83rem] text-[#5A5368] mt-0.5">
                    Enter your 12-digit UTR and attach the {formatINR(eventFee)} receipt screenshot.
                  </p>
                </div>
                <span className="text-[0.72rem] font-semibold px-2.5 py-1 rounded-full bg-[#F2ECF8] text-[#5A2982] shrink-0">
                  Step 4 of 4
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="field-upiUtr" className="block text-[0.84rem] font-medium text-[#2E293B]">
                    UPI Transaction ID / UTR (12 digits)
                  </label>
                  <span
                    className={`text-[0.72rem] font-mono-code tabular-nums ${
                      utrValid ? 'text-[#067647] font-semibold' : 'text-[#686178]'
                    }`}
                  >
                    {form.upiUtr.length}/12
                  </span>
                </div>
                <input
                  id="field-upiUtr"
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  value={form.upiUtr}
                  onChange={(e) => updateField('upiUtr', normalizeUtr(e.target.value))}
                  onPaste={(e) => {
                    e.preventDefault();
                    updateField('upiUtr', normalizeUtr(e.clipboardData.getData('text')));
                  }}
                  placeholder="436319284501"
                  className={`field-input font-mono-code tracking-[0.06em] ${errors.upiUtr ? 'has-error' : ''}`}
                />
                <p className="mt-1 text-[0.75rem] text-[#686178]">
                  Numeric 12-digit UTR / Ref No. shown in GPay, PhonePe, Paytm, or BHIM.
                </p>
                {errors.upiUtr && <p className="mt-1 text-[0.8rem] text-[#B42318]">{errors.upiUtr}</p>}
              </div>

              <div>
                <label className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                  Payment screenshot (PNG, JPG, WEBP · max {WORKSHOP.registration.maxFileSizeMB} MB)
                </label>
                {!proofFile ? (
                  <label
                    htmlFor="field-screenshot"
                    className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-8 text-center cursor-pointer transition-colors ${
                      errors.screenshot
                        ? 'border-[#B42318] bg-[#FEF3F2]'
                        : 'border-[#120F1A]/22 bg-[#F7F6FA] hover:border-[#5A2982]/60 hover:bg-[#F2ECF8]/60'
                    }`}
                  >
                    <Upload className="w-6 h-6 text-[#5A2982] mb-2" />
                    <span className="text-[0.92rem] font-medium text-[#120F1A]">
                      Tap to upload payment screenshot
                    </span>
                    <span className="text-[0.78rem] text-[#686178] mt-1">
                      Ensure {formatINR(eventFee)} and the 12-digit UTR are clearly visible
                    </span>
                    <input
                      id="field-screenshot"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="rounded-2xl border border-[#120F1A]/12 bg-[#F7F6FA] p-3 flex items-center gap-3.5">
                    <img
                      src={proofPreview}
                      alt="Uploaded payment receipt preview"
                      className="h-20 w-20 rounded-xl object-cover border border-[#120F1A]/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.88rem] font-medium text-[#120F1A] truncate">
                        {proofFile.name}
                      </div>
                      <div className="text-[0.78rem] text-[#5A5368] mt-0.5">
                        {(proofFile.size / 1024).toFixed(0)} KB · Ready to upload privately
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearScreenshot}
                      aria-label="Remove payment screenshot"
                      className="h-10 w-10 rounded-full flex items-center justify-center text-[#5A5368] hover:bg-black/5 hover:text-[#B42318] transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {errors.screenshot && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.screenshot}</p>}
              </div>

              {submitError && (
                <div className="rounded-2xl border border-[#B42318]/25 bg-[#FEF3F2] px-4 py-3 text-[0.86rem] text-[#912018] flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary-violet w-full py-3.5 text-[0.96rem] disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting registration...
                  </>
                ) : (
                  <>Submit registration ({formatINR(eventFee)})</>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[0.76rem] text-[#686178]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5A2982]" />
                <span>Receipts are stored privately and visible only to authorized organizers</span>
              </div>
            </section>
          </form>
        )}
      </div>

      {/* Terms & Conditions Modal (10 complete workshop clauses) */}
      {termsOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[#0F0818]/60"
          role="dialog"
          aria-modal="true"
          aria-label="Workshop Registration Terms and Conditions"
          onClick={() => setTermsOpen(false)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[86vh] rounded-t-[28px] sm:rounded-[28px] bg-white border border-[#120F1A]/12 shadow-[0_30px_80px_rgba(12,6,20,0.38)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#120F1A]/10 flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="font-display text-[1.1rem] font-semibold text-[#120F1A]">
                  Workshop Registration – Terms and Conditions
                </h3>
                <p className="text-[0.76rem] text-[#5A5368] mt-0.5">
                  Version {WORKSHOP.registration.consentVersion} · Please review before payment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTermsOpen(false)}
                aria-label="Close terms and conditions"
                className="h-9 w-9 rounded-full flex items-center justify-center text-[#5A5368] hover:bg-black/5 hover:text-[#120F1A] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              {WORKSHOP.registration.termsAndConditions.map((clause) => (
                <div key={clause.title}>
                  <h4 className="font-display text-[0.94rem] font-semibold text-[#120F1A]">
                    {clause.title}
                  </h4>
                  <p className="text-[0.86rem] leading-relaxed text-[#484256] mt-1">
                    {clause.body}
                  </p>
                </div>
              ))}
              <div className="pt-2 border-t border-[#120F1A]/10 text-[0.8rem] text-[#5A5368]">
                See full data handling practices on the{' '}
                <Link to="/privacy-policy" className="font-semibold text-[#5A2982] underline">
                  Privacy Policy
                </Link>
                .
              </div>
            </div>
            <div className="px-6 py-4 border-t border-[#120F1A]/10 bg-[#F7F6FA] flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setTermsOpen(false)}
                className="btn-primary-violet px-6 py-2.5 text-[0.88rem]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
