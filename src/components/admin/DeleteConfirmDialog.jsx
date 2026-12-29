import { useEffect, useState, useRef } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { formatINR } from '../../data/workshop';
import { requestDeleteToken, deleteRegistrationPermanently } from '../../lib/workshopApi';

/**
 * Mandatory Non-Skippable 3-Second Permanent Delete Dialog (per User + Master Prompt §6.1).
 *
 * - Red "Permanently Delete" button stays disabled for 3 full seconds on EVERY open.
 * - Shows countdown: (3s) -> (2s) -> (1s) -> enabled.
 * - Requests a record-bound server token on open so even bypassing the UI timer fails server-side.
 * - Never auto-deletes when the countdown finishes.
 */
export function DeleteConfirmDialog({ record, actorEmail, onClose, onDeleted }) {
  const [secondsLeft, setSecondsLeft] = useState(3);
  const [token, setToken] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [reason, setReason] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!record) return undefined;

    let alive = true;
    setSecondsLeft(3);
    setToken('');
    setTokenError('');
    setReason('');
    setDeleteError('');
    setDeleting(false);

    // Focus Cancel safely on open
    setTimeout(() => cancelBtnRef.current?.focus(), 40);

    // Request server-bound timestamped delete token
    requestDeleteToken(record.id)
      .then((res) => {
        if (alive) setToken(res.token);
      })
      .catch((err) => {
        if (alive) setTokenError(err?.message || 'Unable to authorize deletion.');
      });

    // Strict 3-second countdown (3 -> 2 -> 1 -> 0)
    const openedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsedSec = (Date.now() - openedAt) / 1000;
      const remain = Math.max(0, Math.ceil(3 - elapsedSec));
      if (alive) setSecondsLeft(remain);
      if (remain <= 0) window.clearInterval(timer);
    }, 120);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [record?.id]);

  if (!record) return null;

  const canDelete = secondsLeft === 0 && Boolean(token) && !deleting && !tokenError;

  const handleConfirmDelete = async () => {
    if (!canDelete) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteRegistrationPermanently(record, token, reason, actorEmail);
      onDeleted(record);
    } catch (err) {
      setDeleteError(err?.message || 'Could not delete this registration.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F0818]/65 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      aria-describedby="delete-dialog-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] bg-white border border-[#120F1A]/12 shadow-[0_28px_70px_rgba(12,6,24,0.34)] overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-[#FEF3F2] text-[#B42318] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 id="delete-dialog-title" className="font-display text-[1.15rem] font-semibold text-[#120F1A]">
                  Confirm permanent delete
                </h2>
                <p className="font-mono-code text-[0.78rem] text-[#686178] mt-0.5">
                  {record.regId}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              aria-label="Close delete confirmation"
              className="h-9 w-9 rounded-full flex items-center justify-center text-[#5A5368] hover:bg-black/5 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div id="delete-dialog-desc" className="mt-4 space-y-3 text-[0.9rem] leading-relaxed text-[#393446]">
            <p className="font-medium text-[#912018] bg-[#FEF3F2] border border-[#FECDCA] rounded-xl px-3.5 py-2.5">
              This will be deleted permanently. This registration and its associated payment evidence will be removed and cannot be undone.
            </p>

            <div className="rounded-xl bg-[#F7F6FA] border border-[#120F1A]/8 px-3.5 py-2.5 text-[0.84rem] space-y-1">
              <div className="flex justify-between gap-2">
                <span className="text-[#686178]">Participant</span>
                <span className="font-semibold text-[#120F1A] text-right">{record.fullName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#686178]">Status</span>
                <span className="font-semibold uppercase text-[0.76rem] text-[#5A2982]">{record.status}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#686178]">Event fee submitted</span>
                <span className="font-semibold tabular-nums">{formatINR(record.eventFeeInr || 1000)}</span>
              </div>
            </div>

            {(record.status === 'verified' || record.status === 'pending') && (
              <p className="text-[0.8rem] text-[#7A4F01] bg-[#FEF6E7] border border-[#F2D399] rounded-xl px-3.5 py-2">
                Note: This record has submitted or verified payment evidence. Deleting a registration does <strong>not</strong> refund money.
              </p>
            )}

            <div>
              <label htmlFor="delete-reason-input" className="block text-[0.8rem] font-medium text-[#484256] mb-1">
                Reason (optional, saved to activity log)
              </label>
              <input
                id="delete-reason-input"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Duplicate test submission"
                className="field-input py-2.5 text-[0.88rem]"
              />
            </div>

            {(tokenError || deleteError) && (
              <p className="text-[0.82rem] text-[#B42318] font-medium">{tokenError || deleteError}</p>
            )}
          </div>
        </div>

        <div className="px-5 py-4 sm:px-6 bg-[#FAF9FC] border-t border-[#120F1A]/8 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="btn-secondary-quiet w-full sm:w-auto px-5 py-3 text-[0.9rem]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={!canDelete}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[0.9rem] font-semibold transition-all ${
              canDelete
                ? 'bg-[#B42318] text-white hover:bg-[#912018] shadow-[0_8px_20px_rgba(180,35,24,0.28)] cursor-pointer press-tactile'
                : 'bg-[#E4E1EA] text-[#6E677D] cursor-not-allowed'
            }`}
          >
            {deleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                {secondsLeft > 0 ? `Permanently Delete (${secondsLeft}s)` : 'Permanently Delete'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
