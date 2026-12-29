/**
 * SIET · EE-VDT Reusable Institutional Identity & Public Coordinator Directory
 *
 * Anti-scraper contact protection:
 *   - No phone numbers or email addresses are rendered visibly in the HTML DOM.
 *   - Values below are Base64-encoded (decoded strictly on user click).
 *   - To update a contact, replace the name and paste `btoa('new-value')` from
 *     browser console — or plain text also works automatically with `openContactAction()`.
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
  // Official SIET · EE-VDT Faculty Coordinators (Blueprint §1.1 — no raw emails/numbers displayed)
  facultyCoordinators: [
    {
      name: 'Dr. P. Dhilipkumar',
      role: 'ASP & HOD · Faculty Convener',
      emailEncoded: 'ZGhpbGlwa3VtYXJlY2VAc2lldC5hYy5pbg==',
      phoneEncoded: 'KzkxOTYyOTU2MTczMQ==',
    },
    {
      name: 'Mrs. T. Renita Pearlin',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'dHJlbml0YWNkY0BzaWV0LmFjLmlu',
    },
    {
      name: 'Mrs. P. Prisilla Sophia',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'cHJpc2NpbGxhc29iaGlhZWNlQHNpZXQuYWMuaW4=',
    },
    {
      name: 'Mrs. C. Prema',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'cHJlbWFjZWNlQHNpZXQuYWMuaW4=',
    },
    {
      name: 'Mrs. R. Vasanthi',
      role: 'Assistant Professor · EE-VDT',
      emailEncoded: 'dmFzYW50aGllY2VAc2lldC5hYy5pbg==',
    },
  ],
  // Official Student Coordinators (initials-first format; anti-scraper Base64 encoded, icons only on page)
  studentCoordinators: [
    {
      name: 'R. Udhaya',
      role: 'Student Coordinator',
      emailEncoded: 'dWRoYXlhcjI0dmxAc3Jpc2hha3RoaS5hYy5pbg==',
      phoneEncoded: 'KzkxOTM0NTUyMzk3MA==',
      whatsappEncoded: 'OTE5MzQ1NTIzOTcw',
    },
    {
      name: 'G. Ajaikumar',
      role: 'Student Coordinator',
      emailEncoded: 'YWphaWt1bWFyZzI0dmxAc3Jpc2hha3RoaS5hYy5pbg==',
      phoneEncoded: 'KzkxNzQwMjIwMzE3Ng==',
      whatsappEncoded: 'OTE3NDAyMjAzMTc2',
    },
    {
      name: 'S. Miruthula',
      role: 'Student Coordinator',
      emailEncoded: 'bWlydXRodWxhczI0dmxAc3Jpc2hha3RoaS5hYy5pbg==',
      phoneEncoded: 'KzkxOTYwMDMzMDQwMg==',
      whatsappEncoded: 'OTE5NjAwMzMwNDAy',
    },
    {
      name: 'G.B. Dhivya',
      role: 'Student Coordinator',
      emailEncoded: 'ZGhpdnlhZ2IyNHZsQHNyaXNoYWt0aGkuYWMuaW4=',
      phoneEncoded: 'KzkxNzMwNTkwMTMwMQ==',
      whatsappEncoded: 'OTE3MzA1OTAxMzAx',
    },
  ],
};
