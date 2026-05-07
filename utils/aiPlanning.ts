import { CategoryType, ITask, PriorityType } from '@/types/task';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskSnapshot {
  score: number;
  level: RiskLevel;
}

export interface ScheduleEntry {
  taskId: string;
  title: string;
  startAt: number;
  endAt: number;
  riskScore: number;
}

export interface MeetingTaskDraft {
  title: string;
  category: CategoryType;
  priority: PriorityType;
  estimatedMinutes: number;
  dueAt: number | null;
}

const priorityWeight: Record<PriorityType, number> = {
  high: 24,
  medium: 14,
  low: 7,
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const normalizeMinutes = (value: number) => clamp(Math.round(value), 5, 480);
const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');

const parseDateToken = (text: string, now: Date): number | null => {
  const value = normalizeText(text);

  const isoMatch = value.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+(\d{1,2})[:.](\d{2}))?/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    const hh = Number(isoMatch[4] ?? '18');
    const mm = Number(isoMatch[5] ?? '0');
    return new Date(y, m, d, hh, mm, 0, 0).getTime();
  }

  const dayFirst = value.match(/(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?(?:\s+(\d{1,2})[:.](\d{2}))?/);
  if (dayFirst) {
    const day = Number(dayFirst[1]);
    const month = Number(dayFirst[2]) - 1;
    const parsedYear = Number(dayFirst[3] ?? now.getFullYear());
    const year = parsedYear < 100 ? 2000 + parsedYear : parsedYear;
    const hh = Number(dayFirst[4] ?? '18');
    const mm = Number(dayFirst[5] ?? '0');
    return new Date(year, month, day, hh, mm, 0, 0).getTime();
  }

  if (value.includes('yarin') || value.includes('tomorrow')) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 18, 0, 0, 0).getTime();
  }
  if (value.includes('bugun') || value.includes('today')) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0, 0).getTime();
  }
  if (value.includes('haftaya') || value.includes('next week')) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 18, 0, 0, 0).getTime();
  }

  return null;
};

const estimateMinutesFromText = (text: string) => {
  const minuteMatch = text.match(/(\d{1,3})\s*(dk|dakika|min|minute|minutes)\b/i);
  if (minuteMatch) return normalizeMinutes(Number(minuteMatch[1]));

  const hourMatch = text.match(/(\d{1,2})\s*(saat|hour|hours|h)\b/i);
  if (hourMatch) return normalizeMinutes(Number(hourMatch[1]) * 60);

  return 30;
};

const priorityFromText = (text: string): PriorityType => {
  const value = normalizeText(text);
  if (/acil|urgent|kritik|critical|asap|hemen/.test(value)) return 'high';
  if (/dusuk|later|sonra/.test(value)) return 'low';
  return 'medium';
};

const categoryFromText = (text: string): CategoryType => {
  const value = normalizeText(text);
  if (/alisveris|market|shopping/.test(value)) return 'shopping';
  if (/kisisel|ev|doktor|aile|personal/.test(value)) return 'personal';
  if (/is |sunum|mail|musteri|proje|work/.test(value)) return 'work';
  return 'other';
};

const isLikelyTaskLine = (line: string) => {
  if (!line) return false;
  const normalizedLine = normalizeText(line);
  if (/^(\d+[:.]\d+\s*)?(-|\*|\[\s?\]|\d+[.)])\s+/.test(line)) return true;
  return /(yap|hazirla|gonder|kontrol|ara|bitir|planla|revize|prepare|send|check|follow up|create)/i.test(
    normalizedLine
  );
};

const cleanTaskLine = (line: string) =>
  line
    .replace(/^(\d+[:.]\d+\s*)?(-|\*|\[\s?\]|\d+[.)])\s+/i, '')
    .replace(/^[^:]{1,30}:\s+/, '')
    .trim();

