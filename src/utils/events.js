export const EVENT_CATEGORIES = ['Exam', 'Holiday', 'Fest', 'Workshop', 'Seminar', 'Deadline', 'Other'];

export function getKolkataParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return {
    date: `${value('year')}-${value('month')}-${value('day')}`,
    time: `${value('hour')}:${value('minute')}:${value('second')}`,
  };
}

export function getEventStatus(event, now = new Date()) {
  if (!event?.date || !/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return 'Completed';
  const kolkataNow = getKolkataParts(now);
  const nowMinutes = toMinutes(kolkataNow.time);
  const startMinutes = event.startTime ? toMinutes(`${event.startTime}:00`) : 0;
  const endMinutes = event.endTime ? toMinutes(`${event.endTime}:00`) : 1439;

  if (event.date > kolkataNow.date) return 'Upcoming';
  if (event.date < kolkataNow.date) return 'Completed';
  if (nowMinutes < startMinutes) return 'Upcoming';
  if (nowMinutes <= endMinutes) return 'Ongoing';
  return 'Completed';
}

export function toMinutes(time) {
  if (!time) return 0;
  const [hour, minute] = String(time).replace(/:00$/, '').split(':');
  return Number(hour) * 60 + Number(minute);
}

export function formatTime(time) {
  if (!time) return '';
  const [hour, minute] = time.split(':').map(Number);
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
}

export function friendlyDateLabel(eventDate) {
  if (!eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return 'Date unavailable';
  const today = getKolkataParts().date;
  const date = new Date(`${eventDate}T12:00:00+05:30`);
  const todayDate = new Date(`${today}T12:00:00+05:30`);
  const diff = Math.round((date - todayDate) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff > 1) return `In ${diff} days`;
  if (diff === -1) return 'Ended 1 day ago';
  return `Ended ${Math.abs(diff)} days ago`;
}

export function isAudienceRelevant(event, user) {
  if (!event.audience || event.audience === 'All') return true;
  if (typeof event.audience === 'string') return event.audience === 'All';
  if (user?.role === 'faculty' || user?.role === 'admin') {
    return (
      !event.audience.branch ||
      event.audience.branch === 'All' ||
      event.audience.branch === user.department
    );
  }
  return (
    (!event.audience.branch || event.audience.branch === 'All' || event.audience.branch === user.department) &&
    (!event.audience.year || event.audience.year === 'All' || event.audience.year === String(user.year)) &&
    (!event.audience.section || event.audience.section === 'All' || event.audience.section === user.section)
  );
}
