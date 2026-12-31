import { INSTITUTION } from './institution';

/**
 * Event-specific configuration for the ASIC Physical Design Workshop Using Synopsys EDA Tools.
 * Institutional identity (SIET · EE-VDT, address, social links, coordinator directory)
 * lives in src/data/institution.js so it can be reused across every department event.
 *
 * Confirmed facts:
 *   - Dates: 22 & 23 January 2027
 *   - Venue building: Sri Shakthi Tech Park (public/assets/techpark-local.webp)
 *   - Tools: dc_shell (Design Compiler) & icc2_shell (IC Compiler II) only
 *   - Audience: Students, Faculty, Industry Professionals
 *   - Event fee: ₹1,000 per person (paid during registration)
 *   - Optional accommodation: ₹500 per person per 24h (request-only, paid separately later)
 */

export const WORKSHOP = {
  brand: {
    shortTitle: 'ASIC Physical Design',
    title: 'ASIC Physical Design Workshop Using Synopsys EDA Tools',
    subtitle: 'Two days of hands-on RTL synthesis and physical implementation using dc_shell and icc2_shell.',
    department: INSTITUTION.department,
    departmentShort: INSTITUTION.departmentShort,
    institution: INSTITUTION.name,
    institutionShort: INSTITUTION.shortName,
    compactIdentity: INSTITUTION.compactIdentity,
    city: `${INSTITUTION.city}, ${INSTITUTION.region}`,
    edition: 'January 2027 Edition',
    // Drop your official PNG/SVG logo files into public/assets/ and set these paths:
    sietLogoUrl: '', // e.g. './assets/siet-logo.png'
    synopsysLogoUrl: '', // e.g. './assets/synopsys-logo.png'
  },

  event: {
    datesDisplay: '22 & 23 January 2027',
    datesShort: '22–23 Jan 2027',
    days: [
      { id: 'day1', label: 'Day 1 · 22 Jan', isoDate: '2027-01-22', focus: 'dc_shell Synthesis' },
      { id: 'day2', label: 'Day 2 · 23 Jan', isoDate: '2027-01-23', focus: 'icc2_shell Implementation' },
    ],
    durationLabel: '2 Days · 14 Lab Hours',
    timeRange: '9:00 AM – 4:30 PM IST',
    seatsTotal: 60, // fallback display — live count comes from Supabase event_settings
    registrationDeadline: '18 January 2027, 11:59 PM IST', // fallback — live deadline comes from event_settings
    venueName: 'VLSI Research Lab, 1st Floor, Tech Park, Sri Shakthi Institute of Engineering and Technology, Coimbatore',
    venueShort: 'VLSI Research Lab, 1st Floor, Tech Park',
    websiteUrl: 'https://synopsys-backend-web.vercel.app/',
    // Official mandatory WhatsApp group for all confirmed workshop participants:
    whatsappGroupUrl: 'https://chat.whatsapp.com/El6JQoJ5AYK3MFSZec04jY',
    addressLines: INSTITUTION.addressLines,
    mapUrl: INSTITUTION.contactUrl,
    mapEmbedNote: 'Hosted at the VLSI Research Lab, 1st Floor, Tech Park on the Sri Shakthi Institute of Engineering and Technology (SIET) campus along L&T Bypass Road, Coimbatore.',
  },

  calendar: {
    startUtc: '20270122T033000Z', // 09:00 AM IST on 22 Jan 2027
    endUtc: '20270123T110000Z',   // 04:30 PM IST on 23 Jan 2027
    filename: 'siet-asic-physical-design-workshop-2027.ics',
  },

  fees: {
    currency: 'INR',
    symbol: '₹',
    base: 1000,
    accommodation: 500, // ₹500 per person per 24 hours — billed separately later
    note: 'Includes 2-day workshop kit, lab workstation access, working lunch, refreshments, and participation certificate.',
    accommodationNote:
      'Optional accommodation (₹500 per person per 24 hours, counted from actual check-in time). Tick the accommodation checkbox during registration — do not pay this fee at checkout; volunteers will contact you separately.',
  },

  registration: {
    // Configure Supabase via .env.local (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY or VITE_SUPABASE_PUBLISHABLE_KEY).
    // See supabase/README.md for 5-step setup. No Google Apps Script / Sheets used.
    consentVersion: 'v1.0-2027',
    // Base64-encoded payment details — decoded strictly in browser memory ONLY after all 3 consent boxes are checked.
    // Prevents automated web scrapers from harvesting the QR path, payee name, or UPI ID from initial HTML.
    upiIdEncoded: 'bWFpbHRvcHJlbXpAb2toZGZjYmFuaw==',
    upiPayeeNameEncoded: 'UHJlbWE=',
    upiQrImageUrlEncoded: 'Li9hc3NldHMvcGF5bWVudC1xci5qcGVn',
    maxFileSizeMB: 5,
    statusLabel: 'Registrations open for Students, Faculty & Industry',
    termsAndConditions: [
      {
        title: '1. Registration Confirmation',
        body: 'Participation is confirmed only after successful registration and payment verification.',
      },
      {
        title: '2. Non-Refundable Registration Fee',
        body: 'The registration fee is non-refundable in cases of participant cancellation, absence, personal commitments or inability to attend the workshop, except where required by applicable law.',
      },
      {
        title: '3. Payment Verification',
        body: 'Participants must provide accurate transaction details and valid payment evidence. Duplicate or incorrect payments will be reviewed separately.',
      },
      {
        title: '4. Participant Information',
        body: 'All information provided during registration must be accurate and valid.',
      },
      {
        title: '5. Attendance',
        body: 'Participants must report at the specified time and follow the instructions provided by the organizing committee.',
      },
      {
        title: '6. Certificates',
        body: 'Certificates, where offered, will be issued subject to the applicable attendance and completion requirements.',
      },
      {
        title: '7. Accommodation',
        body: 'If available, accommodation is optional, separately charged and subject to its own cancellation policy.',
      },
      {
        title: '8. Event Changes',
        body: 'Any changes to the workshop schedule or venue will be communicated through official channels. If the workshop is cancelled by the organizers, the registration fee will be refunded.',
      },
      {
        title: '9. Code of Conduct',
        body: 'Participants must maintain professional conduct and comply with institutional rules.',
      },
      {
        title: '10. Privacy',
        body: 'Registration information will be handled in accordance with the published Privacy Policy.',
      },
    ],
  },

  heroStats: [
    { label: 'Dates', value: '22–23 Jan 2027' },
    { label: 'Tools Covered', value: 'dc_shell & icc2_shell' },
    { label: 'Workshop Fee', value: '₹1,000' },
    { label: 'Accommodation', value: 'Optional (₹500 / 24h)' },
  ],

  assets: {
    heroWafer: './assets/hero-wafer.jpg',
    backendDie: './assets/backend-die.jpg',
    siliconDetail: './assets/silicon-detail.jpg',
    techParkVenue: './assets/techpark-local.webp', // Real venue photo from assests/
    labPhotoUrl: './assets/lab-image.jpeg', // Real SIET EE-VDT VLSI lab photo from assests/
  },

  // Real 300-frame Video-to-Frame Scroll Sequence (30 fps x 10 sec from assests/video/)
  pipelineFrames: {
    enabled: true,
    basePath: './assets/pipeline-frames',
    prefix: 'frame_',
    ext: 'webp',
    count: 300,
    fps: 30,
    durationSec: 10,
    pad: 4,
  },

  pathway: [
    {
      step: '01',
      title: 'Check eligibility & tools',
      detail: 'Open to students, faculty, and industry professionals. Both days focus on dc_shell and icc2_shell.',
    },
    {
      step: '02',
      title: 'Register & pay ₹1,000',
      detail: 'Complete your details, pay the ₹1,000 workshop fee via UPI, and attach the screenshot inside /register.',
    },
    {
      step: '03',
      title: 'Optional stay request',
      detail: 'Need lodging? Tick the accommodation checkbox (₹500 / 24h). Pay later only after volunteers contact you.',
    },
    {
      step: '04',
      title: 'Verification & check-in',
      detail: 'After bank verification, receive confirmation and report at Sri Shakthi Tech Park on 22 January 2027.',
    },
  ],

  about: {
    heading: 'From verified RTL to routed silicon in two focused days.',
    lead: 'Most courses stop at simulation waveforms. This workshop puts you directly inside the two core Synopsys command environments used across production ASIC physical design teams: dc_shell for logic synthesis and icc2_shell for physical implementation.',
    points: [
      {
        title: 'Pure command-line craft',
        body: 'No slide-only walkthroughs. Every participant writes and executes Tcl flows directly in dc_shell and icc2_shell on guided lab workstations.',
      },
      {
        title: 'Built around two real shells',
        body: 'Day 1 stays locked on Design Compiler synthesis, library setup, and timing constraints. Day 2 moves that synthesized netlist straight into IC Compiler II.',
      },
      {
        title: 'Open across experience levels',
        body: 'Designed for undergraduate and postgraduate students, teaching faculty setting up EDA labs, and early-career engineers entering physical design.',
      },
    ],
  },

  outcomes: [
    {
      title: 'Set up clean Synopsys tool environments',
      detail: 'Configure search paths, target/link libraries, and reproducible Tcl run scripts in dc_shell and icc2_shell.',
    },
    {
      title: 'Synthesize RTL with real timing constraints',
      detail: 'Read Verilog/SystemVerilog designs, apply SDC clocks and I/O delays, run compile_ultra, and interpret area, power, and timing reports.',
    },
    {
      title: 'Construct floorplans and power grids',
      detail: 'Build NDM libraries in icc2_shell, initialize die/core utilization, place macros, and generate power rings and stripes.',
    },
    {
      title: 'Drive placement, CTS, and routing',
      detail: 'Execute place_opt, clock_opt, and route_auto, inspect congestion maps, and review post-route setup/hold metrics and GDS export readiness.',
    },
  ],

  pipelineStages: [
    {
      id: 'dc-setup',
      shell: 'dc_shell',
      day: 'Day 1 · 22 Jan',
      stepLabel: 'Stage 01',
      title: 'Environment & Library Setup',
      summary: 'Define target_library, link_library, and search_path so Design Compiler resolves standard cells and memory macros consistently.',
      outputs: ['Configured .synopsys_dc.setup', 'Analyzed RTL hierarchy', 'Elaborated design check'],
      commands: [
        'set_app_var target_library "std_cells_tt.db"',
        'set_app_var link_library   "* $target_library"',
        'analyze -format verilog [glob ./rtl/*.v]',
        'elaborate chip_top && link',
      ],
    },
    {
      id: 'dc-compile',
      shell: 'dc_shell',
      day: 'Day 1 · 22 Jan',
      stepLabel: 'Stage 02',
      title: 'SDC Constraints & Synthesis',
      summary: 'Constrain clocks, uncertainty, and I/O budgets, then run optimization to translate RTL into a gate-level netlist mapped to target silicon libraries.',
      outputs: ['Gate-level Verilog netlist', 'Exported SDC constraints', 'Timing, area & power reports'],
      commands: [
        'create_clock -name clk -period 5.0 [get_ports clk]',
        'set_clock_uncertainty 0.25 [get_clocks clk]',
        'compile_ultra -gate_clock',
        'write -format verilog -hierarchy -output out/chip.vg',
      ],
    },
    {
      id: 'icc2-floorplan',
      shell: 'icc2_shell',
      day: 'Day 2 · 23 Jan',
      stepLabel: 'Stage 03',
      title: 'Floorplan & Power Planning',
      summary: 'Load the netlist and NDM reference libraries into IC Compiler II, size the core boundary, orient macros, and synthesize the power delivery mesh.',
      outputs: ['Initialized NDM design library', 'Core & macro floorplan', 'Verified PG rings and stripes'],
      commands: [
        'create_lib chip_ndm -technology tech.tf -ref_libs std.ndm',
        'read_verilog ./out/chip.vg && link_block',
        'initialize_floorplan -core_utilization 0.65',
        'create_pg_mesh_pattern mesh_p1 && compile_pg',
      ],
    },
    {
      id: 'icc2-place-cts',
      shell: 'icc2_shell',
      day: 'Day 2 · 23 Jan',
      stepLabel: 'Stage 04',
      title: 'Placement & Clock Tree Synthesis',
      summary: 'Run congestion-aware standard-cell placement, then synthesize balanced clock trees to minimize skew and insertion delay across sequential endpoints.',
      outputs: ['Legalized placement block', 'Balanced clock tree', 'Post-CTS QoR & skew summary'],
      commands: [
        'place_opt',
        'check_legality -verbose',
        'clock_opt -from build_clock -to route_clock',
        'report_clock_qor -type summary',
      ],
    },
    {
      id: 'icc2-route',
      shell: 'icc2_shell',
      day: 'Day 2 · 23 Jan',
      stepLabel: 'Stage 05',
      title: 'Routing & Layout Review',
      summary: 'Connect signal nets across metal layers using global, track, and detail routing, inspect DRC cleanliness inside the GUI, and save the routed block.',
      outputs: ['Routed physical block', 'Metal congestion & DRC summary', 'Post-route timing snapshot'],
      commands: [
        'route_auto -max_detail_route_iterations 10',
        'route_opt',
        'report_timing -delay_type max -max_paths 5',
        'write_verilog out/chip_routed.v && save_block',
      ],
    },
  ],

  schedule: {
    day1: {
      date: 'Friday, 22 January 2027',
      theme: 'Frontend Flow Recap & Intro to Physical Design',
      summary: '4 Sessions · Check-in 08:30 AM',
      sessions: [
        { time: '08:30 – 09:00', duration: '30 min', title: 'Check-in & Lab Access', detail: 'Participant registration, seat allocation, and EDA lab login.', kind: 'logistics' },
        { time: '09:00 – 10:30', duration: '90 min', sessionCode: 'Session 01', title: 'Inauguration & Intro to ASIC Design Flow', detail: 'Workshop overview, RTL-to-GDSII frontend and physical design flow, and essential Linux basics.', kind: 'talk' },
        { time: '10:30 – 10:50', duration: '20 min', title: 'Morning Break', detail: 'Tea & refreshments near the lab block.', kind: 'break' },
        { time: '10:50 – 12:30', duration: '100 min', sessionCode: 'Session 02', title: 'RTL Design & Simulation Recap', detail: 'Verilog/SystemVerilog RTL design, testbenches, VCS simulation, Verdi waveforms, and functional verification.', kind: 'lab' },
        { time: '12:30 – 13:30', duration: '60 min', title: 'Lunch Break', detail: 'Working lunch provided for all registered participants.', kind: 'break' },
        { time: '13:30 – 14:45', duration: '75 min', sessionCode: 'Session 03', title: 'Logic Synthesis Recap', detail: 'Synthesis concepts with Design Compiler (dc_shell), SDC timing constraints, and gate-level netlist generation.', kind: 'lab' },
        { time: '14:45 – 15:00', duration: '15 min', title: 'Afternoon Break', detail: 'Short tea & stretch break.', kind: 'break' },
        { time: '15:00 – 16:30', duration: '90 min', sessionCode: 'Session 04', title: 'Frontend Tool Flow & Intro to Physical Design', detail: 'Synopsys EDA frontend tool sequence, script flow, synthesis-to-PD handoff, and physical design overview.', kind: 'talk' },
      ],
    },
    day2: {
      date: 'Saturday, 23 January 2027',
      theme: 'ASIC Physical Design Flow',
      summary: '4 Sessions · Check-in 08:30 AM',
      sessions: [
        { time: '08:30 – 09:00', duration: '30 min', title: 'Check-in & Lab Access', detail: 'Participant check-in and workstation readiness.', kind: 'logistics' },
        { time: '09:00 – 10:30', duration: '90 min', sessionCode: 'Session 01', title: 'Design Setup & Floorplanning', detail: 'IC Compiler II (icc2_shell) setup, libraries, netlist & SDC import, floorplan initialization, die/core area, and utilization.', kind: 'lab' },
        { time: '10:30 – 10:50', duration: '20 min', title: 'Morning Break', detail: 'Tea & refreshments near the lab block.', kind: 'break' },
        { time: '10:50 – 12:30', duration: '100 min', sessionCode: 'Session 02', title: 'Power Planning & Standard-Cell Placement', detail: 'I/O pin placement, power rings & straps (PDN), global/detailed placement, legalization, and congestion analysis.', kind: 'lab' },
        { time: '12:30 – 13:30', duration: '60 min', title: 'Lunch Break', detail: 'Working lunch provided for all registered participants.', kind: 'break' },
        { time: '13:30 – 14:45', duration: '75 min', sessionCode: 'Session 03', title: 'CTS, Routing, Timing & PD Signoff', detail: 'Clock latency, skew & optimization, global/detailed routing, setup/hold timing closure, DRC, connectivity, and signoff.', kind: 'lab' },
        { time: '14:45 – 15:00', duration: '15 min', title: 'Afternoon Break', detail: 'Short tea & stretch break.', kind: 'break' },
        { time: '15:00 – 16:30', duration: '90 min', sessionCode: 'Session 04', title: 'Certificate Distribution & Valedictory', detail: 'Certificate distribution, concluding remarks, acknowledgements, and closing ceremony.', kind: 'talk' },
      ],
    },
  },

  speakers: [
    {
      name: 'Speaker Name (TBD)',
      role: 'Physical Design Engineer — Placeholder',
      org: 'Semiconductor Industry Partner',
      focus: 'dc_shell Synthesis & Timing Budgets',
      initials: 'PD',
      photoUrl: '', // drop image in public/assets/ and link here
    },
    {
      name: 'Mentor Name (TBD)',
      role: 'Senior Physical Design Specialist — Placeholder',
      org: 'ASIC Implementation Team',
      focus: 'icc2_shell Floorplan, CTS & Routing',
      initials: 'BE',
      photoUrl: '',
    },
    {
      name: 'Faculty Coordinator (TBD)',
      role: 'Assistant Professor, EE (VDT) — Placeholder',
      org: 'SIET Coimbatore',
      focus: 'Lab Environment & Guided Scripting',
      initials: 'FC',
      photoUrl: '',
    },
  ],

  eligibility: [
    {
      group: 'Students',
      detail: 'B.E. / B.Tech (ECE, EEE, EE-VDT, CSE) & M.E. / M.Tech VLSI or Embedded Systems students from any recognized college.',
    },
    {
      group: 'Faculty',
      detail: 'Teaching and research faculty establishing or teaching ASIC / VLSI physical design courses and EDA labs.',
    },
    {
      group: 'Industry Professionals',
      detail: 'Frontend, verification, or layout engineers looking for structured hands-on time with dc_shell and icc2_shell.',
    },
  ],

  perks: [
    'Dedicated lab session access for Synopsys dc_shell and icc2_shell',
    'Verified participation certificate from Dept. of EE (VDT), SIET',
    'Workshop Tcl lab manual and reference script templates',
    'Working lunch and refreshments on both 22 & 23 January 2027',
    'Optional accommodation request (₹500 per 24h, arranged separately by volunteers)',
  ],

  travel: [
    { from: 'Coimbatore International Airport (CJB)', note: '~15 min drive along L&T By-Pass (placeholder estimate — verify before publishing).' },
    { from: 'Coimbatore Junction Railway Station', note: '~30–40 min via Trichy Road / L&T By-Pass.' },
    { from: 'Gandhipuram Town Bus Stand', note: 'Direct local bus and cab routes toward Chinniyampalayam.' },
  ],

  faqs: [
    {
      q: 'Which Synopsys tools will actually be taught?',
      a: 'This workshop focuses exclusively on two Synopsys shells for physical design: dc_shell (Design Compiler) on Day 1 for logic synthesis, and icc2_shell (IC Compiler II) on Day 2 for floorplanning, power planning, placement, clock tree synthesis, and routing.',
    },
    {
      q: 'How do the workshop fee and optional accommodation work?',
      a: 'The two-day workshop fee is ₹1,000 per person, paid via UPI inside the registration form. Accommodation is optional at ₹500 per person per 24 hours (counted from your actual check-in time, not by calendar date or midnight). Simply tick the accommodation checkbox in the form — do NOT pay the accommodation fee at checkout. Our accommodation volunteers will contact you separately to confirm availability and payment.',
    },
    {
      q: 'Do I need to bring my own laptop with Synopsys installed?',
      a: 'No Synopsys license is required on your personal laptop. Hands-on exercises run on department lab workstations. You may bring a laptop for notes and reference scripts.',
    },
    {
      q: 'Who can attend this workshop?',
      a: 'Registration is open to students, faculty members, and industry professionals from any institution or organization.',
    },
    {
      q: 'What happens after I submit the registration form?',
      a: 'You receive an instant Registration ID and printable pass on screen. Our EE (VDT) organizing team verifies your UPI reference ID and screenshot against bank records, then sends final confirmation before 22 January 2027.',
    },
    {
      q: 'Is prior Verilog or Linux experience required?',
      a: 'Basic familiarity with digital logic, simple Verilog modules, and basic Linux terminal commands helps you get the most from the lab, though all starter scripts are walked through step by step.',
    },
  ],

  contacts: [
    { role: 'Faculty Convener', name: 'Dr. P. Dhilipkumar', phone: '+91 96295 61731', email: 'dhilipkumarece@siet.ac.in' },
    { role: 'Student Coordinator', name: 'R.A. Darshan', phone: '+91 97513 40838', email: 'darshanra24vl@srishakthi.ac.in' },
    { role: 'Department Inquiry', name: 'EE-VDT Lab Office', phone: '', email: INSTITUTION.email },
  ],
};

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}
