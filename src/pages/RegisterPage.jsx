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
} from 'lucide-react';
import { WORKSHOP, formatINR } from '../data/workshop';
import { RegistrationPass } from '../components/RegistrationPass';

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

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialStay = searchParams.get('accommodation') === 'yes' ? 'Yes' : 'No';

  const pageRef = useRef(null);
  const feeDisplayRef = useRef(null);
  const animatedFeeObj = useRef({ value: initialStay === 'Yes' ? WORKSHOP.fees.base + WORKSHOP.fees.accommodation : WORKSHOP.fees.base });

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    category: 'Student',
    organization: '',
    roleDetail: '',
    needAccommodation: initialStay,
    upiTransactionId: '',
  });
  const [screenshot, setScreenshot] = useState(null); // { file, previewUrl, base64 }
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const totalFee =
    WORKSHOP.fees.base + (form.needAccommodation === 'Yes' ? WORKSHOP.fees.accommodation : 0);

  const activeCategory = CATEGORIES.find((c) => c.value === form.category) || CATEGORIES[0];

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(
    WORKSHOP.registration.upiId
  )}&pn=${encodeURIComponent(WORKSHOP.registration.upiPayeeName)}&am=${totalFee}&cu=INR&tn=${encodeURIComponent(
    `SIET Synopsys Workshop ${form.needAccommodation === 'Yes' ? 'with stay' : 'pass'}`
  )}`;

  // Entrance choreography (always legible immediately — animate transform, never hide form fields)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.reg-reveal', {
          y: 16,
          duration: 0.45,
          stagger: 0.045,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      });
      return () => mm.revert();
    },
    { scope: pageRef }
  );

  // Smooth numeric counter transition when Accommodation changes totalFee
  useEffect(() => {
    const el = feeDisplayRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      animatedFeeObj.current.value = totalFee;
      el.textContent = formatINR(totalFee);
      return;
    }
    const tween = gsap.to(animatedFeeObj.current, {
      value: totalFee,
      duration: 0.42,
      ease: 'power3.out',
      onUpdate: () => {
        const snapped = Math.round(animatedFeeObj.current.value);
        el.textContent = formatINR(snapped);
      },
    });
    return () => tween.kill();
  }, [totalFee]);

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

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(WORKSHOP.registration.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const maxBytes = WORKSHOP.registration.maxFileSizeMB * 1024 * 1024;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, screenshot: 'Upload a PNG, JPG, or WEBP payment screenshot.' }));
      return;
    }
    if (file.size > maxBytes) {
      setErrors((prev) => ({
        ...prev,
        screenshot: `Image must be under ${WORKSHOP.registration.maxFileSizeMB} MB.`,
      }));
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      setScreenshot({ file, previewUrl: base64, base64 });
      setErrors((prev) => {
        const next = { ...prev };
        delete next.screenshot;
        return next;
      });
    } catch (err) {
      setErrors((prev) => ({ ...prev, screenshot: err.message }));
    }
  };

  const clearScreenshot = () => {
    setScreenshot(null);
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
      next.phone = 'Enter a valid 10-digit WhatsApp or mobile number.';
    }
    if (!form.organization.trim()) {
      next.organization = `Enter your ${activeCategory.orgLabel.toLowerCase()}.`;
    }
    if (!form.roleDetail.trim()) {
      next.roleDetail = `Enter your ${activeCategory.roleLabel.toLowerCase()}.`;
    }
    if (!form.upiTransactionId.trim() || form.upiTransactionId.trim().length < 8) {
      next.upiTransactionId = 'Enter the UPI Transaction ID / UTR (at least 8 characters).';
    }
    if (!screenshot) {
      next.screenshot = 'Attach your UPI payment screenshot so the team can verify it.';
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
    const payload = {
      ...form,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      organization: form.organization.trim(),
      roleDetail: form.roleDetail.trim(),
      upiTransactionId: form.upiTransactionId.trim(),
      totalFee,
      screenshotBase64: screenshot.base64,
      screenshotMimeType: screenshot.file.type,
      screenshotFileName: screenshot.file.name,
    };

    try {
      const webhookUrl = WORKSHOP.registration.webhookUrl.trim();
      if (!webhookUrl) {
        // Honest local preview mode until the Apps Script URL is configured
        await new Promise((r) => setTimeout(r, 650));
        const demoId = `PREVIEW-${Math.floor(100000 + Math.random() * 899999)}`;
        setSubmittedRecord({
          ...payload,
          regId: demoId,
          isDemo: true,
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'The registration sheet did not accept the submission.');
      }

      setSubmittedRecord({
        ...payload,
        regId: data.regId,
        totalFee: data.totalFee ?? totalFee,
        isDemo: false,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err?.message ||
          'Unable to submit registration right now. Check your internet connection and retry, or contact the EE (VDT) coordinators.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <main className="min-h-screen pt-28 sm:pt-32 pb-20 px-5 sm:px-8 bg-[#F8F8FB]">
        <RegistrationPass record={submittedRecord} />
      </main>
    );
  }

  return (
    <main ref={pageRef} className="min-h-screen overflow-x-clip pt-28 sm:pt-32 pb-24 bg-[#F8F8FB]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="reg-reveal mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.9rem] font-medium text-[#5A5368] hover:text-[#5A2982] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to workshop details
          </Link>
        </div>

        <div className="reg-reveal max-w-2xl mb-10 sm:mb-12">
          <h1 className="display-lg text-[#14121B]">
            Register for the workshop
          </h1>
          <p className="body-lead text-[#4A4557] mt-3">
            {WORKSHOP.event.datesDisplay} · {WORKSHOP.brand.institutionShort} {WORKSHOP.brand.departmentShort}, Coimbatore.
            Complete your details, pay via UPI, and attach the screenshot.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left column — Essential Form Fields */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Participant details */}
            <section className="reg-reveal rounded-[26px] bg-white border border-[#14121B]/10 p-6 sm:p-8 space-y-5">
              <div className="pb-4 border-b border-[#14121B]/8">
                <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em] text-[#14121B]">
                  Participant details
                </h2>
                <p className="text-[0.86rem] text-[#5A5368] mt-1">
                  Used for workshop attendance, lab login, and your certificate.
                </p>
              </div>

              <div>
                <label htmlFor="field-fullName" className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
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
                {errors.fullName && (
                  <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="field-email" className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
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
                  {errors.email && (
                    <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="field-phone" className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
                    Mobile / WhatsApp number
                  </label>
                  <input
                    id="field-phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={`field-input ${errors.phone ? 'has-error' : ''}`}
                  />
                  {errors.phone && (
                    <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="field-category" className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
                  Participant category
                </label>
                <select
                  id="field-category"
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="field-input"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.value}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="field-organization" className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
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
                  {errors.organization && (
                    <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.organization}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="field-roleDetail" className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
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
                  {errors.roleDetail && (
                    <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.roleDetail}</p>
                  )}
                </div>
              </div>

              {/* Accommodation Dropdown (+₹500) */}
              <div className="pt-2">
                <label
                  htmlFor="field-needAccommodation"
                  className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5"
                >
                  Need accommodation?
                </label>
                <select
                  id="field-needAccommodation"
                  value={form.needAccommodation}
                  onChange={(e) => updateField('needAccommodation', e.target.value)}
                  className="field-input"
                >
                  <option value="No">No — Workshop only ({formatINR(WORKSHOP.fees.base)})</option>
                  <option value="Yes">
                    Yes — Add campus accommodation +{formatINR(WORKSHOP.fees.accommodation)} ({formatINR(WORKSHOP.fees.base + WORKSHOP.fees.accommodation)})
                  </option>
                </select>
                <p className="mt-1.5 text-[0.8rem] text-[#5A5368]">
                  {form.needAccommodation === 'Yes'
                    ? WORKSHOP.fees.accommodationNote
                    : 'Selecting Yes adds ₹500 to your UPI total.'}
                </p>
              </div>
            </section>

            {/* Step 2: Payment Proof */}
            <section className="reg-reveal rounded-[26px] bg-white border border-[#14121B]/10 p-6 sm:p-8 space-y-5">
              <div className="pb-4 border-b border-[#14121B]/8">
                <h2 className="text-[1.15rem] font-semibold tracking-[-0.02em] text-[#14121B]">
                  Payment verification
                </h2>
                <p className="text-[0.86rem] text-[#5A5368] mt-1">
                  Pay {formatINR(totalFee)} using the UPI details on the right, then enter the reference ID and upload the receipt screenshot.
                </p>
              </div>

              <div>
                <label
                  htmlFor="field-upiTransactionId"
                  className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5"
                >
                  UPI Transaction ID / UTR
                </label>
                <input
                  id="field-upiTransactionId"
                  type="text"
                  value={form.upiTransactionId}
                  onChange={(e) => updateField('upiTransactionId', e.target.value)}
                  placeholder="e.g., 436120984512"
                  className={`field-input font-mono-code ${errors.upiTransactionId ? 'has-error' : ''}`}
                />
                {errors.upiTransactionId && (
                  <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.upiTransactionId}</p>
                )}
              </div>

              <div>
                <label className="block text-[0.86rem] font-medium text-[#2E293B] mb-1.5">
                  Payment screenshot (PNG, JPG, WEBP · max {WORKSHOP.registration.maxFileSizeMB} MB)
                </label>

                {!screenshot ? (
                  <label
                    htmlFor="field-screenshot"
                    className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center cursor-pointer transition-colors ${
                      errors.screenshot
                        ? 'border-[#B42318] bg-[#FEF3F2]'
                        : 'border-[#14121B]/22 bg-[#F8F8FB] hover:border-[#5A2982]/60 hover:bg-[#F2ECF8]/55'
                    }`}
                  >
                    <Upload className="w-6 h-6 text-[#5A2982] mb-2" />
                    <span className="text-[0.94rem] font-medium text-[#14121B]">
                      Choose payment screenshot
                    </span>
                    <span className="text-[0.8rem] text-[#6A6479] mt-1">
                      Make sure amount ({formatINR(totalFee)}) and UTR are visible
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
                  <div className="rounded-2xl border border-[#14121B]/12 bg-[#F8F8FB] p-3 flex items-center gap-4">
                    <img
                      src={screenshot.previewUrl}
                      alt="Uploaded payment receipt preview"
                      className="h-20 w-20 rounded-xl object-cover border border-[#14121B]/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.9rem] font-medium text-[#14121B] truncate">
                        {screenshot.file.name}
                      </div>
                      <div className="text-[0.8rem] text-[#5A5368] mt-0.5">
                        {(screenshot.file.size / 1024).toFixed(0)} KB · Ready to upload
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearScreenshot}
                      aria-label="Remove screenshot"
                      className="h-9 w-9 rounded-full flex items-center justify-center text-[#5A5368] hover:bg-black/5 hover:text-[#B42318] transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {errors.screenshot && (
                  <p className="mt-1.5 text-[0.82rem] text-[#B42318]">{errors.screenshot}</p>
                )}
              </div>

              {submitError && (
                <div className="rounded-2xl border border-[#B42318]/25 bg-[#FEF3F2] px-4 py-3 text-[0.88rem] text-[#912018] flex items-start gap-2.5">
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
                  <>Submit registration ({formatINR(totalFee)})</>
                )}
              </button>

              {!WORKSHOP.registration.webhookUrl && (
                <p className="text-[0.78rem] text-[#6A6479] text-center">
                  Preview mode active: connect <span className="font-mono-code">webhookUrl</span> in{' '}
                  <span className="font-mono-code">src/data/workshop.js</span> to save to Google Sheets.
                </p>
              )}
            </section>
          </div>

          {/* Right column — Sticky Live Fee & UPI Panel */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-5 reg-reveal">
            <div className="rounded-[26px] overflow-hidden bg-white border border-[#120F1A]/12 shadow-[0_22px_54px_rgba(35,15,53,0.1)]">
              <div className="h-1.5 bg-gradient-to-r from-[#3B185A] via-[#5A2982] to-[#9158C7]" />
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#120F1A]/10">
                  <span className="text-[0.88rem] font-medium text-[#5A5368]">Total payable</span>
                  <span
                    ref={feeDisplayRef}
                    className="font-display text-[2.2rem] font-semibold tracking-[-0.04em] text-[#5A2982] tabular-nums leading-none"
                  >
                    {formatINR(totalFee)}
                  </span>
                </div>

              <div className="py-4 space-y-2 text-[0.9rem] border-b border-[#14121B]/10">
                <div className="flex justify-between text-[#393446]">
                  <span>Base workshop fee (2 days)</span>
                  <span className="tabular-nums font-medium">{formatINR(WORKSHOP.fees.base)}</span>
                </div>
                <div className="flex justify-between text-[#393446]">
                  <span>Accommodation</span>
                  <span className="tabular-nums font-medium">
                    {form.needAccommodation === 'Yes'
                      ? `+${formatINR(WORKSHOP.fees.accommodation)}`
                      : 'Not selected'}
                  </span>
                </div>
              </div>

              {/* UPI QR Block */}
              <div className="pt-6 text-center">
                <div className="mx-auto w-48 h-48 rounded-2xl border border-[#14121B]/12 bg-[#F8F8FB] flex flex-col items-center justify-center p-4 overflow-hidden">
                  {WORKSHOP.registration.upiQrImageUrl ? (
                    <img
                      src={WORKSHOP.registration.upiQrImageUrl}
                      alt={`UPI QR code to pay ${formatINR(totalFee)}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <>
                      <QrCode className="w-20 h-20 text-[#5A2982]" strokeWidth={1.35} />
                      <div className="text-[0.75rem] font-medium text-[#14121B] mt-2">
                        UPI QR Placeholder
                      </div>
                      <div className="text-[0.7rem] text-[#6A6479] mt-0.5 leading-snug">
                        Drop QR image in public/assets/upi-qr.png
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-4 text-[0.82rem] text-[#5A5368]">
                  Payee: <span className="font-medium text-[#14121B]">{WORKSHOP.registration.upiPayeeName}</span>
                </div>

                {/* Copyable UPI ID */}
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#14121B]/12 bg-[#F8F8FB] px-3.5 py-2.5">
                  <span className="font-mono-code text-[0.86rem] text-[#14121B] truncate">
                    {WORKSHOP.registration.upiId}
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
                  Open UPI app ({formatINR(totalFee)})
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F2EFF8] border border-[#5A2982]/14 p-5 text-[0.85rem] leading-relaxed text-[#361751]">
              <strong>21 &amp; 22 January 2027</strong> · {WORKSHOP.event.timeRange}. Your payment is verified manually against the UTR and screenshot before your final confirmation email is sent.
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
