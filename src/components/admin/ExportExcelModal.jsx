import { useState } from 'react';
import { FileSpreadsheet, X, Download } from 'lucide-react';
import { exportRegistrationsExcel } from '../../lib/excelExport';
import { logAdminActivity } from '../../lib/workshopApi';

export function ExportExcelModal({
  open,
  onClose,
  allRecords,
  filteredRecords,
  settings,
  actorEmail,
  onExported,
}) {
  const [scope, setScope] = useState('verified');
  const [includeFinance, setIncludeFinance] = useState(false);
  const [includeAccommodation, setIncludeAccommodation] = useState(true);

  if (!open) return null;

  const scopes = [
    { id: 'verified', label: 'Confirmed / Verified roster (Default)', list: allRecords.filter((r) => r.status === 'verified') },
    { id: 'pending', label: 'Pending verification only', list: allRecords.filter((r) => r.status === 'pending') },
    { id: 'filtered', label: 'Current filtered view', list: filteredRecords },
    { id: 'all', label: 'All completed submissions', list: allRecords },
  ];

  const selected = scopes.find((s) => s.id === scope) || scopes[0];

  const handleDownload = async () => {
    const filename = exportRegistrationsExcel({
      records: selected.list,
      scopeLabel: selected.label,
      includeFinance,
      includeAccommodation,
      settings,
    });
    await logAdminActivity({
      actorEmail,
      action: 'export_excel',
      reason: `${selected.label} (${selected.list.length} rows, ${includeFinance ? 'finance' : 'roster'})`,
    });
    onExported?.(`Downloaded ${filename}`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F0818]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-excel-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] bg-white border border-[#120F1A]/12 shadow-[0_28px_70px_rgba(12,6,24,0.3)] overflow-hidden">
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-[#ECFDF3] text-[#067647] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 id="export-excel-title" className="font-display text-[1.15rem] font-semibold text-[#120F1A]">
                  Export Excel (.xlsx)
                </h2>
                <p className="text-[0.8rem] text-[#686178]">Real downloadable Office workbook</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close export modal"
              className="h-9 w-9 rounded-full flex items-center justify-center text-[#5A5368] hover:bg-black/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-[0.82rem] font-semibold text-[#2E293B] mb-2">Choose rows to include</legend>
            {scopes.map((s) => (
              <label
                key={s.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition-colors ${
                  scope === s.id ? 'border-[#5A2982] bg-[#F6F1FC]' : 'border-[#120F1A]/12 hover:bg-[#F7F6FA]'
                }`}
              >
                <span className="flex items-center gap-2.5 text-[0.88rem] text-[#120F1A]">
                  <input
                    type="radio"
                    name="export-scope"
                    checked={scope === s.id}
                    onChange={() => setScope(s.id)}
                    className="accent-[#5A2982]"
                  />
                  {s.label}
                </span>
                <span className="font-mono-code text-[0.8rem] font-semibold text-[#5A2982]">
                  {s.list.length}
                </span>
              </label>
            ))}
          </fieldset>

          <div className="space-y-3 pt-2 border-t border-[#120F1A]/10">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeFinance}
                onChange={(e) => setIncludeFinance(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#5A2982] rounded"
              />
              <span className="text-[0.84rem] text-[#332E40] leading-snug">
                <strong>Include contact &amp; payment columns (Finance Export)</strong>
                <span className="block text-[0.76rem] text-[#686178] mt-0.5">
                  Unchecked omits email, phone, and UTR for volunteer-safe attendance printing.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAccommodation}
                onChange={(e) => setIncludeAccommodation(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#5A2982] rounded"
              />
              <span className="text-[0.84rem] text-[#332E40] leading-snug">
                <strong>Include separate Accommodation sheet</strong>
                <span className="block text-[0.76rem] text-[#686178] mt-0.5">
                  Accommodation totals stay separate from the ₹1,000 workshop revenue.
                </span>
              </span>
            </label>
          </div>
        </div>

        <div className="px-5 py-4 sm:px-6 bg-[#FAF9FC] border-t border-[#120F1A]/8 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary-quiet px-5 py-2.5 text-[0.88rem]">
            Cancel
          </button>
          <button type="button" onClick={handleDownload} className="btn-primary-violet px-5 py-2.5 text-[0.88rem]">
            <Download className="w-4 h-4" />
            Download .xlsx ({selected.list.length})
          </button>
        </div>
      </div>
    </div>
  );
}
