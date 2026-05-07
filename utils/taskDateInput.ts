export const toDateInput = (value: number | null) => {
  if (!value) return '';
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const parseDateInput = (value: string): number | null => {
  const raw = value.trim();
  if (!raw) return null;
  const match = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4] ?? '18');
  const minute = Number(match[5] ?? '0');
  return new Date(year, month, day, hour, minute, 0, 0).getTime();
};

export const isDateInputValid = (value: string) => {
  if (!value.trim()) return true;
  return /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/.test(value.trim());
};

export const toScheduleText = (value: number, language: 'tr' | 'en') =>
  new Date(value).toLocaleTimeString(language === 'tr' ? 'tr-TR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
