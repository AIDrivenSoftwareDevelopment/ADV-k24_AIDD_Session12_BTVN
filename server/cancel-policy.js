const DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function getCurrentDateTime(nowIso = process.env.NOW_ISO) {
  if (typeof nowIso === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(nowIso.trim())) {
    const trimmed = nowIso.trim();
    return {
      date: trimmed.slice(0, 10),
      time: trimmed.slice(11, 16),
    };
  }

  const now = nowIso ? new Date(nowIso) : new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const pick = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return {
    date: `${pick('year')}-${pick('month')}-${pick('day')}`,
    time: `${pick('hour')}:${pick('minute')}`,
  };
}

export function hasBookingStarted(booking, now = getCurrentDateTime()) {
  if (!booking?.date || !booking?.startTime) return false;
  return `${booking.date}T${booking.startTime}` <= `${now.date}T${now.time}`;
}

export function validateCancellation(booking, now = getCurrentDateTime()) {
  if (booking.status === 'cancelled') {
    return {status: 409, error: 'Lịch này đã được hủy trước đó'};
  }
  if (hasBookingStarted(booking, now)) {
    return {status: 409, error: 'Không thể hủy lịch đã bắt đầu'};
  }
  return null;
}
