import AsyncStorage from '@react-native-async-storage/async-storage';

type Primitive = string | number | boolean | null;
export type AnalyticsPayload = Record<string, Primitive>;

export type AnalyticsEventName =
  | 'screen_view'
  | 'task_created'
  | 'task_completed'
  | 'task_reopened'
  | 'task_deleted'
  | 'task_archived'
  | 'task_restored'
  | 'task_cleared_completed'
  | 'bulk_complete'
  | 'bulk_archive'
  | 'bulk_delete'
  | 'undo_action'
  | 'focus_task_selected'
  | 'pomodoro_started'
  | 'pomodoro_stopped'
  | 'pomodoro_session_logged'
  | 'meeting_tasks_extracted'
  | 'meeting_tasks_added'
  | 'notification_permission_granted'
  | 'notification_permission_denied'
  | 'task_reminder_scheduled'
  | 'task_reminder_canceled';

export interface AnalyticsEvent {
  name: AnalyticsEventName;
  timestamp: number;
  payload?: AnalyticsPayload;
}

export interface FunnelSnapshot {
  windowHours: number;
  screensVisited: number;
  taskCreated: number;
  taskCompleted: number;
  pomodoroStarted: number;
  pomodoroSessionLogged: number;
}

const ANALYTICS_STORAGE_KEY = 'analytics-events-v1';
const MAX_BUFFER_EVENTS = 500;
const EMPTY_EVENTS: AnalyticsEvent[] = [];

let writeQueue: Promise<void> = Promise.resolve();

const isPrimitive = (value: unknown): value is Primitive =>
  value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';

const sanitizePayload = (payload?: AnalyticsPayload): AnalyticsPayload | undefined => {
  if (!payload) return undefined;
  const entries = Object.entries(payload).filter((entry): entry is [string, Primitive] => isPrimitive(entry[1]));
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const clampEventBuffer = (events: AnalyticsEvent[], max = MAX_BUFFER_EVENTS) => {
  if (events.length <= max) return events;
  return events.slice(events.length - max);
};

const pushEventToBuffer = (events: AnalyticsEvent[], event: AnalyticsEvent, max = MAX_BUFFER_EVENTS) =>
  clampEventBuffer([...events, event], max);

const readEvents = async (): Promise<AnalyticsEvent[]> => {
  try {
    const raw = await AsyncStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return EMPTY_EVENTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_EVENTS;
    return parsed
      .filter((item) => item && typeof item.name === 'string' && typeof item.timestamp === 'number')
      .map((item) => ({
        name: item.name as AnalyticsEventName,
        timestamp: item.timestamp as number,
        payload: sanitizePayload(item.payload),
      }));
  } catch {
    return EMPTY_EVENTS;
  }
};

const writeEvents = async (events: AnalyticsEvent[]) => {
  try {
    await AsyncStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Intentionally swallow analytics errors.
  }
};

const enqueueWrite = (job: () => Promise<void>) => {
  writeQueue = writeQueue.then(job).catch(() => undefined);
  return writeQueue;
};

export const trackEvent = (name: AnalyticsEventName, payload?: AnalyticsPayload) => {
  const event: AnalyticsEvent = {
    name,
    timestamp: Date.now(),
    payload: sanitizePayload(payload),
  };

  void enqueueWrite(async () => {
    const events = await readEvents();
    await writeEvents(pushEventToBuffer(events, event));
  });
};

export const trackScreenView = (screenName: string) => {
  trackEvent('screen_view', { screen: screenName });
};

export const getAnalyticsEvents = async () => readEvents();

export const getRecentAnalyticsEvents = async (limit = 30) => {
  const events = await readEvents();
  if (limit <= 0) return [];
  return events.slice(Math.max(0, events.length - limit)).reverse();
};

const countEventsInWindow = (events: AnalyticsEvent[], name: AnalyticsEventName, windowStart: number) =>
  events.reduce(
    (count, event) => count + (event.name === name && event.timestamp >= windowStart ? 1 : 0),
    0
  );

export const buildFunnelSnapshot = (
  events: AnalyticsEvent[],
  nowTs = Date.now(),
  windowHours = 24
): FunnelSnapshot => {
  const windowStart = nowTs - windowHours * 60 * 60 * 1000;
  const recent = events.filter((event) => event.timestamp >= windowStart);
  const screenNames = new Set(
    recent
      .filter((event) => event.name === 'screen_view')
      .map((event) => (typeof event.payload?.screen === 'string' ? event.payload.screen : 'unknown'))
  );

  return {
    windowHours,
    screensVisited: screenNames.size,
    taskCreated: countEventsInWindow(recent, 'task_created', windowStart),
    taskCompleted: countEventsInWindow(recent, 'task_completed', windowStart),
    pomodoroStarted: countEventsInWindow(recent, 'pomodoro_started', windowStart),
    pomodoroSessionLogged: countEventsInWindow(recent, 'pomodoro_session_logged', windowStart),
  };
};

export const getFunnelSnapshot = async (windowHours = 24) =>
  buildFunnelSnapshot(await readEvents(), Date.now(), windowHours);

export const clearAnalyticsEvents = async () => {
  await writeEvents([]);
};

export const __analyticsTestUtils = {
  clampEventBuffer,
  pushEventToBuffer,
};
