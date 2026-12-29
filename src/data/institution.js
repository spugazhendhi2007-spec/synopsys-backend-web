/**
 * SIET · EE-VDT Reusable Institutional Identity & Public Coordinator Directory
 *
 * Anti-scraper contact protection:
 *   - No phone numbers or email addresses are rendered visibly in the HTML DOM.
 *   - Values below are Base64-encoded (decoded strictly on user click).
 *   - To update a contact, replace the name and paste `btoa('new-value')` from
 *     browser console — or plain text also works automatically with `openContact()`.
 */

export function decodeContact(value) {
  if (!value) return '';
  if (value.includes('@') || /^\+?\d[\d\s-]{6,}$/.test(value)) return value.trim();
  try {
    return atob(value).trim();
  } catch {
    return value.trim();
  }
}

export function openContactAction(kind, encodedValue) {
  const raw = decodeContact(encodedValue);
  if (!raw) return;
  if (kind === 'email') {
    window.location.href = `mailto:${raw}`;
  } else if (kind === 'phone') {
    window.location.href = `tel:${raw.replace(/\s+/g, '')}`;
  } else if (kind === 'whatsapp') {
    const digits = raw.replace(/[^\d]/g, '');
    window.open(`https://wa.me/${digits}`, '_blank', 'noopener,noreferrer');
  }
}

export const INSTITUTION = {
  name: 'Sri Shakthi Institute of Engineering and Technology',
  shortName: 'SIET',
  city: 'Coimbatore',
  region: 'Tamil Nadu',
  country: 'India',
  department: 'Department of Electronics Engineering (VLSI Design and Technology)',
  departmentShort: 'EE-VDT',
  compactIdentity: 'SIET · EE-VDT',
  website: 'https://siet.ac.in/',
  contactUrl: 'https://siet.ac.in/contact',
  addressLines: [
    'Sri Shakthi Nagar, L&T Bypass Road,',
    'Chinniyampalayam Post, Coimbatore,',
    'Tamil Nadu 641062, India',
  ],
  addressSingleLine:
    'Sri Shakthi Nagar, L&T Bypass Road, Chinniyampalayam Post, Coimbatore, Tamil Nadu 641062, India',
  timezone: 'Asia/Kolkata',
  timezoneLabel: 'IST (UTC+05:30)',
  // NOTE: Intentional spelling `vlsireseachlab@siet.ac.in` encoded via btoa()
  emailEncoded: 'dmxzaXJlc2VhY2hsYWJAc2lldC5hYy5pbg==',
  email: 'vlsireseachlab@siet.ac.in', // retained for internal email draft reply-to
  social: {
    instagramHandle: '@_beyond_silicon',
    instagramUrl: 'https://www.instagram.com/_beyond_silicon/',
    linkedinLabel: 'SIET EE (VLSI Design and Technology)',
    linkedinUrl: 'https://www.linkedin.com/in/siet-ee-vlsi-design-and-technology-6bb30541a/',
  },
  // Editable Staff / Faculty Coordinators (publicly renders EMAIL ICON ONLY — no visible numbers/emails)
  facultyCoordinators: [
    {
      name: 'Faculty Convener (Edit)',
      role: 'ASP & HOD · Faculty Convener',
      emailEncoded: 'ZGhpbGlwa3VtYXJlY2VAc2lldC5hYy5pbg==',
    },
    {
      name: 'Faculty Coordinator 1 (Edit)',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'dHJlbml0YWNkY0BzaWV0LmFjLmlu',
    },
    {
      name: 'Faculty Coordinator 2 (Edit)',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'cHJpc2NpbGxhc29iaGlhZWNlQHNpZXQuYWMuaW4=',
    },
    {
      name: 'Faculty Coordinator 3 (Edit)',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'cHJlbWFjZWNlQHNpZXQuYWMuaW4=',
    },
    {
      name: 'Faculty Coordinator 4 (Edit)',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'dmFzYW50aGllY2VAc2lldC5hYy5pbg==',
    },
  ],
  // Editable Student Coordinators (publicly renders 3 ICON BUTTONS ONLY: Mail, WhatsApp, Call)
  studentCoordinators: [
    {
      name: 'Student Coordinator 1 (Edit)',
      role: 'Student Coordinator',
      emailEncoded: 'ZGFyc2hhbnJhMjR2bEBzcmlzaGFrdGhpLmFjLmlu',
      phoneEncoded: 'KzkxOTc1MTM0MDgzOA==',
      whatsappEncoded: 'OTE5NzUxMzQwODM4',
    },
    {
      name: 'Student Coordinator 2 (Edit)',
      role: 'Student Coordinator',
      emailEncoded: 'c3ViaWtzaGFsMjR2bEBzcmlzaGFrdGhpLmFjLmlu',
      phoneEncoded: 'KzkxOTM0NDcwNTM4Nw==',
      whatsappEncoded: 'OTE5MzQ0NzA1Mzg3',
    },
    {
      name: 'Student Coordinator 3 (Edit)',
      role: 'Student Coordinator',
      emailEncoded: 'dmxzaXJlc2VhY2hsYWJAc2lldC5hYy5pbg==',
      phoneEncoded: 'KzkxOTAyNTk4Mzk5Nw==',
      whatsappEncoded: 'OTE5MDI1OTgzOTk3',
    },
    {
      name: 'Student Coordinator 4 (Edit)',
      role: 'Student Coordinator',
      emailEncoded: 'dmxzaXJlc2VhY2hsYWJAc2lldC5hYy5pbg==',
      phoneEncoded: 'KzkxOTYyOTcyMDUwMw==',
      whatsappEncoded: 'OTE5NjI5NzIwNTAz',
    },
  ],
};
