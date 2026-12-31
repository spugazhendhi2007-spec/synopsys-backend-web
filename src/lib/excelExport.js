import * as XLSX from 'xlsx';
import { WORKSHOP } from '../data/workshop';
import { formatDateTimeIST } from './accommodation';

/**
 * Neutralize Excel formula injection per Master Prompt §8:
 * Any participant-entered string starting with =, +, -, @, tab, or CR is prefixed with `'`.
 */
function safeText(val) {
  const str = String(val ?? '').trim();
  if (/^[=+\-@\t\r]/.test(str)) return `'${str}`;
  return str;
}

function forceTextColumn(ws, colIndexes, rowCount) {
  for (let r = 1; r <= rowCount; r++) {
    for (const c of colIndexes) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (ws[addr]) {
        ws[addr].t = 's';
        ws[addr].z = '@';
      }
    }
  }
}

function applySheetPolish(ws, widths, lastRow, lastCol) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
  ws['!autofilter'] = {
    ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, lastRow), c: Math.max(0, lastCol) } }),
  };
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };
}

/**
 * Generates and downloads a real Office-compatible .xlsx workbook.
 * Strictly separates Event Registration Fee totals from Optional Accommodation totals.
 */
export function exportRegistrationsExcel({
  records,
  scopeLabel,
  includeFinance = false,
  includeAccommodation = true,
  settings,
}) {
  const wb = XLSX.utils.book_new();
  const exportedAt = formatDateTimeIST(new Date().toISOString());

  const verifiedCount = records.filter((r) => r.status === 'verified').length;
  const pendingCount = records.filter((r) => r.status === 'pending').length;
  const rejectedCount = records.filter((r) => r.status === 'rejected').length;
  const verifiedRevenue = records
    .filter((r) => r.status === 'verified')
    .reduce((sum, r) => sum + Number(r.eventFeeInr || 0), 0);
  const pendingRevenue = records
    .filter((r) => r.status === 'pending')
    .reduce((sum, r) => sum + Number(r.eventFeeInr || 0), 0);

  const accomRows = records.filter((r) => r.needAccommodation);
  const accomEstTotal = accomRows
    .filter((r) => r.accommodationStatus !== 'cancelled')
    .reduce((sum, r) => sum + Number(r.accommodationEstimatedInr || 0), 0);
  const accomVerifiedTotal = accomRows
    .reduce((sum, r) => sum + Number(r.accommodationVerifiedInr || 0), 0);

  // Sheet 1: Summary
  const summaryData = [
    ['Metric', 'Value'],
    ['Event', WORKSHOP.brand.title],
    ['Organizer', `${WORKSHOP.brand.department}, ${WORKSHOP.brand.institution}`],
    ['Event Dates', WORKSHOP.event.datesDisplay],
    ['Session Window', `${WORKSHOP.event.timeRange} (IST)`],
    ['Tools Covered', 'dc_shell & icc2_shell'],
    ['Export Scope', scopeLabel],
    ['Export Mode', includeFinance ? 'Finance Export (with contacts & UTR)' : 'Roster Export (volunteer-safe)'],
    ['Exported At (IST)', exportedAt],
    ['Seat Capacity', settings?.seatCapacity ?? WORKSHOP.event.seatsTotal],
    ['Records Included', records.length],
    ['Verified / Confirmed', verifiedCount],
    ['Pending Verification', pendingCount],
    ['Rejected', rejectedCount],
    ['Verified Event Fee Total (INR)', verifiedRevenue],
    ['Pending Event Fee Total (INR)', pendingRevenue],
    ['Accommodation Requests (Separate)', accomRows.length],
    ['Accommodation Indicative Total (INR)', accomEstTotal],
    ['Accommodation Verified Separately (INR)', accomVerifiedTotal],
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 36 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

  // Sheet 2: Participants
  const participantHeader = includeFinance
    ? [
        'Registration ID',
        'Full Name',
        'Category',
        'Organization',
        'Department / Role',
        'Email',
        'Phone',
        'Status',
        'Event Fee (INR)',
        'UPI UTR',
        'Need Accommodation',
        'Submitted (IST)',
      ]
    : [
        'Registration ID',
        'Full Name',
        'Category',
        'Organization',
        'Department / Role',
        'Status',
        'Need Accommodation',
        'Submitted (IST)',
      ];

  const participantBody = records.map((r) =>
    includeFinance
      ? [
          safeText(r.regId),
          safeText(r.fullName),
          safeText(r.category),
          safeText(r.organization),
          safeText(r.roleDetail),
          safeText(r.email),
          safeText(r.phone),
          safeText(r.status.toUpperCase()),
          Number(r.eventFeeInr || 0),
          safeText(r.upiUtr),
          r.needAccommodation ? 'Yes' : 'No',
          formatDateTimeIST(r.createdAt),
        ]
      : [
          safeText(r.regId),
          safeText(r.fullName),
          safeText(r.category),
          safeText(r.organization),
          safeText(r.roleDetail),
          safeText(r.status.toUpperCase()),
          r.needAccommodation ? 'Yes' : 'No',
          formatDateTimeIST(r.createdAt),
        ]
  );

  const partWs = XLSX.utils.aoa_to_sheet([participantHeader, ...participantBody]);
  forceTextColumn(partWs, includeFinance ? [0, 6, 9] : [0], participantBody.length);
  applySheetPolish(
    partWs,
    includeFinance
      ? [20, 26, 20, 34, 24, 28, 16, 14, 16, 20, 18, 22]
      : [20, 26, 20, 34, 24, 14, 18, 22],
    participantBody.length,
    participantHeader.length - 1
  );
  XLSX.utils.book_append_sheet(wb, partWs, 'Participants');

  // Sheet 3: Payment Review (finance export only)
  if (includeFinance) {
    const payHeader = [
      'Registration ID',
      'Full Name',
      'Event Fee (INR)',
      'UPI UTR',
      'Payment Status',
      'Reviewed By',
      'Reviewed At (IST)',
      'Rejection Reason',
      'Consent Version',
      'Submitted (IST)',
    ];
    const payBody = records.map((r) => [
      safeText(r.regId),
      safeText(r.fullName),
      Number(r.eventFeeInr || 0),
      safeText(r.upiUtr),
      safeText(r.status.toUpperCase()),
      safeText(r.reviewedBy || '—'),
      formatDateTimeIST(r.reviewedAt),
      safeText(r.rejectionReason || ''),
      safeText(r.consentVersion || ''),
      formatDateTimeIST(r.createdAt),
    ]);
    const payWs = XLSX.utils.aoa_to_sheet([payHeader, ...payBody]);
    forceTextColumn(payWs, [0, 3], payBody.length);
    applySheetPolish(payWs, [20, 26, 16, 22, 16, 26, 22, 36, 16, 22], payBody.length, payHeader.length - 1);
    XLSX.utils.book_append_sheet(wb, payWs, 'Payment Review');
  }

  // Sheet 4: Accommodation (strictly separate from event admission fee totals)
  if (includeAccommodation) {
    const accomHeader = includeFinance
      ? [
          'Registration ID',
          'Full Name',
          'Phone',
          'Email',
          'Planned Check-in (IST)',
          'Planned Check-out (IST)',
          '24h Periods',
          'Indicative Stay Fee (INR)',
          'Verified Separately (INR)',
          'Accommodation Status',
          'Volunteer Note',
        ]
      : [
          'Registration ID',
          'Full Name',
          'Planned Check-in (IST)',
          'Planned Check-out (IST)',
          '24h Periods',
          'Accommodation Status',
        ];
    const accomBody = accomRows.map((r) =>
      includeFinance
        ? [
            safeText(r.regId),
            safeText(r.fullName),
            safeText(r.phone),
            safeText(r.email),
            formatDateTimeIST(r.accommodationCheckIn),
            formatDateTimeIST(r.accommodationCheckOut),
            Number(r.accommodationPeriods || 0),
            Number(r.accommodationEstimatedInr || 0),
            Number(r.accommodationVerifiedInr || 0),
            safeText(r.accommodationStatus.toUpperCase()),
            safeText(r.accommodationNote || ''),
          ]
        : [
            safeText(r.regId),
            safeText(r.fullName),
            formatDateTimeIST(r.accommodationCheckIn),
            formatDateTimeIST(r.accommodationCheckOut),
            Number(r.accommodationPeriods || 0),
            safeText(r.accommodationStatus.toUpperCase()),
          ]
    );
    const accomWs = XLSX.utils.aoa_to_sheet([accomHeader, ...accomBody]);
    forceTextColumn(accomWs, includeFinance ? [0, 2] : [0], accomBody.length);
    applySheetPolish(
      accomWs,
      includeFinance ? [20, 26, 16, 28, 22, 22, 12, 22, 22, 20, 32] : [20, 26, 22, 22, 12, 20],
      accomBody.length,
      accomHeader.length - 1
    );
    XLSX.utils.book_append_sheet(wb, accomWs, 'Accommodation');
  }

  const slugScope = scopeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `siet-asic-physical-design-2027-${slugScope}-${dateStamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}
