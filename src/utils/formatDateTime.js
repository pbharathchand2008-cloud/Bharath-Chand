/**
 * Formats an HTML datetime-local string (e.g. "2026-12-15T19:30")
 * into a human-readable date and time string.
 */
export function formatDateTime(dateTimeString) {
  if (!dateTimeString) return '—';

  const parsed = new Date(dateTimeString);
  if (Number.isNaN(parsed.getTime())) {
    return dateTimeString;
  }

  return parsed.toLocaleString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Returns the current local date-time formatted for a datetime-local input's `min` attribute.
 */
export function getCurrentLocalDateTimeMin() {
  const now = new Date();
  const offsetMinutes = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offsetMinutes * 60000);
  return local.toISOString().slice(0, 16);
}
