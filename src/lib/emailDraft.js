import { WORKSHOP, formatINR } from '../data/workshop';
import { INSTITUTION } from '../data/institution';
import { formatDateTimeIST } from './accommodation';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clean(value) {
  const s = String(value ?? '').trim();
  if (!s || /TBD/i.test(s)) return '';
  return s;
}

/**
 * Generates an official, personalized communication draft for manual sending via Gmail.
 * - Never generates a payment-confirmed email for unverified (`pending` / `rejected`) participants.
 * - Never exposes raw {{PLACEHOLDER}} variables.
 * - Conditionally omits empty / unconfirmed details (WhatsApp group link, TBD hall, etc.).
 * - Conditionally includes separate accommodation details ONLY when requested.
 * - Produces genuine rich HTML (`<strong>`, `<h3>`, spacing, clickable `<a>` links) for clipboard copy.
 */
export function buildOfficialEmailDraft(record) {
  const isVerified = record.status === 'verified';
  const isRejected = record.status === 'rejected';

  const workshopName = WORKSHOP.brand.title;
  const regId = record.regId || '';
  const participantName = (record.fullName || '').trim();
  const institutionName = (record.organization || '').trim();
  const department = (record.roleDetail || '').trim();
  const feeAmount = Number(record.eventFeeInr ?? WORKSHOP.fees.base);
  const feeFormatted = formatINR(feeAmount);

  const eventDate = clean(WORKSHOP.event.datesDisplay);
  const eventTime = clean(WORKSHOP.event.timeRange);
  const eventDuration = clean(WORKSHOP.event.durationLabel);
  const eventVenue = WORKSHOP.event.venueName
    ? WORKSHOP.event.venueName.replace(/\s*\(Hall TBD\)\s*/i, '').trim()
    : '';
  const websiteUrl = clean(WORKSHOP.event.websiteUrl);
  const whatsappUrl = clean(WORKSHOP.event.whatsappGroupUrl);
  const instagramUrl = INSTITUTION.social.instagramUrl;
  const linkedinUrl = INSTITUTION.social.linkedinUrl;
  const labEmail = INSTITUTION.email;

  const subject = isVerified
    ? `Confirmed: ${workshopName} — ${regId}`
    : isRejected
    ? `Action Needed: Payment Verification Issue — ${workshopName} (${regId})`
    : `Registration Received (Verification Pending) — ${workshopName} (${regId})`;

  const accomText = record.needAccommodation
    ? [
        '',
        '🏠 Accommodation Request (Separate from Workshop Fee)',
        `Check-in: ${formatDateTimeIST(record.accommodationCheckIn)}`,
        `Check-out: ${formatDateTimeIST(record.accommodationCheckOut)}`,
        `Estimated Stay Fee: ${formatINR(record.accommodationEstimatedInr)} (${record.accommodationPeriods} × 24h period(s))`,
        'Note: Accommodation is NOT confirmed yet and is billed separately. Our volunteers will contact you regarding availability and payment.',
      ].join('\n')
    : '';

  const accomHtml = record.needAccommodation
    ? `
<div style="margin:18px 0;padding:14px 16px;background:#F6F1FC;border-left:3px solid #5A2982;border-radius:6px;">
  <h3 style="margin:0 0 8px 0;font-size:15px;font-weight:700;color:#3A1959;">🏠 Accommodation Request (Separate from Workshop Fee)</h3>
  <p style="margin:0 0 4px 0;"><strong>Check-in:</strong> ${esc(formatDateTimeIST(record.accommodationCheckIn))}</p>
  <p style="margin:0 0 4px 0;"><strong>Check-out:</strong> ${esc(formatDateTimeIST(record.accommodationCheckOut))}</p>
  <p style="margin:0 0 8px 0;"><strong>Indicative Stay Fee:</strong> ${esc(formatINR(record.accommodationEstimatedInr))} (${esc(record.accommodationPeriods)} × 24h period(s))</p>
  <p style="margin:0;color:#393446;">Accommodation is <strong>not confirmed yet</strong> and is charged separately. Our accommodation volunteers will contact you shortly with confirmation and payment details.</p>
</div>`
    : '';

  let plainBody;
  let htmlBody;

  if (isVerified) {
    // Build conditional Registration Details rows
    const regRows = [
      ['Registration ID', regId],
      ['Participant Name', participantName],
      ['Institution', institutionName],
      ['Department', department],
      ['Registration Fee', feeFormatted],
      ['Payment Status', 'Successfully Verified'],
    ].filter(([, val]) => Boolean(String(val || '').trim()));

    // Build conditional Workshop Details rows (omit unconfirmed/empty values)
    const eventRows = [
      ['Date', eventDate],
      ['Time', eventTime],
      ['Duration', eventDuration],
      ['Venue', eventVenue],
    ].filter(([, val]) => Boolean(val));

    // Conditional Official WhatsApp Group section (omitted if no URL is configured)
    const whatsappText = whatsappUrl
      ? [
          '',
          '📲 Join the Official WhatsApp Group',
          'Please join the official WhatsApp group to receive important announcements, reporting instructions, workshop schedules and technical requirements.',
          `Join here: ${whatsappUrl}`,
        ].join('\n')
      : '';

    const whatsappHtml = whatsappUrl
      ? `
<h3 style="margin:20px 0 8px 0;font-size:15px;font-weight:700;color:#120F1A;">📲 Join the Official WhatsApp Group</h3>
<p style="margin:0 0 6px 0;">Please join the official WhatsApp group to receive important announcements, reporting instructions, workshop schedules and technical requirements.</p>
<p style="margin:0 0 12px 0;"><strong>Join here:</strong> <a href="${esc(whatsappUrl)}" style="color:#5A2982;text-decoration:underline;">${esc(whatsappUrl)}</a></p>`
      : '';

    const resourceTextRows = [
      websiteUrl ? `Event Website: ${websiteUrl}` : '',
      `Instagram: ${instagramUrl}`,
      `LinkedIn: ${linkedinUrl}`,
    ].filter(Boolean);

    const resourceHtmlRows = [
      websiteUrl
        ? `<p style="margin:0 0 4px 0;"><strong>Event Website:</strong> <a href="${esc(websiteUrl)}" style="color:#5A2982;text-decoration:underline;">${esc(websiteUrl)}</a></p>`
        : '',
      `<p style="margin:0 0 4px 0;"><strong>Instagram:</strong> <a href="${esc(instagramUrl)}" style="color:#5A2982;text-decoration:underline;">${esc(instagramUrl)}</a></p>`,
      `<p style="margin:0 0 4px 0;"><strong>LinkedIn:</strong> <a href="${esc(linkedinUrl)}" style="color:#5A2982;text-decoration:underline;">${esc(linkedinUrl)}</a></p>`,
    ]
      .filter(Boolean)
      .join('\n');

    plainBody = [
      `Dear ${participantName},`,
      '',
      'Warm greetings from the Department of Electronics Engineering – VLSI Design & Technology, Sri Shakthi Institute of Engineering and Technology, Coimbatore.',
      '',
      `We are delighted to welcome you to ${workshopName}.`,
      '',
      'Your registration and payment have been successfully verified, and your participation is officially confirmed.',
      '',
      '✅ Registration Details',
      ...regRows.map(([k, v]) => `${k}: ${v}`),
      ...(eventRows.length
        ? ['', '📅 Workshop Details', ...eventRows.map(([k, v]) => `${k}: ${v}`)]
        : []),
      accomText,
      whatsappText,
      '',
      '💻 Important Instructions',
      '- Carry your valid institutional ID card or approved identification.',
      '- Bring the necessary equipment and materials specified by the organizers.',
      '- Adhere to the reporting timings and workshop guidelines.',
      '- Keep your registration ID available for onsite verification.',
      '',
      '🌐 Official Resources',
      ...resourceTextRows,
      '',
      'We look forward to welcoming you and providing an enriching technical learning experience.',
      '',
      'Warm regards,',
      `${workshopName} Organizing Team`,
      'Department of EE – VLSI Design & Technology',
      'Sri Shakthi Institute of Engineering and Technology, Coimbatore',
      'VLSI Research Lab',
      labEmail,
    ]
      .filter((line) => line !== undefined)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    htmlBody = `
<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#14121B;">
  <p style="margin:0 0 12px 0;">Dear <strong>${esc(participantName)}</strong>,</p>
  <p style="margin:0 0 12px 0;">Warm greetings from the <strong>Department of Electronics Engineering – VLSI Design &amp; Technology, Sri Shakthi Institute of Engineering and Technology, Coimbatore.</strong></p>
  <p style="margin:0 0 12px 0;">We are delighted to welcome you to <strong>${esc(workshopName)}</strong>.</p>
  <p style="margin:0 0 16px 0;">Your registration and payment have been successfully verified, and your participation is officially confirmed.</p>

  <h3 style="margin:20px 0 8px 0;font-size:15px;font-weight:700;color:#120F1A;">✅ Registration Details</h3>
  ${regRows.map(([k, v]) => `<p style="margin:0 0 4px 0;"><strong>${esc(k)}:</strong> ${esc(v)}</p>`).join('\n  ')}

  ${
    eventRows.length
      ? `<h3 style="margin:20px 0 8px 0;font-size:15px;font-weight:700;color:#120F1A;">📅 Workshop Details</h3>\n  ${eventRows
          .map(([k, v]) => `<p style="margin:0 0 4px 0;"><strong>${esc(k)}:</strong> ${esc(v)}</p>`)
          .join('\n  ')}`
      : ''
  }

  ${accomHtml}
  ${whatsappHtml}

  <h3 style="margin:20px 0 8px 0;font-size:15px;font-weight:700;color:#120F1A;">💻 Important Instructions</h3>
  <ul style="margin:0 0 14px 0;padding-left:20px;">
    <li style="margin:0 0 4px 0;">Carry your valid institutional ID card or approved identification.</li>
    <li style="margin:0 0 4px 0;">Bring the necessary equipment and materials specified by the organizers.</li>
    <li style="margin:0 0 4px 0;">Adhere to the reporting timings and workshop guidelines.</li>
    <li style="margin:0 0 4px 0;">Keep your registration ID available for onsite verification.</li>
  </ul>

  <h3 style="margin:20px 0 8px 0;font-size:15px;font-weight:700;color:#120F1A;">🌐 Official Resources</h3>
  ${resourceHtmlRows}

  <p style="margin:18px 0 12px 0;">We look forward to welcoming you and providing an enriching technical learning experience.</p>
  <p style="margin:0 0 4px 0;">Warm regards,</p>
  <p style="margin:0 0 2px 0;"><strong>${esc(workshopName)} Organizing Team</strong></p>
  <p style="margin:0 0 2px 0;">Department of EE – VLSI Design &amp; Technology</p>
  <p style="margin:0 0 2px 0;">Sri Shakthi Institute of Engineering and Technology, Coimbatore</p>
  <p style="margin:0 0 2px 0;">VLSI Research Lab</p>
  <p style="margin:0;"><a href="mailto:${esc(labEmail)}" style="color:#5A2982;text-decoration:underline;">${esc(labEmail)}</a></p>
</div>`.trim();
  } else if (isRejected) {
    const reason = (record.rejectionReason || 'Verification issue — please reply to the organizing team.').trim();
    plainBody = [
      `Dear ${participantName},`,
      '',
      `We could not verify your payment submission for ${workshopName} (${regId}, UTR: ${record.upiUtr}).`,
      `Reason: ${reason}`,
      '',
      'Please reply to this email with your corrected UPI reference or proof before submitting a second payment.',
      '',
      'Warm regards,',
      `${workshopName} Organizing Team`,
      'Department of EE – VLSI Design & Technology',
      'Sri Shakthi Institute of Engineering and Technology, Coimbatore',
      labEmail,
    ].join('\n');

    htmlBody = `
<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#14121B;">
  <p style="margin:0 0 12px 0;">Dear <strong>${esc(participantName)}</strong>,</p>
  <p style="margin:0 0 12px 0;">We could not verify your payment submission for <strong>${esc(workshopName)}</strong> (<strong>${esc(regId)}</strong>, UTR: <code>${esc(record.upiUtr)}</code>).</p>
  <p style="margin:0 0 12px 0;"><strong>Reason:</strong> ${esc(reason)}</p>
  <p style="margin:0 0 14px 0;">Please reply to this email with your corrected UPI reference or proof before making any second payment.</p>
  <p style="margin:0;">Warm regards,<br/><strong>${esc(workshopName)} Organizing Team</strong><br/>Department of EE – VLSI Design &amp; Technology<br/>Sri Shakthi Institute of Engineering and Technology, Coimbatore<br/><a href="mailto:${esc(labEmail)}" style="color:#5A2982;text-decoration:underline;">${esc(labEmail)}</a></p>
</div>`.trim();
  } else {
    plainBody = [
      `Dear ${participantName},`,
      '',
      `We have received your registration (${regId}) and UPI reference (${record.upiUtr}) for ${workshopName}${eventDate ? ` on ${eventDate}` : ''}.`,
      `Status: Payment verification pending (${feeFormatted}).`,
      accomText,
      '',
      'You will receive a confirmation email once our organizing team verifies your payment against bank records.',
      '',
      'Warm regards,',
      `${workshopName} Organizing Team`,
      'Department of EE – VLSI Design & Technology',
      'Sri Shakthi Institute of Engineering and Technology, Coimbatore',
      labEmail,
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    htmlBody = `
<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#14121B;">
  <p style="margin:0 0 12px 0;">Dear <strong>${esc(participantName)}</strong>,</p>
  <p style="margin:0 0 12px 0;">We have received your registration (<strong>${esc(regId)}</strong>) and UPI reference (<code>${esc(record.upiUtr)}</code>) for <strong>${esc(workshopName)}</strong>${eventDate ? ` on ${esc(eventDate)}` : ''}.</p>
  <p style="margin:0 0 12px 0;"><strong>Status:</strong> Payment verification pending (${esc(feeFormatted)}).</p>
  ${accomHtml}
  <p style="margin:12px 0 14px 0;">You will receive a confirmation email once our organizing team verifies your payment against bank records.</p>
  <p style="margin:0;">Warm regards,<br/><strong>${esc(workshopName)} Organizing Team</strong><br/>Department of EE – VLSI Design &amp; Technology<br/>Sri Shakthi Institute of Engineering and Technology, Coimbatore<br/><a href="mailto:${esc(labEmail)}" style="color:#5A2982;text-decoration:underline;">${esc(labEmail)}</a></p>
</div>`.trim();
  }

  // Gmail Compose URL (pre-fills exact recipient & subject; rich HTML is copied to clipboard for 1-paste bold formatting)
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    record.email
  )}&su=${encodeURIComponent(subject)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(record.email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(plainBody)}`;

  return {
    to: record.email,
    subject,
    plainBody,
    htmlBody,
    gmailComposeUrl,
    mailtoUrl,
    isConfirmedTemplate: isVerified,
  };
}

/**
 * Copies genuine rich HTML (`text/html`) alongside plain text (`text/plain`) so pasting
 * into Gmail preserves all bold headings, spacing, bullets, and clickable hyperlinks.
 */
export async function copyRichEmail(draft) {
  // Primary path: ClipboardItem API (supported in Chrome, Edge, Safari)
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      const htmlBlob = new Blob([draft.htmlBody], { type: 'text/html' });
      const textBlob = new Blob([draft.plainBody], { type: 'text/plain' });
      await navigator.clipboard.write([
        new window.ClipboardItem({
          'text/html': htmlBlob,
          'text/plain': textBlob,
        }),
      ]);
      return 'rich';
    }
  } catch {
    // Fall through to execCommand rich-HTML copy fallback
  }

  // Secondary rich-HTML fallback via hidden contentEditable container
  try {
    const host = document.createElement('div');
    host.contentEditable = 'true';
    host.style.position = 'fixed';
    host.style.left = '-9999px';
    host.style.top = '0';
    host.innerHTML = draft.htmlBody;
    document.body.appendChild(host);
    const range = document.createRange();
    range.selectNodeContents(host);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand('copy');
    sel.removeAllRanges();
    host.remove();
    if (ok) return 'rich';
  } catch {
    // Fall through to plain text
  }

  try {
    await navigator.clipboard.writeText(draft.plainBody);
    return 'plain';
  } catch {
    return 'manual';
  }
}
