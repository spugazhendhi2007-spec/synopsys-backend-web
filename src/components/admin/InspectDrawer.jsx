import { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  Check,
  Mail,
  Trash2,
  ExternalLink,
  ZoomIn,
  BedDouble,
  Loader2,
  Phone,
} from 'lucide-react';
import { formatINR } from '../../data/workshop';
import { formatDateTimeIST } from '../../lib/accommodation';
import { getPaymentProofUrl } from '../../lib/workshopApi';
import { buildOfficialEmailDraft, copyRichEmail } from '../../lib/emailDraft';

const REJECT_PRESETS = [
  'Amount mismatch against bank record',
  'Invalid or unreadable UTR reference',
  'Duplicate payment reference submitted',
  'Credit not found in official account',
];

const ACCOM_STATUSES = [
  { value: 'requested', label: 'Requested' },
  { value: 'contacted', label: 'Contacted / Awaiting Payment' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function InspectDrawer({
  record,
  canDelete,
  onClose,
  onStatusChange,
  onAccommodationSave,
  onRequestDelete,
}) {
  const [proofUrl, setProofUrl] = useState('');
  const [proofLoading, setProofLoading] = useState(false);
  const [proofError, setProofError] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);

  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [busyStatus, setBusyStatus] = useState(false);

  const [copiedUtr, setCopiedUtr] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState('');
  const [copiedOnly, setCopiedOnly] = useState(false);
  const [showEmailPreview, setShowEmailPreview] = useState(false);

  const [accomStatus, setAccomStatus] = useState('requested');
  const [accomVerified, setAccomVerified] = useState('0');
  const [accomNote, setAccomNote] = useState('');
  const [savingAccom, setSavingAccom] = useState(false);

  useEffect(() => {
    if (!record) return;
    let alive = true;
    setShowRejectBox(false);
    setRejectReason(record.rejectionReason || REJECT_PRESETS[0]);
    setZoomOpen(false);
    setCopiedEmail('');
    setCopiedOnly(false);
    setShowEmailPreview(false);
    setAccomStatus(record.accommodationStatus || 'requested');
    setAccomVerified(String(record.accommodationVerifiedInr ?? 0));
    setAccomNote(record.accommodationNote || '');

    setProofUrl('');
    setProofError('');
    setProofLoading(true);
    getPaymentProofUrl(record)
      .then((url) => {
        if (alive) setProofUrl(url);
      })
      .catch((err) => {
        if (alive) setProofError(err?.message || 'Unable to load payment screenshot.');
      })
      .finally(() => {
        if (alive) setProofLoading(false);
      });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (zoomOpen) setZoomOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [record?.id]);

  if (!record) return null;

  const emailDraft = buildOfficialEmailDraft(record);

  const handleAction = async (nextStatus, reason = '') => {
    setBusyStatus(true);
    try {
      await onStatusChange(record, nextStatus, reason);
      setShowRejectBox(false);
    } finally {
      setBusyStatus(false);
    }
  };

  const handleCopyUtr = async () => {
    try {
      await navigator.clipboard.writeText(record.upiUtr);
      setCopiedUtr(true);
      setTimeout(() => setCopiedUtr(false), 1600);
    } catch {
      setCopiedUtr(false);
    }
  };

  const handleCopyOnlyEmail = async () => {
    const mode = await copyRichEmail(emailDraft);
    if (mode === 'rich' || mode === 'plain') {
      setCopiedOnly(true);
      setCopiedEmail('Formatted email copied — paste into Gmail (Ctrl+V) to keep bold headings & links.');
      setTimeout(() => setCopiedOnly(false), 2200);
      setTimeout(() => setCopiedEmail(''), 7000);
    } else {
      setCopiedEmail('Clipboard blocked — click Preview email below and copy manually.');
      setTimeout(() => setCopiedEmail(''), 7000);
    }
  };

  const handleQuickSendEmail = async () => {
    // Open Gmail synchronously inside the user gesture so Chrome popup blockers never block it
    const win = window.open(emailDraft.gmailComposeUrl, '_blank', 'noopener,noreferrer');
    const mode = await copyRichEmail(emailDraft);
    if (mode === 'rich') {
      setCopiedEmail('Formatted email copied — press Ctrl+V in Gmail, review, and click Send.');
    } else if (mode === 'plain') {
      setCopiedEmail('Email text copied — paste into Gmail, review, and click Send.');
    } else {
      setCopiedEmail(
        win
          ? 'Gmail opened. Copy the preview below and paste into Gmail to preserve bold formatting.'
          : 'Allow popups or open Gmail manually, then paste the formatted preview below.'
      );
    }
    setTimeout(() => setCopiedEmail(''), 7000);
  };

  const handleSaveAccom = async () => {
    setSavingAccom(true);
    try {
      await onAccommodationSave(record, {
        accommodationStatus: accomStatus,
        accommodationVerifiedInr: Number(accomVerified) || 0,
        accommodationNote: accomNote.trim(),
      });
    } finally {
      setSavingAccom(false);
    }
  };

  const statusBadge =
    record.status === 'verified'
      ? { label: 'Verified', cls: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]' }
      : record.status === 'rejected'
      ? { label: 'Rejected', cls: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]' }
      : { label: 'Pending Verification', cls: 'bg-[#FEF6E7] text-[#9A5B00] border-[#F7D794]' };

  return (
    <>
      <div
        className="fixed inset-0 z-[75] flex items-end lg:items-stretch lg:justify-end bg-[#0F0818]/55 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label={`Inspect registration ${record.regId}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full lg:max-w-xl max-h-[92vh] lg:max-h-none lg:h-full rounded-t-[28px] lg:rounded-none bg-white flex flex-col shadow-[0_-16px_60px_rgba(12,6,24,0.3)] lg:shadow-[-16px_0_60px_rgba(12,6,24,0.22)]">
          {/* Header */}
          <div className="shrink-0 px-5 py-4 sm:px-6 border-b border-[#120F1A]/10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code text-[0.78rem] font-semibold text-[#5A2982]">
                  {record.regId}
                </span>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.72rem] font-semibold border ${statusBadge.cls}`}>
                  {statusBadge.label}
                </span>
              </div>
              <h2 className="font-display text-[1.24rem] font-semibold text-[#120F1A] mt-1 truncate">
                {record.fullName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspection drawer"
              className="h-10 w-10 rounded-full flex items-center justify-center text-[#5A5368] hover:bg-black/5 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
            {/* Payment Screenshot Viewer */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[0.82rem] font-semibold text-[#2E293B]">
                  Payment Screenshot ({formatINR(record.eventFeeInr || 1000)})
                </h3>
                {proofUrl && (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="inline-flex items-center gap-1 text-[0.78rem] font-semibold text-[#5A2982] hover:underline"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    Zoom
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-[#120F1A]/12 bg-[#F7F6FA] overflow-hidden min-h-[220px] flex items-center justify-center">
                {proofLoading ? (
                  <div className="flex items-center gap-2 text-[0.86rem] text-[#5A5368] py-12">
                    <Loader2 className="w-4 h-4 animate-spin text-[#5A2982]" />
                    Loading private receipt...
                  </div>
                ) : proofError ? (
                  <div className="text-[0.84rem] text-[#B42318] p-5 text-center">{proofError}</div>
                ) : proofUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="w-full block cursor-zoom-in"
                    aria-label="Enlarge payment screenshot"
                  >
                    <img
                      src={proofUrl}
                      alt={`Payment proof for ${record.fullName}`}
                      className="w-full max-h-[380px] object-contain mx-auto bg-[#F7F6FA]"
                    />
                  </button>
                ) : (
                  <span className="text-[0.84rem] text-[#686178]">No screenshot attached</span>
                )}
              </div>

              {/* UTR Copy Bar */}
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#120F1A]/12 bg-white px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="text-[0.7rem] text-[#686178] block">UPI Transaction ID / UTR</span>
                  <span className="font-mono-code text-[0.9rem] font-semibold text-[#120F1A] truncate block">
                    {record.upiUtr}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUtr}
                  className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-[#5A2982] px-3 py-1.5 rounded-full hover:bg-[#F2ECF8] shrink-0"
                >
                  {copiedUtr ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedUtr ? 'Copied' : 'Copy'}
                </button>
              </div>
            </section>

            {/* Quick Verification Actions */}
            <section className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={busyStatus || record.status === 'verified'}
                  onClick={() => handleAction('verified')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-3 text-[0.84rem] font-semibold bg-[#067647] text-white hover:bg-[#05603A] disabled:opacity-45 disabled:cursor-not-allowed press-tactile"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Verify
                </button>
                <button
                  type="button"
                  disabled={busyStatus || record.status === 'pending'}
                  onClick={() => handleAction('pending')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-3 text-[0.84rem] font-semibold bg-[#FEF6E7] text-[#9A5B00] border border-[#F2D399] hover:bg-[#FDECC8] disabled:opacity-45 disabled:cursor-not-allowed press-tactile"
                >
                  <Clock className="w-4 h-4" />
                  Mark Pending
                </button>
                <button
                  type="button"
                  disabled={busyStatus}
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-3 text-[0.86rem] font-semibold bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA] hover:bg-[#FEE4E2] press-tactile"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
              </div>

              {showRejectBox && (
                <div className="rounded-2xl border border-[#FECDCA] bg-[#FEF3F2]/70 p-4 space-y-2.5">
                  <div className="text-[0.8rem] font-semibold text-[#912018]">Rejection reason</div>
                  <div className="flex flex-wrap gap-1.5">
                    {REJECT_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRejectReason(preset)}
                        className="text-[0.74rem] px-2.5 py-1 rounded-full border border-[#FECDCA] bg-white text-[#912018] hover:bg-[#FEE4E2]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter concise reason..."
                    className="field-input py-2 text-[0.86rem]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(false)}
                      className="text-[0.82rem] font-medium px-3 py-1.5 text-[#5A5368]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busyStatus || !rejectReason.trim()}
                      onClick={() => handleAction('rejected', rejectReason)}
                      className="rounded-full bg-[#B42318] text-white px-4 py-1.5 text-[0.82rem] font-semibold disabled:opacity-50"
                    >
                      Confirm Reject
                    </button>
                  </div>
                </div>
              )}

              {record.rejectionReason && record.status === 'rejected' && (
                <div className="rounded-xl bg-[#FEF3F2] border border-[#FECDCA] px-3.5 py-2.5 text-[0.82rem] text-[#912018]">
                  <strong>Rejection reason:</strong> {record.rejectionReason}
                </div>
              )}

              {record.status === 'verified' && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleQuickSendEmail}
                    className="btn-primary-violet w-full py-2.5 text-[0.84rem]"
                  >
                    <Mail className="w-4 h-4" />
                    Send Email
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyOnlyEmail}
                    className="btn-secondary-quiet w-full py-2.5 text-[0.84rem]"
                  >
                    {copiedOnly ? <Check className="w-4 h-4 text-[#067647]" /> : <Copy className="w-4 h-4" />}
                    {copiedOnly ? 'Copied' : 'Copy Email'}
                  </button>
                </div>
              )}
            </section>

            {/* Participant Info */}
            <section className="rounded-2xl border border-[#120F1A]/10 p-4 space-y-2.5 text-[0.86rem]">
              <h3 className="text-[0.8rem] font-semibold text-[#5A2982] mb-1">Participant details</h3>
              <div className="flex justify-between gap-3">
                <span className="text-[#686178]">Category</span>
                <span className="font-medium text-[#120F1A] text-right">{record.category}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#686178]">Organization</span>
                <span className="font-medium text-[#120F1A] text-right">{record.organization}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#686178]">Dept / Role</span>
                <span className="font-medium text-[#120F1A] text-right">{record.roleDetail}</span>
              </div>
              <div className="flex justify-between gap-3 items-center">
                <span className="text-[#686178]">Email</span>
                <a href={`mailto:${record.email}`} className="font-medium text-[#5A2982] hover:underline break-all text-right">
                  {record.email}
                </a>
              </div>
              <div className="flex justify-between gap-3 items-center">
                <span className="text-[#686178]">Phone</span>
                <a href={`tel:${record.phone}`} className="inline-flex items-center gap-1 font-mono-code font-medium text-[#5A2982] hover:underline">
                  <Phone className="w-3 h-3" />
                  {record.phone}
                </a>
              </div>
              <div className="flex justify-between gap-3 pt-2 border-t border-[#120F1A]/8 text-[0.78rem]">
                <span className="text-[#686178]">Submitted</span>
                <span className="text-[#484256]">{formatDateTimeIST(record.createdAt)}</span>
              </div>
              {record.reviewedBy && (
                <div className="flex justify-between gap-3 text-[0.78rem]">
                  <span className="text-[#686178]">Last reviewed</span>
                  <span className="text-[#484256] text-right">
                    {record.reviewedBy} · {formatDateTimeIST(record.reviewedAt)}
                  </span>
                </div>
              )}
            </section>

            {/* Separate Accommodation Control */}
            {record.needAccommodation && (
              <section className="rounded-2xl border border-[#5A2982]/22 bg-[#F6F1FC]/65 p-4 space-y-3 text-[0.85rem]">
                <div className="flex items-center gap-2 font-semibold text-[#5A2982]">
                  <BedDouble className="w-4 h-4" />
                  Accommodation request (separate from event fee)
                </div>
                <div className="grid grid-cols-2 gap-2 text-[0.8rem]">
                  <div>
                    <span className="text-[#686178] block">Check-in</span>
                    <span className="font-medium text-[#120F1A]">{formatDateTimeIST(record.accommodationCheckIn)}</span>
                  </div>
                  <div>
                    <span className="text-[#686178] block">Check-out</span>
                    <span className="font-medium text-[#120F1A]">{formatDateTimeIST(record.accommodationCheckOut)}</span>
                  </div>
                  <div>
                    <span className="text-[#686178] block">24h periods</span>
                    <span className="font-semibold text-[#120F1A]">{record.accommodationPeriods}</span>
                  </div>
                  <div>
                    <span className="text-[#686178] block">Indicative stay fee</span>
                    <span className="font-semibold text-[#5A2982]">{formatINR(record.accommodationEstimatedInr)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#5A2982]/15">
                  <div>
                    <label className="text-[0.74rem] text-[#484256] font-medium block mb-1">Stay status</label>
                    <select
                      value={accomStatus}
                      onChange={(e) => setAccomStatus(e.target.value)}
                      className="field-input py-2 text-[0.84rem]"
                    >
                      {ACCOM_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[0.74rem] text-[#484256] font-medium block mb-1">Stay fee verified (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={accomVerified}
                      onChange={(e) => setAccomVerified(e.target.value)}
                      className="field-input py-2 text-[0.84rem]"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={accomNote}
                  onChange={(e) => setAccomNote(e.target.value)}
                  placeholder="Volunteer note (room / call status / ref)"
                  className="field-input py-2 text-[0.84rem]"
                />
                <button
                  type="button"
                  onClick={handleSaveAccom}
                  disabled={savingAccom}
                  className="btn-secondary-quiet w-full py-2 text-[0.84rem]"
                >
                  {savingAccom ? 'Saving...' : 'Update accommodation status'}
                </button>
              </section>
            )}

            {/* Quick Send Confirmation Email (manual send in Gmail with preserved rich HTML) */}
            <section className="rounded-2xl border border-[#120F1A]/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[0.84rem] font-semibold text-[#120F1A] flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#5A2982]" />
                  {record.status === 'verified' ? 'Confirmation email' : 'Communication draft'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEmailPreview((v) => !v)}
                  className="text-[0.74rem] font-semibold text-[#5A2982] hover:underline"
                >
                  {showEmailPreview ? 'Hide preview' : 'Preview email'}
                </button>
              </div>
              <div className="text-[0.78rem] text-[#5A5368] space-y-0.5">
                <div>
                  To: <span className="text-[#120F1A] font-medium break-all">{emailDraft.to}</span>
                </div>
                <div>
                  Subject: <span className="text-[#120F1A] font-medium">{emailDraft.subject}</span>
                </div>
              </div>

              {record.status === 'verified' ? (
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                  <button
                    type="button"
                    onClick={handleQuickSendEmail}
                    className="btn-primary-violet w-full py-2.5 text-[0.85rem]"
                  >
                    <Mail className="w-4 h-4" />
                    Send Confirmation Email
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyOnlyEmail}
                    className="btn-secondary-quiet py-2.5 px-4 text-[0.84rem] whitespace-nowrap"
                  >
                    {copiedOnly ? <Check className="w-4 h-4 text-[#067647]" /> : <Copy className="w-4 h-4" />}
                    {copiedOnly ? 'Copied' : 'Copy Email'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                  <button
                    type="button"
                    onClick={handleQuickSendEmail}
                    className="btn-secondary-quiet w-full py-2.5 text-[0.84rem]"
                  >
                    <Mail className="w-4 h-4" />
                    {record.status === 'rejected' ? 'Send Verification Issue Email' : 'Send Pending Notice'}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyOnlyEmail}
                    className="btn-secondary-quiet py-2.5 px-4 text-[0.84rem] whitespace-nowrap"
                  >
                    {copiedOnly ? <Check className="w-4 h-4 text-[#067647]" /> : <Copy className="w-4 h-4" />}
                    {copiedOnly ? 'Copied' : 'Copy Email'}
                  </button>
                </div>
              )}

              {copiedEmail && (
                <div className="rounded-xl bg-[#ECFDF3] border border-[#ABEFC6] px-3 py-2 text-[0.76rem] text-[#067647] font-medium flex items-start gap-2">
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{copiedEmail}</span>
                </div>
              )}

              {!copiedEmail && (
                <p className="text-[0.72rem] text-[#686178] leading-snug">
                  One click copies the full rich-formatted email (bold headings &amp; clickable links) and opens Gmail with recipient and subject pre-filled. Press <strong>Ctrl+V</strong>, review, and click Send.
                </p>
              )}

              {showEmailPreview && (
                <div
                  className="rounded-xl border border-[#120F1A]/12 bg-[#FAF9FC] p-4 max-h-80 overflow-y-auto text-[0.8rem]"
                  dangerouslySetInnerHTML={{ __html: emailDraft.htmlBody }}
                />
              )}
            </section>
          </div>

          {/* Sticky Footer with Separated Destructive Delete */}
          {canDelete && (
            <div className="shrink-0 px-5 py-3.5 sm:px-6 border-t border-[#120F1A]/10 bg-[#FAF9FC] flex items-center justify-between gap-3">
              <span className="text-[0.76rem] text-[#686178]">Destructive action (3s hold)</span>
              <button
                type="button"
                onClick={() => onRequestDelete(record)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDCA] bg-[#FEF3F2] hover:bg-[#FEE4E2] text-[#B42318] px-4 py-2 text-[0.84rem] font-semibold press-tactile"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full-screen Receipt Zoom Lightbox */}
      {zoomOpen && proofUrl && (
        <div
          className="fixed inset-0 z-[95] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed payment screenshot"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom preview"
            className="absolute top-4 right-4 h-11 w-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={proofUrl}
            alt="Zoomed payment screenshot"
            className="max-w-full max-h-[90vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
