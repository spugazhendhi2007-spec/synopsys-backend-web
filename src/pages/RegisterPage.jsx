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

const DEFAULT_CHECK_IN = '2027-01-21T08:30';
const DEFAULT_CHECK_OUT = '2027-01-22T08:30';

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

  // Strictly decode QR URL, Payee, and UPI ID ONLY after all 3 mandatory checkboxes are ticked (anti-scraper)
  const unlockedUpiId = qrUnlocked ? decodeContact(WORKSHOP.registration.upiIdEncoded) : '';
  const unlockedPayee = qrUnlocked ? decodeContact(WORKSHOP.registration.upiPayeeNameEncoded) : '';
  const unlockedQrUrl = qrUnlocked ? decodeContact(WORKSHOP.registration.upiQrImageUrlEncoded) : '';
  const upiDeepLink = qrUnlocked
    ? `upi://pay?pa=${encodeURIComponent(unlockedUpiId)}&pn=${encodeURIComponent(
        unlockedPayee
      )}&am=${eventFee}&cu=INR&tn=${encodeURIComponent('SIET Synopsys Backend Workshop')}`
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
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      next.phone = 'Enter a valid 10-digit mobile or WhatsApp number.';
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
    if (!form.upiUtr.trim() || form.upiUtr.trim().length < 8) {
      next.upiUtr = 'Enter the UPI Transaction ID / UTR (at least 8 characters).';
    }
    if (!proofFile) {
      next.screenshot = 'Attach your UPI payment screenshot for verification.';
    }
    if (!qrUnlocked) {
      next.consentAccepted = 'Check all 3 acknowledgements to unlock payment QR and complete registration.';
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
      document.getElementById(`field-${errorKeys[0]}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitRegistration(
        {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          category: form.category,
          organization: form.organization.trim(),
          roleDetail: form.roleDetail.trim(),
          upiUtr: form.upiUtr.trim(),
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
      <main className="min-h-screen pt-24 sm:pt-32 pb-20 px-4 sm:px-8 bg-[#F7F6FA]">
        <RegistrationPass record={submittedRecord} />
      </main>
    );
  }

  const isClosed = eventStatus && eventStatus.effectiveState !== 'open';

  return (
    <main ref={pageRef} className="min-h-screen overflow-x-clip pt-24 sm:pt-32 pb-24 bg-[#F7F6FA]">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="reg-reveal mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.88rem] font-medium text-[#5A5368] hover:text-[#5A2982] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to workshop details
          </Link>
        </div>

        <div className="reg-reveal max-w-2xl mb-7 sm:mb-10">
          <h1 className="display-lg text-[#120F1A]">
            Register for the workshop
          </h1>
          <p className="body-lead text-[#484256] mt-2.5">
            Two-day hands-on workshop ({WORKSHOP.event.datesDisplay}) · <span className="font-mono-code text-[#5A2982] text-[0.92em]">dc_shell</span> &amp; <span className="font-mono-code text-[#5A2982] text-[0.92em]">icc2_shell</span>.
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
                : `Registrations open · ${eventStatus.availableSeats} of ${eventStatus.seatCapacity} seats available`}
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
          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-9 items-start">
            {/* Payment Summary First on Mobile (fast scanning before filling) */}
            <aside className="lg:order-2 lg:col-span-5 lg:sticky lg:top-28 space-y-4 reg-reveal">
              <div className="rounded-[24px] overflow-hidden bg-white border border-[#120F1A]/12 shadow-[0_18px_46px_rgba(35,15,53,0.08)]">
                <div className="h-1.5 bg-gradient-to-r from-[#3B185A] via-[#5A2982] to-[#9158C7]" />
                <div className="p-5 sm:p-7">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#120F1A]/10">
                    <div>
                      <span className="text-[0.82rem] font-medium text-[#5A5368] block">
                        Event checkout (paid now)
                      </span>
                      <span className="text-[0.74rem] text-[#686178]">
                        2-day workshop · unchanged by stay
                      </span>
                    </div>
                    <span className="font-display text-[2rem] font-semibold tracking-[-0.04em] text-[#5A2982] tabular-nums leading-none">
                      {formatINR(eventFee)}
                    </span>
                  </div>

                  {/* Separate Accommodation Summary */}
                  <div className="py-3.5 text-[0.86rem] border-b border-[#120F1A]/10 flex items-center justify-between gap-3">
                    <span className="text-[#484256]">Optional accommodation</span>
                    <span className={`font-medium text-right ${form.needAccommodation ? 'text-[#5A2982]' : 'text-[#686178]'}`}>
                      {form.needAccommodation && stayEstimate.valid
                        ? `Pay later (${formatINR(stayEstimate.estimatedFee)} est.)`
                        : 'Not requested'}
                    </span>
                  </div>

                  {/* Anti-scraper Consent-Gated UPI QR Block */}
                  <div className="pt-5">
                    {!qrUnlocked ? (
                      <div className="rounded-2xl border border-dashed border-[#5A2982]/35 bg-[#F8F5FC] p-5 text-center">
                        <div className="mx-auto h-12 w-12 rounded-2xl bg-white border border-[#5A2982]/20 shadow-[0_6px_16px_rgba(90,41,130,0.08)] flex items-center justify-center text-[#5A2982]">
                          <Lock className="w-5 h-5" />
                        </div>
                        <div className="font-display text-[1rem] font-semibold text-[#120F1A] mt-3">
                          Payment QR locked
                        </div>
                        <p className="text-[0.8rem] text-[#5A5368] mt-1 leading-relaxed">
                          Confirm all 3 checkboxes below to reveal the UPI QR code and payment ID.
                        </p>
                        <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#5A2982]/20 px-3 py-1 text-[0.74rem] font-semibold text-[#5A2982] tabular-nums">
                          {checkedCount} / 3 confirmed
                        </div>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] px-3 py-1 text-[0.74rem] font-semibold text-[#067647]">
                          <Unlock className="w-3.5 h-3.5" />
                          Payment details unlocked
                        </div>
                        <div className="mx-auto w-56 sm:w-64 aspect-[3/4] rounded-2xl border border-[#120F1A]/12 bg-white p-1.5 shadow-[0_8px_24px_rgba(25,13,42,0.08)] flex items-center justify-center overflow-hidden">
                          {unlockedQrUrl ? (
                            <img
                              src={unlockedQrUrl}
                              alt={`Verified UPI QR code to pay ${formatINR(eventFee)}`}
                              className="w-full h-full object-contain rounded-xl"
                            />
                          ) : (
                            <QrCode className="w-16 h-16 text-[#5A2982]" strokeWidth={1.35} />
                          )}
                        </div>

                        <div className="mt-3.5 text-[0.82rem] text-[#5A5368]">
                          Payee: <span className="font-semibold text-[#120F1A]">{unlockedPayee}</span>
                        </div>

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
                            {copiedUpi ? 'Copied' : 'Copy UPI ID'}
                          </button>
                        </div>

                        <a
                          href={upiDeepLink}
                          className="btn-secondary-quiet w-full mt-3 py-2.5 text-[0.86rem]"
                        >
                          Open UPI app ({formatINR(eventFee)})
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}

                    {/* 3 Mandatory Acknowledgements to unlock QR & enable submit */}
                    <div id="field-consentAccepted" tabIndex={-1} className="mt-5 pt-4 border-t border-[#120F1A]/10 space-y-3 text-left">
                      <label className="flex items-start gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.acceptTerms}
                          onChange={(e) => {
                            updateField('acceptTerms', e.target.checked);
                            setErrors((prev) => ({ ...prev, consentAccepted: '' }));
                          }}
                          className="mt-0.5 h-4 w-4 rounded accent-[#5A2982] shrink-0"
                        />
                        <span className="text-[0.8rem] leading-snug text-[#393446]">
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

                      <label className="flex items-start gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.acceptRefund}
                          onChange={(e) => {
                            updateField('acceptRefund', e.target.checked);
                            setErrors((prev) => ({ ...prev, consentAccepted: '' }));
                          }}
                          className="mt-0.5 h-4 w-4 rounded accent-[#5A2982] shrink-0"
                        />
                        <span className="text-[0.8rem] leading-snug text-[#393446]">
                          I understand the registration fee is <strong>non-refundable</strong> if I cancel or fail to attend, except where required by law.
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.acceptAccuracy}
                          onChange={(e) => {
                            updateField('acceptAccuracy', e.target.checked);
                            setErrors((prev) => ({ ...prev, consentAccepted: '' }));
                          }}
                          className="mt-0.5 h-4 w-4 rounded accent-[#5A2982] shrink-0"
                        />
                        <span className="text-[0.8rem] leading-snug text-[#393446]">
                          I confirm my details are accurate and I will submit valid {formatINR(eventFee)} payment proof.
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => setTermsOpen(true)}
                        className="inline-flex items-center gap-1.5 text-[0.76rem] font-medium text-[#5A2982] hover:underline pt-0.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Read all 10 workshop terms
                      </button>

                      {errors.consentAccepted && (
                        <p className="text-[0.78rem] text-[#B42318]">{errors.consentAccepted}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="hidden lg:block rounded-2xl bg-[#F2EFF8] border border-[#5A2982]/14 p-4 text-[0.82rem] leading-relaxed text-[#361751]">
                <strong>Review before submitting:</strong> confirm amount ({formatINR(eventFee)}), payee, UTR reference, and receipt screenshot. Payment verification is done manually against bank records.
              </div>
            </aside>

            {/* Form Column */}
            <div className="lg:order-1 lg:col-span-7 space-y-5">
              {/* 1. Participant details */}
              <section className="reg-reveal rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-8 space-y-4">
                <div className="pb-3.5 border-b border-[#120F1A]/8">
                  <h2 className="font-display text-[1.16rem] font-semibold tracking-[-0.02em] text-[#120F1A]">
                    Participant details
                  </h2>
                  <p className="text-[0.84rem] text-[#5A5368] mt-0.5">
                    Used for attendance, lab access, and your certificate.
                  </p>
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
                    <label htmlFor="field-phone" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                      Mobile / WhatsApp number
                    </label>
                    <input
                      id="field-phone"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="98765 43210"
                      className={`field-input ${errors.phone ? 'has-error' : ''}`}
                    />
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

              {/* 2. Optional Accommodation Request (per Addendum — completely separate from ₹1,000 checkout) */}
              {accommodationEnabled && (
                <section className="reg-reveal rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-8">
                  <label className="flex items-start gap-3.5 cursor-pointer select-none min-h-[44px]">
                    <input
                      id="field-accommodation"
                      type="checkbox"
                      checked={form.needAccommodation}
                      onChange={(e) => toggleAccommodation(e.target.checked)}
                      className="mt-1 h-5 w-5 rounded border-[#120F1A]/30 accent-[#5A2982] shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-display text-[1.04rem] font-semibold text-[#120F1A] flex items-center gap-2">
                        <BedDouble className="w-4 h-4 text-[#5A2982] shrink-0" />
                        I require accommodation
                      </span>
                      <span className="block text-[0.83rem] text-[#5A5368] mt-1">
                        Optional — ₹{ACCOMMODATION_RATE_PER_24H} per person per 24 hours. <strong>Paid later</strong> after volunteers contact you.
                      </span>
                    </div>
                  </label>

                  <div className="accordion-body" data-open={form.needAccommodation}>
                    <div className="accordion-inner">
                      <div className="mt-5 pt-5 border-t border-[#120F1A]/10 space-y-4">
                        <div className="rounded-2xl bg-[#F6F1FC] border border-[#5A2982]/18 p-4 text-[0.83rem] leading-relaxed text-[#35184D]">
                          <p className="font-semibold text-[#5A2982]">
                            Optional accommodation — ₹500 per person per 24 hours
                          </p>
                          <p className="mt-1.5">
                            Accommodation is billed in 24-hour periods starting from your actual check-in time, not by calendar date or midnight.
                          </p>
                          <p className="mt-1.5">
                            You do <strong>not</strong> need to pay the accommodation fee while completing your event registration. Our accommodation volunteers will contact you after your request to confirm availability, arrival details, and the separate payment process.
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
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#120F1A]/10 bg-[#FAF9FC] px-4 py-3 text-[0.86rem]">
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

              {/* 3. Payment verification (for ₹1,000 workshop fee only) */}
              <section className="reg-reveal rounded-[24px] bg-white border border-[#120F1A]/10 p-5 sm:p-8 space-y-4">
                <div className="pb-3.5 border-b border-[#120F1A]/8">
                  <h2 className="font-display text-[1.16rem] font-semibold tracking-[-0.02em] text-[#120F1A]">
                    Payment evidence ({formatINR(eventFee)})
                  </h2>
                  <p className="text-[0.84rem] text-[#5A5368] mt-0.5">
                    Submit your UPI reference and screenshot for the {formatINR(eventFee)} workshop fee only.
                  </p>
                </div>

                <div>
                  <label htmlFor="field-upiUtr" className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                    UPI Transaction ID / UTR
                  </label>
                  <input
                    id="field-upiUtr"
                    type="text"
                    value={form.upiUtr}
                    onChange={(e) => updateField('upiUtr', e.target.value)}
                    placeholder="e.g., 636319284501"
                    className={`field-input font-mono-code ${errors.upiUtr ? 'has-error' : ''}`}
                  />
                  {errors.upiUtr && <p className="mt-1.5 text-[0.8rem] text-[#B42318]">{errors.upiUtr}</p>}
                </div>

                <div>
                  <label className="block text-[0.84rem] font-medium text-[#2E293B] mb-1.5">
                    Payment screenshot (PNG, JPG, WEBP · max {WORKSHOP.registration.maxFileSizeMB} MB)
                  </label>
                  {!proofFile ? (
                    <label
                      htmlFor="field-screenshot"
                      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-7 text-center cursor-pointer transition-colors ${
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
                        Make sure {formatINR(eventFee)} and the UTR are clearly visible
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
                        className="h-18 w-18 rounded-xl object-cover border border-[#120F1A]/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[0.88rem] font-medium text-[#120F1A] truncate">
                          {proofFile.name}
                        </div>
                        <div className="text-[0.78rem] text-[#5A5368] mt-0.5">
                          {(proofFile.size / 1024).toFixed(0)} KB · Stored privately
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

                {/* Mirror status indicator (QR unlocks only after all 3 mandatory acknowledgements in the payment card) */}
                <div className={`rounded-2xl border px-4 py-3 text-[0.8rem] flex items-center justify-between gap-2 ${
                  qrUnlocked
                    ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
                    : 'border-[#5A2982]/20 bg-[#F8F5FC] text-[#484256]'
                }`}>
                  <span className="inline-flex items-center gap-2 font-medium">
                    {qrUnlocked ? <Unlock className="w-4 h-4 shrink-0" /> : <Lock className="w-4 h-4 shrink-0 text-[#5A2982]" />}
                    {qrUnlocked
                      ? `Terms & non-refundable policy accepted (${WORKSHOP.registration.consentVersion})`
                      : `Accept all 3 terms in the payment panel to unlock QR (${checkedCount}/3)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="font-semibold underline shrink-0"
                  >
                    Terms
                  </button>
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
                    <>Complete registration ({formatINR(eventFee)})</>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[0.76rem] text-[#686178]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#5A2982]" />
                  <span>Receipts are stored privately and visible only to authorized organizers</span>
                </div>
              </section>
            </div>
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
