import { WORKSHOP } from '../data/workshop';

function escapeIcsText(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function downloadWorkshopIcs(regId) {
  const description = [
    `${WORKSHOP.brand.title} (${WORKSHOP.brand.edition})`,
    `Tools: dc_shell & icc2_shell`,
    `Organizer: ${WORKSHOP.brand.department}, ${WORKSHOP.brand.institution}`,
    regId ? `Registration ID: ${regId}` : '',
    `Time: ${WORKSHOP.event.timeRange}`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SIET EE-VDT//ASIC Physical Design Workshop Using Synopsys EDA Tools//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${regId || 'siet-synopsys-2027'}@siet.ac.in`,
    `DTSTAMP:20261226T000000Z`,
    `DTSTART:${WORKSHOP.calendar.startUtc}`,
    `DTEND:${WORKSHOP.calendar.endUtc}`,
    `SUMMARY:${escapeIcsText(WORKSHOP.brand.title)} — dc_shell & icc2_shell`,
    `LOCATION:${escapeIcsText(`${WORKSHOP.event.venueName}, ${WORKSHOP.event.addressLines.join(', ')}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = WORKSHOP.calendar.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
