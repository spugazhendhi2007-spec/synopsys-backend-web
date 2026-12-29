/**
 * SIET · EE-VDT Reusable Institutional Identity & Public Coordinator Directory
 * Source of truth: SIET_EEVDT_Future_Event_Website_Blueprint.md (Version 1.0)
 *
 * Keep institution-level identity separate from event-specific facts (src/data/workshop.js)
 * so every future department event reuses the exact same trademark identity cleanly.
 */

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
  // NOTE: Intentional spelling `vlsireseachlab` matches the official mailbox in the blueprint.
  email: 'vlsireseachlab@siet.ac.in',
  social: {
    instagramHandle: '@_beyond_silicon',
    instagramUrl: 'https://www.instagram.com/_beyond_silicon/',
    linkedinLabel: 'SIET EE (VLSI Design and Technology)',
    linkedinUrl: 'https://www.linkedin.com/in/siet-ee-vlsi-design-and-technology-6bb30541a/',
  },
  // Reusable public coordinator directory (candidate roster from Blueprint §1.1)
  facultyCoordinators: [
    {
      name: 'Dr. P. Dhilipkumar',
      role: 'ASP & HOD / Faculty Convener',
      email: 'dhilipkumarece@siet.ac.in',
      phone: '+91 96295 61731',
    },
    {
      name: 'Mrs. T. Renita Pearlin',
      role: 'Assistant Professor / Faculty Coordinator',
      email: 'trenitacdc@siet.ac.in',
      phone: '',
    },
    {
      name: 'Mrs. P. Prisilla Sophia',
      role: 'Assistant Professor / Faculty Coordinator',
      email: 'priscillasobhiaece@siet.ac.in',
      phone: '',
    },
    {
      name: 'Mrs. C. Prema',
      role: 'Assistant Professor / Faculty Coordinator',
      email: 'premacece@siet.ac.in',
      phone: '',
    },
    {
      name: 'Mrs. R. Vasanthi',
      role: 'Assistant Professor / Faculty Coordinator',
      email: 'vasanthiece@siet.ac.in',
      phone: '',
    },
  ],
  studentCoordinators: [
    {
      name: 'R.A. Darshan',
      role: 'Student Coordinator',
      email: 'darshanra24vl@srishakthi.ac.in',
      phone: '+91 97513 40838',
      whatsapp: '919751340838',
    },
    {
      name: 'L. Subiksha',
      role: 'Student Coordinator',
      email: 'subikshal24vl@srishakthi.ac.in',
      phone: '+91 93447 05387',
      whatsapp: '919344705387',
    },
    {
      name: 'S.S. Pratiksha',
      role: 'Student Coordinator',
      email: '',
      phone: '+91 90259 83997',
      whatsapp: '919025983997',
    },
    {
      name: 'Melvin Joby',
      role: 'Student Coordinator',
      email: '',
      phone: '+91 96297 20503',
      whatsapp: '919629720503',
    },
  ],
};