export const parseMeetingNotesToTasks = (notes: string, now = new Date()): MeetingTaskDraft[] => {
  const lines = notes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const drafts: MeetingTaskDraft[] = [];

  lines.forEach((line) => {
    if (!isLikelyTaskLine(line)) return;
    const title = cleanTaskLine(line);
    if (title.length < 4) return;

    drafts.push({
      title,
      category: categoryFromText(title),
      priority: priorityFromText(title),
      estimatedMinutes: estimateMinutesFromText(title),
      dueAt: parseDateToken(title, now),
    });
  });

  return drafts.slice(0, 20);
};

export const getTaskRisk = (task: ITask, nowTs = Date.now()): RiskSnapshot => {
  if (task.isCompleted) return { score: 0, level: 'low' };

  let score = priorityWeight[task.priority];
  const ageDays = Math.max(0, Math.floor((nowTs - task.createdAt) / (1000 * 60 * 60 * 24)));
  score += Math.min(10, ageDays * 2);

  const remainingFocusGap = Math.max(0, task.estimatedMinutes - task.focusMinutes);
  score += Math.min(18, Math.round(remainingFocusGap / 12));

  if (task.subtasks.length > 0) {
    const completedSubtasks = task.subtasks.filter((subtask) => subtask.isCompleted).length;
    const ratio = completedSubtasks / task.subtasks.length;
    score += Math.round((1 - ratio) * 12);
  }

  if (task.dueAt) {
    const remainingMs = task.dueAt - nowTs;
    if (remainingMs <= 0) {
      score += 45;
    } else if (remainingMs <= 6 * 60 * 60 * 1000) {
      score += 37;
    } else if (remainingMs <= 24 * 60 * 60 * 1000) {
      score += 30;
    } else if (remainingMs <= 3 * 24 * 60 * 60 * 1000) {
      score += 20;
    } else if (remainingMs <= 7 * 24 * 60 * 60 * 1000) {
      score += 10;
    }
  } else {
    score += 6;
  }

  const normalized = clamp(score, 0, 100);
  if (normalized >= 80) return { score: normalized, level: 'critical' };
  if (normalized >= 60) return { score: normalized, level: 'high' };
  if (normalized >= 35) return { score: normalized, level: 'medium' };
  return { score: normalized, level: 'low' };
};

const nextSlot = (now: Date) => {
  const next = new Date(now);
  const minute = next.getMinutes();
  const rounded = minute % 5 === 0 ? minute : minute + (5 - (minute % 5));
  next.setMinutes(rounded, 0, 0);
  return next.getTime();
};

export const buildAutoSchedule = (tasks: ITask[], now = new Date()): ScheduleEntry[] => {
  const active = tasks.filter((task) => !task.isCompleted);
  if (active.length === 0) return [];

  const nowTs = now.getTime();
  const ranked = active
    .map((task) => ({ task, risk: getTaskRisk(task, nowTs) }))
    .sort((a, b) => b.risk.score - a.risk.score);

  const maxEntries = 8;
  const entries: ScheduleEntry[] = [];

  let cursor = nextSlot(now);
  const dayStart = startOfDay(now);
  const workStart = dayStart + 9 * 60 * 60 * 1000;
  const workEnd = dayStart + 22 * 60 * 60 * 1000;
  if (cursor < workStart) cursor = workStart;

  for (const item of ranked) {
    if (entries.length >= maxEntries) break;
    const leftMinutes = Math.max(20, item.task.estimatedMinutes - item.task.focusMinutes);
    const blockMinutes = clamp(Math.ceil(leftMinutes / 5) * 5, 25, 90);
    const end = cursor + blockMinutes * 60 * 1000;

    if (end > workEnd) break;

    entries.push({
      taskId: item.task.id,
      title: item.task.title,
      startAt: cursor,
      endAt: end,
      riskScore: item.risk.score,
    });

    cursor = end + 10 * 60 * 1000;
  }

  return entries;
};
