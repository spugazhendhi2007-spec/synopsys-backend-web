/**
 * Accommodation billing & 24-hour period math (per Event Accommodation Addendum).
 *
 * Rules:
 *   - ₹500 per person per 24-hour period starting from actual/expected check-in time,
 *     NOT by calendar date or midnight.
 *   - Accommodation is NEVER added to the ₹1,000 event registration checkout.
 */

export const ACCOMMODATION_RATE_PER_24H = 500;

export function calculateStayPeriods(checkInIso, checkOutIso) {
  if (!checkInIso || !checkOutIso) {
    return { valid: false, hours: 0, periods: 0, estimatedFee: 0, error: 'Choose both check-in and check-out date/time.' };
  }
  const start = new Date(checkInIso);
  const end = new Date(checkOutIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { valid: false, hours: 0, periods: 0, estimatedFee: 0, error: 'Invalid date/time selected.' };
  }
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) {
    return { valid: false, hours: 0, periods: 0, estimatedFee: 0, error: 'Check-out must be after check-in.' };
  }
  const hours = diffMs / (1000 * 60 * 60);
  const periods = Math.max(1, Math.ceil(hours / 24));
  return {
    valid: true,
    hours: Number(hours.toFixed(1)),
    periods,
    estimatedFee: periods * ACCOMMODATION_RATE_PER_24H,
    error: '',
  };
}

export function formatDateTimeIST(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
