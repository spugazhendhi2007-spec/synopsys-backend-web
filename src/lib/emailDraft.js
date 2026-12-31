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

function detailRowsHtml(rows, accentColor = '#120F1A') {
  return rows
    .map(
      ([label, value], i) => `
        <tr>
          <td style="padding:7px 12px 7px 0;font-size:13px;color:#5A5368;vertical-align:top;width:36%;${
            i > 0 ? 'border-top:1px solid #ECE8F3;' : ''
          }">${esc(label)}</td>
          <td style="padding:7px 0;font-size:13px;font-weight:700;color:${
            label === 'Payment Status'
              ? '#067647'
              : label === 'Registration ID'
              ? '#5A2982'
              : accentColor
          };vertical-align:top;${i > 0 ? 'border-top:1px solid #ECE8F3;' : ''}">${esc(value)}</td>
        </tr>`
    )
    .join('');
}

/**
 * Generates a themed, Gmail-paste-safe rich HTML confirmation email (and plain-text fallback).
 * - Never generates a payment-confirmed email for unverified (`pending` / `rejected`) participants.
 * - Never exposes raw {{PLACEHOLDER}} variables.
 * - Uses inline table styles only (no <style> blocks or flex/grid) so Gmail preserves colors,
 *   cards, bold headings, borders, spacing, and clickable hyperlinks on Ctrl+V paste.
 * - Strictly instructs verified participants that all further updates are shared ONLY in the
 *   official WhatsApp group.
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
  const eventVenue = clean(WORKSHOP.event.venueName);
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
        'ACCOMMODATION REQUEST (SEPARATE FROM WORKSHOP FEE)',
        `Check-in: ${formatDateTimeIST(record.accommodationCheckIn)}`,
        `Check-out: ${formatDateTimeIST(record.accommodationCheckOut)}`,
        `Indicative Stay Fee: ${formatINR(record.accommodationEstimatedInr)} (${record.accommodationPeriods} × 24h period(s))`,
        'Note: Accommodation is NOT confirmed yet and is billed separately. Our volunteers will contact you regarding availability and payment.',
      ].join('\n')
    : '';

  const accomHtml = record.needAccommodation
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:18px 0;background-color:#F6F1FC;border:1px solid #DECFF2;border-left:4px solid #5A2982;border-radius:10px;">
        <tr>
          <td style="padding:14px 16px;">
            <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#4B1F70;letter-spacing:0.01em;">&#127968; Accommodation Request (Separate · Pay Later)</p>
            <p style="margin:0 0 4px 0;font-size:13px;color:#2E293B;"><strong>Check-in:</strong> ${esc(formatDateTimeIST(record.accommodationCheckIn))}</p>
            <p style="margin:0 0 4px 0;font-size:13px;color:#2E293B;"><strong>Check-out:</strong> ${esc(formatDateTimeIST(record.accommodationCheckOut))}</p>
            <p style="margin:0 0 8px 0;font-size:13px;color:#2E293B;"><strong>Indicative Stay Fee:</strong> ${esc(formatINR(record.accommodationEstimatedInr))} (${esc(record.accommodationPeriods)} × 24h period(s))</p>
            <p style="margin:0;font-size:12px;line-height:1.5;color:#4A206D;">Accommodation is <strong>not confirmed yet</strong> and is charged separately from the workshop fee. Our accommodation volunteers will contact you shortly.</p>
          </td>
        </tr>
      </table>`
    : '';

  let plainBody;
  let htmlBody;

  if (isVerified) {
    const regRows = [
      ['Registration ID', regId],
      ['Participant Name', participantName],
      ['Institution', institutionName],
      ['Department', department],
      ['Registration Fee', feeFormatted],
      ['Payment Status', 'Successfully Verified'],
    ].filter(([, val]) => Boolean(String(val || '').trim()));

    const eventRows = [
      ['Date', eventDate],
      ['Time', eventTime],
      ['Duration', eventDuration],
      ['Venue', eventVenue],
    ].filter(([, val]) => Boolean(val));

    const whatsappText = whatsappUrl
      ? [
          '',
          'MANDATORY: JOIN THE OFFICIAL WHATSAPP GROUP',
          'All further instructions — including reporting updates, schedule changes, lab requirements, and workshop announcements — will be shared ONLY in this official WhatsApp group. Every confirmed participant must join.',
          `Join here: ${whatsappUrl}`,
        ].join('\n')
      : '';

    const whatsappHtml = whatsappUrl
      ? `
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:20px 0;background-color:#ECFDF3;border:1px solid #ABEFC6;border-left:4px solid #067647;border-radius:10px;">
        <tr>
          <td style="padding:16px 18px;">
            <p style="margin:0 0 6px 0;font-size:14px;font-weight:700;color:#065F3B;">&#128242; Mandatory: Join the Official WhatsApp Group</p>
            <p style="margin:0 0 12px 0;font-size:13px;line-height:1.55;color:#14432F;"><strong>Important:</strong> All further instructions — including reporting instructions, workshop schedules, lab setup guidelines, and announcements — will be shared <strong>only in this official WhatsApp group</strong>. Please join immediately.</p>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 10px 0;">
              <tr>
                <td style="background-color:#067647;border-radius:999px;">
                  <a href="${esc(whatsappUrl)}" style="display:inline-block;padding:10px 20px;font-size:13px;font-weight:700;color:#FFFFFF;text-decoration:none;">Join Official WhatsApp Group &rarr;</a>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:12px;color:#1B5E42;word-break:break-all;">Direct link: <a href="${esc(whatsappUrl)}" style="color:#067647;font-weight:700;text-decoration:underline;">${esc(whatsappUrl)}</a></p>
          </td>
        </tr>
      </table>`
      : '';

    const resourceTextRows = [
      websiteUrl ? `Event Website: ${websiteUrl}` : '',
      `Instagram: ${instagramUrl}`,
      `LinkedIn: ${linkedinUrl}`,
    ].filter(Boolean);

    plainBody = [
      `Dear ${participantName},`,
      '',
      'Warm greetings from the Department of Electronics Engineering – VLSI Design & Technology, Sri Shakthi Institute of Engineering and Technology, Coimbatore.',
      '',
      `We are delighted to confirm your seat for ${workshopName} (dc_shell & icc2_shell). Your payment has been successfully verified.`,
      '',
      'REGISTRATION DETAILS',
      ...regRows.map(([k, v]) => `${k}: ${v}`),
      ...(eventRows.length
        ? ['', 'DATE & VENUE', ...eventRows.map(([k, v]) => `${k}: ${v}`)]
        : []),
      accomText,
      whatsappText,
      '',
      'IMPORTANT INSTRUCTIONS',
      '- Carry your valid institutional ID card or approved identification.',
      '- Keep your Registration ID available for onsite check-in.',
      '- Follow the reporting timings and further guidelines shared in the official WhatsApp group.',
      '',
      'OFFICIAL RESOURCES',
      ...resourceTextRows,
      '',
      'We look forward to welcoming you to the VLSI Research Lab!',
      '',
      'Warm regards,',
      `${workshopName} Organizing Team`,
      'Department of EE – VLSI Design & Technology',
      'Sri Shakthi Institute of Engineering and Technology, Coimbatore',
      'VLSI Research Lab, 1st Floor, Tech Park',
      labEmail,
    ]
      .filter((line) => line !== undefined)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    htmlBody = `
<div style="margin:0;padding:12px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#14121B;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E4DCEF;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#14121B;">
    <tr>
      <td style="padding:24px 26px;background-color:#26113D;background-image:linear-gradient(135deg,#1A0C2A 0%,#5A2982 100%);color:#FFFFFF;">
        <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#DEC6FA;">SIET &middot; EE (VDT) &middot; COIMBATORE</p>
        <p style="margin:0 0 4px 0;font-size:22px;font-weight:700;line-height:1.2;color:#FFFFFF;">${esc(workshopName)}</p>
        <p style="margin:0;font-size:13px;color:#E9DAF9;">Hands-on <strong>dc_shell</strong> &amp; <strong>icc2_shell</strong> &middot; ${esc(eventDate)}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 26px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px 0;">
          <tr>
            <td style="padding:5px 12px;background-color:#ECFDF3;border:1px solid #ABEFC6;border-radius:999px;font-size:12px;font-weight:700;color:#067647;">&#10003; Registration &amp; Payment Confirmed</td>
          </tr>
        </table>

        <p style="margin:0 0 12px 0;font-size:14px;color:#14121B;">Dear <strong>${esc(participantName)}</strong>,</p>
        <p style="margin:0 0 12px 0;font-size:14px;color:#2E293B;">Warm greetings from the <strong>Department of Electronics Engineering &ndash; VLSI Design &amp; Technology, Sri Shakthi Institute of Engineering and Technology, Coimbatore.</strong></p>
        <p style="margin:0 0 18px 0;font-size:14px;color:#2E293B;">Your registration and payment for <strong>${esc(workshopName)}</strong> have been <strong>successfully verified</strong>, and your seat is officially confirmed.</p>

        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 16px 0;background-color:#FAF9FC;border:1px solid #E6E1F0;border-radius:10px;">
          <tr>
            <td style="padding:14px 16px;">
              <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#5A2982;letter-spacing:0.02em;">&#9989; Registration Details</p>
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                ${detailRowsHtml(regRows)}
              </table>
            </td>
          </tr>
        </table>

        ${
          eventRows.length
            ? `
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 16px 0;background-color:#F6F1FC;border:1px solid #DECFF2;border-left:4px solid #5A2982;border-radius:10px;">
          <tr>
            <td style="padding:14px 16px;">
              <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#4B1F70;letter-spacing:0.02em;">&#128197; Date &amp; Venue</p>
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                ${detailRowsHtml(eventRows, '#1E1130')}
              </table>
            </td>
          </tr>
        </table>`
            : ''
        }

        ${accomHtml}
        ${whatsappHtml}

        <p style="margin:20px 0 8px 0;font-size:14px;font-weight:700;color:#120F1A;">&#128187; Important Instructions</p>
        <ul style="margin:0 0 18px 0;padding-left:20px;font-size:13px;color:#2E293B;line-height:1.6;">
          <li style="margin:0 0 4px 0;">Carry your valid institutional ID card or approved identification.</li>
          <li style="margin:0 0 4px 0;">Keep your Registration ID (<strong>${esc(regId)}</strong>) ready for onsite check-in.</li>
          <li style="margin:0 0 4px 0;">Follow the reporting timings and further guidelines shared in the official WhatsApp group.</li>
        </ul>

        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 18px 0;background-color:#FAF9FC;border:1px solid #ECE8F3;border-radius:10px;">
          <tr>
            <td style="padding:12px 16px;font-size:13px;color:#2E293B;">
              <p style="margin:0 0 6px 0;font-weight:700;color:#120F1A;">&#127760; Official Resources</p>
              ${
                websiteUrl
                  ? `<p style="margin:0 0 4px 0;"><strong>Event Website:</strong> <a href="${esc(websiteUrl)}" style="color:#5A2982;text-decoration:underline;">${esc(websiteUrl)}</a></p>`
                  : ''
              }
              <p style="margin:0 0 4px 0;"><strong>Instagram:</strong> <a href="${esc(instagramUrl)}" style="color:#5A2982;text-decoration:underline;">@_beyond_silicon</a></p>
              <p style="margin:0;"><strong>LinkedIn:</strong> <a href="${esc(linkedinUrl)}" style="color:#5A2982;text-decoration:underline;">SIET EE (VLSI Design &amp; Technology)</a></p>
            </td>
          </tr>
        </table>

        <p style="margin:0 0 14px 0;font-size:14px;color:#2E293B;">We look forward to welcoming you to the <strong>VLSI Research Lab</strong> for two focused days of hands-on ASIC physical design learning.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 26px;background-color:#F7F5FA;border-top:1px solid #EAE4F3;font-size:12px;line-height:1.55;color:#484256;">
        <p style="margin:0 0 2px 0;">Warm regards,</p>
        <p style="margin:0 0 2px 0;font-size:13px;font-weight:700;color:#1E1130;">${esc(workshopName)} Organizing Team</p>
        <p style="margin:0 0 2px 0;">Department of EE &ndash; VLSI Design &amp; Technology</p>
        <p style="margin:0 0 2px 0;">Sri Shakthi Institute of Engineering and Technology, Coimbatore</p>
        <p style="margin:0 0 2px 0;">VLSI Research Lab, 1st Floor, Tech Park</p>
        <p style="margin:0;"><a href="mailto:${esc(labEmail)}" style="color:#5A2982;font-weight:700;text-decoration:underline;">${esc(labEmail)}</a></p>
      </td>
    </tr>
  </table>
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
  <p style="margin:0;">Warm regards,<br/><strong>${esc(workshopName)} Organizing Team</strong><br/>Department of EE &ndash; VLSI Design &amp; Technology<br/>Sri Shakthi Institute of Engineering and Technology, Coimbatore<br/><a href="mailto:${esc(labEmail)}" style="color:#5A2982;text-decoration:underline;">${esc(labEmail)}</a></p>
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
  <p style="margin:0;">Warm regards,<br/><strong>${esc(workshopName)} Organizing Team</strong><br/>Department of EE &ndash; VLSI Design &amp; Technology<br/>Sri Shakthi Institute of Engineering and Technology, Coimbatore<br/><a href="mailto:${esc(labEmail)}" style="color:#5A2982;text-decoration:underline;">${esc(labEmail)}</a></p>
</div>`.trim();
  }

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
 * into Gmail preserves colors, card borders, bold headings, spacing, and clickable hyperlinks.
 */
export async function copyRichEmail(draft) {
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
