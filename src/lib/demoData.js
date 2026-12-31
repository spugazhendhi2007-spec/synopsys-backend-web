/**
 * Realistic synthetic preview data — used ONLY when VITE_SUPABASE_URL is not configured.
 * Zero real personal data. Allows full offline/preview testing of every admin workflow.
 */

export function buildDemoReceiptDataUrl({ name, utr, amount = 1000, dateLabel = '29 Dec 2026, 09:12 AM' }) {
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="520" height="720" viewBox="0 0 520 720">
  <defs>
    <linearGradient id="hdr" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2B1242"/>
      <stop offset="100%" stop-color="#5A2982"/>
    </linearGradient>
  </defs>
  <rect width="520" height="720" rx="28" fill="#F7F6FA"/>
  <rect x="20" y="20" width="480" height="680" rx="24" fill="#FFFFFF" stroke="#E6E1EE" stroke-width="2"/>
  <rect x="20" y="20" width="480" height="190" rx="24" fill="url(#hdr)"/>
  <circle cx="260" cy="88" r="28" fill="#22C55E"/>
  <path d="M247 88 L256 97 L274 79" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="260" y="146" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="18" font-weight="600">UPI Payment Successful</text>
  <text x="260" y="182" text-anchor="middle" fill="#EBD9FF" font-family="system-ui, sans-serif" font-size="13">Sample Receipt Preview — Demo Mode</text>

  <text x="260" y="278" text-anchor="middle" fill="#140B21" font-family="system-ui, sans-serif" font-size="52" font-weight="700">₹${esc(Number(amount).toLocaleString('en-IN'))}.00</text>
  <text x="260" y="310" text-anchor="middle" fill="#5A5368" font-family="system-ui, sans-serif" font-size="15">Paid to SIET Dept of EE VDT</text>
  <text x="260" y="334" text-anchor="middle" fill="#6D369C" font-family="monospace" font-size="14">demo@upi</text>

  <line x1="56" y1="368" x2="464" y2="368" stroke="#E6E1EE" stroke-width="2" stroke-dasharray="6 6"/>

  <text x="64" y="418" fill="#686178" font-family="system-ui, sans-serif" font-size="13">Paid by</text>
  <text x="456" y="418" text-anchor="end" fill="#120F1A" font-family="system-ui, sans-serif" font-size="14" font-weight="600">${esc(name)}</text>

  <text x="64" y="468" fill="#686178" font-family="system-ui, sans-serif" font-size="13">UPI Ref / UTR</text>
  <text x="456" y="468" text-anchor="end" fill="#5A2982" font-family="monospace" font-size="15" font-weight="600">${esc(utr)}</text>

  <text x="64" y="518" fill="#686178" font-family="system-ui, sans-serif" font-size="13">Date &amp; Time</text>
  <text x="456" y="518" text-anchor="end" fill="#120F1A" font-family="system-ui, sans-serif" font-size="14">${esc(dateLabel)}</text>

  <text x="64" y="568" fill="#686178" font-family="system-ui, sans-serif" font-size="13">Note</text>
  <text x="456" y="568" text-anchor="end" fill="#120F1A" font-family="system-ui, sans-serif" font-size="13">SIET ASIC PD Workshop</text>

  <rect x="60" y="612" width="400" height="54" rx="14" fill="#F2ECF8"/>
  <text x="260" y="644" text-anchor="middle" fill="#4A206D" font-family="system-ui, sans-serif" font-size="12" font-weight="600">SYNTHETIC DEMO RECEIPT · NOT A BANK RECORD</text>
</svg>`.trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEMO_INITIAL_SETTINGS = {
  id: 'synopsys-2027',
  eventName: 'ASIC Physical Design Workshop Using Synopsys EDA Tools',
  isOpen: true,
  closedReason: '',
  opensAt: '2026-12-26T00:00:00+05:30',
  closesAt: '2027-01-18T23:59:59+05:30',
  seatCapacity: 60,
  eventFeeInr: 1000,
  accommodationEnabled: true,
  accommodationRatePer24h: 500,
  updatedAt: '2026-12-29T08:30:00+05:30',
};

export const DEMO_INITIAL_REGISTRATIONS = [
  {
    id: 'demo-reg-1',
    regId: 'SIET-SYN27-0001',
    fullName: 'Ananya Krishnan',
    email: 'ananya.k@example.edu',
    phone: '09840122334',
    category: 'Student',
    organization: 'Sri Shakthi Institute of Engineering and Technology',
    roleDetail: 'EE (VDT) · III Year',
    eventFeeInr: 1000,
    upiUtr: '636319284501',
    paymentProofPath: 'demo://receipt-1',
    status: 'pending',
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    consentVersion: 'v1.0-2027',
    consentAt: '2026-12-29T08:42:00+05:30',
    needAccommodation: true,
    accommodationCheckIn: '2027-01-22T08:30:00+05:30',
    accommodationCheckOut: '2027-01-23T18:00:00+05:30',
    accommodationPeriods: 2,
    accommodationEstimatedInr: 1000,
    accommodationStatus: 'requested',
    accommodationVerifiedInr: 0,
    accommodationNote: 'Prefers campus hostel block.',
    createdAt: '2026-12-29T08:42:00+05:30',
  },
  {
    id: 'demo-reg-2',
    regId: 'SIET-SYN27-0002',
    fullName: 'Karthik Subramanian',
    email: 'karthik.s@siliconlab-demo.com',
    phone: '09443055667',
    category: 'Industry Professional',
    organization: 'NovaChip Technologies (Sample)',
    roleDetail: 'Physical Design Engineer · 2 yrs',
    eventFeeInr: 1000,
    upiUtr: '636319284899',
    paymentProofPath: 'demo://receipt-2',
    status: 'pending',
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    consentVersion: 'v1.0-2027',
    consentAt: '2026-12-29T07:15:00+05:30',
    needAccommodation: false,
    accommodationCheckIn: null,
    accommodationCheckOut: null,
    accommodationPeriods: 0,
    accommodationEstimatedInr: 0,
    accommodationStatus: 'none',
    accommodationVerifiedInr: 0,
    accommodationNote: '',
    createdAt: '2026-12-29T07:15:00+05:30',
  },
  {
    id: 'demo-reg-3',
    regId: 'SIET-SYN27-0003',
    fullName: 'Dr. Meenakshi Sundaram',
    email: 'meenakshi.vlsi@example.edu',
    phone: '09894077881',
    category: 'Faculty',
    organization: 'PSG Tech (Sample)',
    roleDetail: 'Assistant Professor, ECE',
    eventFeeInr: 1000,
    upiUtr: '636218004120',
    paymentProofPath: 'demo://receipt-3',
    status: 'verified',
    rejectionReason: null,
    reviewedBy: 'supervisor@siet.ac.in',
    reviewedAt: '2026-12-28T16:20:00+05:30',
    consentVersion: 'v1.0-2027',
    consentAt: '2026-12-28T14:05:00+05:30',
    needAccommodation: true,
    accommodationCheckIn: '2027-01-21T18:00:00+05:30',
    accommodationCheckOut: '2027-01-22T18:00:00+05:30',
    accommodationPeriods: 1,
    accommodationEstimatedInr: 500,
    accommodationStatus: 'contacted',
    accommodationVerifiedInr: 0,
    accommodationNote: 'Called — awaiting separate hostel UPI transfer.',
    createdAt: '2026-12-28T14:05:00+05:30',
  },
  {
    id: 'demo-reg-4',
    regId: 'SIET-SYN27-0004',
    fullName: 'Pranav Ramesh',
    email: 'pranav.r@example.edu',
    phone: '09789011223',
    category: 'Student',
    organization: 'Anna University Regional Campus (Sample)',
    roleDetail: 'M.E. VLSI Design · I Year',
    eventFeeInr: 1000,
    upiUtr: '636115772340',
    paymentProofPath: 'demo://receipt-4',
    status: 'verified',
    rejectionReason: null,
    reviewedBy: 'supervisor@siet.ac.in',
    reviewedAt: '2026-12-28T11:48:00+05:30',
    consentVersion: 'v1.0-2027',
    consentAt: '2026-12-27T19:30:00+05:30',
    needAccommodation: true,
    accommodationCheckIn: '2027-01-22T09:00:00+05:30',
    accommodationCheckOut: '2027-01-23T09:00:00+05:30',
    accommodationPeriods: 1,
    accommodationEstimatedInr: 500,
    accommodationStatus: 'confirmed',
    accommodationVerifiedInr: 500,
    accommodationNote: 'Separate stay payment verified.',
    createdAt: '2026-12-27T19:30:00+05:30',
  },
  {
    id: 'demo-reg-5',
    regId: 'SIET-SYN27-0005',
    fullName: 'Vikramaditya Nair',
    email: 'vikram.nair@example.com',
    phone: '09600133445',
    category: 'Student',
    organization: 'CIT Coimbatore (Sample)',
    roleDetail: 'ECE · IV Year',
    eventFeeInr: 1000,
    upiUtr: '636099110022',
    paymentProofPath: 'demo://receipt-5',
    status: 'rejected',
    rejectionReason: 'Amount mismatch — only ₹500 received in bank statement.',
    reviewedBy: 'supervisor@siet.ac.in',
    reviewedAt: '2026-12-27T16:10:00+05:30',
    consentVersion: 'v1.0-2027',
    consentAt: '2026-12-27T12:04:00+05:30',
    needAccommodation: false,
    accommodationCheckIn: null,
    accommodationCheckOut: null,
    accommodationPeriods: 0,
    accommodationEstimatedInr: 0,
    accommodationStatus: 'none',
    accommodationVerifiedInr: 0,
    accommodationNote: '',
    createdAt: '2026-12-27T12:04:00+05:30',
  },
];

export const DEMO_INITIAL_LOGS = [
  {
    id: 'log-1',
    registrationCode: 'SIET-SYN27-0003',
    actorEmail: 'supervisor@siet.ac.in',
    action: 'verify_payment',
    reason: 'Bank credit matched ₹1,000',
    beforeStatus: 'pending',
    afterStatus: 'verified',
    createdAt: '2026-12-28T16:20:00+05:30',
  },
  {
    id: 'log-2',
    registrationCode: 'SIET-SYN27-0004',
    actorEmail: 'supervisor@siet.ac.in',
    action: 'accommodation_update',
    reason: 'Stay confirmed (₹500 verified separately)',
    beforeStatus: 'contacted',
    afterStatus: 'confirmed',
    createdAt: '2026-12-28T13:15:00+05:30',
  },
  {
    id: 'log-3',
    registrationCode: 'SIET-SYN27-0005',
    actorEmail: 'supervisor@siet.ac.in',
    action: 'reject_payment',
    reason: 'Amount mismatch — only ₹500 received in bank statement.',
    beforeStatus: 'pending',
    afterStatus: 'rejected',
    createdAt: '2026-12-27T16:10:00+05:30',
  },
];
