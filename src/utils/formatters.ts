export function formatLiveClock(
  date: Date,
  options: { format24h: boolean; showSeconds: boolean; showWeekday: boolean }
): string {
  const days = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
  const months = [
    'Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin',
    'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.',
  ];

  const dayPart = options.showWeekday
    ? `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]} `
    : '';

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  if (options.format24h) {
    const h = String(hours).padStart(2, '0');
    return `${dayPart}${h}:${minutes}${options.showSeconds ? `:${seconds}` : ''}`;
  }

  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${dayPart}${hours}:${minutes}${options.showSeconds ? `:${seconds}` : ''} ${suffix}`;
}

export function formatTimeOnly(
  date: Date,
  options: { format24h: boolean; showSeconds: boolean }
): string {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  if (options.format24h) {
    return `${String(hours).padStart(2, '0')}:${minutes}${options.showSeconds ? `:${seconds}` : ''}`;
  }
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes}${options.showSeconds ? `:${seconds}` : ''} ${suffix}`;
}

export function formatDateBadge(date: Date, showWeekday: boolean): string {
  const days = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
  const months = [
    'Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin',
    'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.',
  ];
  return showWeekday
    ? `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`
    : `${date.getDate()} ${months[date.getMonth()]}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
