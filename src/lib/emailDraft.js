import { WORKSHOP, formatINR } from '../data/workshop';
import { formatDateTimeIST } from './accommodation';

/**
 * Generates a single conditional official communication draft for manual sending.
 * Never claims an email was sent automatically.
 */
export function buildOfficialEmailDraft(record) {
  const isVerified = record.status === 'verified';
  const isRejected = record.status === 'rejected';

  const subject = isVerified
    ? `Confirmed: ${WORKSHOP.brand.title} [${record.regId}]`
    : isRejected
    ? `Action Needed: Payment Verification Issue — ${WORKSHOP.brand.title} [${record.regId}]`
    : `Registration Received (Verification Pending): ${WORKSHOP.brand.title} [${record.regId}]`;

  const accomNoteText = record.needAccommodation
    ? `\nAccommodation Request (Separate from Workshop Fee):\nWe recorded your optional accommodation request (${formatDateTimeIST(record.accommodationCheckIn)} to ${formatDateTimeIST(record.accommodationCheckOut)}, ${record.accommodationPeriods} × 24h period(s), indicative ${formatINR(record.accommodationEstimatedInr)}). Your accommodation is NOT confirmed yet and is paid separately — our accommodation volunteers will contact you shortly to confirm availability and payment instructions.\n`
    : '';

  const accomNoteHtml = record.needAccommodation
    ? `<p style="margin:14px 0;padding:12px 14px;background:#F5EFFA;border-left:3px solid #5A2982;border-radius:6px;"><strong>Accommodation Request (Separate):</strong> We received your optional request (${formatDateTimeIST(record.accommodationCheckIn)} to ${formatDateTimeIST(record.accommodationCheckOut)}, ${record.accommodationPeriods} × 24h period(s), indicative ${formatINR(record.accommodationEstimatedInr)}). Accommodation is <strong>not confirmed yet</strong> and is paid separately — our volunteers will contact you shortly to confirm availability and payment.</p>`
    : '';

  let plainBody;
  let htmlBody;

  if (isVerified) {
    plainBody = [
      `Dear ${record.fullName},`,
      '',
      `Your registration and payment of ${formatINR(record.eventFeeInr)} (UTR: ${record.upiUtr}) for the ${WORKSHOP.brand.title} have been verified and confirmed.`,
      '',
      `Registration ID: ${record.regId}`,
      `Category: ${record.category}`,
      `Organization: ${record.organization} (${record.roleDetail})`,
      `Dates: ${WORKSHOP.event.datesDisplay}`,
      `Timing: ${WORKSHOP.event.timeRange}`,
      `Tools Covered: dc_shell (Design Compiler) & icc2_shell (IC Compiler II)`,
      `Venue: ${WORKSHOP.event.venueName}, ${WORKSHOP.brand.institution}, Coimbatore`,
      accomNoteText,
      'Please carry your college/organization ID card and arrive 30 minutes prior for check-in.',
      '',
      'Warm regards,',
      WORKSHOP.brand.department,
      `${WORKSHOP.brand.institution}, Coimbatore`,
    ].join('\n');

    htmlBody = `
<div style="font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.55;color:#14121B;">
  <p>Dear <strong>${record.fullName}</strong>,</p>
  <p>Your registration and workshop payment of <strong>${formatINR(record.eventFeeInr)}</strong> (UTR: <code>${record.upiUtr}</code>) for the <strong>${WORKSHOP.brand.title}</strong> have been <strong>verified and confirmed</strong>.</p>
  <p>
    <strong>Registration ID:</strong> ${record.regId}<br/>
    <strong>Category:</strong> ${record.category}<br/>
    <strong>Organization:</strong> ${record.organization} (${record.roleDetail})<br/>
    <strong>Dates:</strong> ${WORKSHOP.event.datesDisplay}<br/>
    <strong>Timing:</strong> ${WORKSHOP.event.timeRange}<br/>
    <strong>Tools Covered:</strong> <code>dc_shell</code> &amp; <code>icc2_shell</code><br/>
    <strong>Venue:</strong> ${WORKSHOP.event.venueName}, ${WORKSHOP.brand.institution}, Coimbatore
  </p>
  ${accomNoteHtml}
  <p>Please carry your college/organization ID card and arrive 30 minutes before the opening session for check-in.</p>
  <p>Warm regards,<br/><strong>${WORKSHOP.brand.department}</strong><br/>${WORKSHOP.brand.institution}, Coimbatore</p>
</div>`.trim();
  } else if (isRejected) {
    plainBody = [
      `Dear ${record.fullName},`,
      '',
      `We could not verify your payment submission for ${WORKSHOP.brand.title} (${record.regId}, UTR: ${record.upiUtr}).`,
      `Reason: ${record.rejectionReason || 'Verification issue — please reply to the organizing team.'}`,
      '',
      'Please reply to this email with your corrected UPI reference or proof before submitting a second payment.',
      '',
      'Warm regards,',
      WORKSHOP.brand.department,
      WORKSHOP.brand.institution,
    ].join('\n');

    htmlBody = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.55;color:#14121B;"><p>Dear <strong>${record.fullName}</strong>,</p><p>We could not verify your payment submission for <strong>${WORKSHOP.brand.title}</strong> (<strong>${record.regId}</strong>, UTR: <code>${record.upiUtr}</code>).</p><p><strong>Reason:</strong> ${record.rejectionReason || 'Verification issue — please reply to the organizing team.'}</p><p>Please reply to this email before making any second payment.</p><p>Warm regards,<br/><strong>${WORKSHOP.brand.department}</strong><br/>${WORKSHOP.brand.institution}</p></div>`;
  } else {
    plainBody = [
      `Dear ${record.fullName},`,
      '',
      `We have received your registration (${record.regId}) and UPI reference (${record.upiUtr}) for the ${WORKSHOP.brand.title} on ${WORKSHOP.event.datesDisplay}.`,
      `Status: Payment verification pending (${formatINR(record.eventFeeInr)}).`,
      accomNoteText,
      'You will receive a confirmation email once our organizing team verifies your payment against bank records.',
      '',
      'Warm regards,',
      WORKSHOP.brand.department,
      WORKSHOP.brand.institution,
    ].join('\n');

    htmlBody = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.55;color:#14121B;"><p>Dear <strong>${record.fullName}</strong>,</p><p>We have received your registration (<strong>${record.regId}</strong>) and UPI reference (<code>${record.upiUtr}</code>) for the <strong>${WORKSHOP.brand.title}</strong> on ${WORKSHOP.event.datesDisplay}.</p><p><strong>Status:</strong> Payment verification pending (${formatINR(record.eventFeeInr)}).</p>${accomNoteHtml}<p>You will receive a confirmation email once our team verifies your payment against bank records.</p><p>Warm regards,<br/><strong>${WORKSHOP.brand.department}</strong><br/>${WORKSHOP.brand.institution}</p></div>`;
  }

  const mailtoUrl = `mailto:${encodeURIComponent(record.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainBody)}`;
  return { to: record.email, subject, plainBody, htmlBody, mailtoUrl };
}

export async function copyRichEmail(draft) {
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      const htmlBlob = new Blob([draft.htmlBody], { type: 'text/html' });
      const textBlob = new Blob([draft.plainBody], { type: 'text/plain' });
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob }),
      ]);
      return 'rich';
    }
  } catch {
    // Fallback to plain text copy
  }
  await navigator.clipboard.writeText(`To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.plainBody}`);
  return 'plain';
}
