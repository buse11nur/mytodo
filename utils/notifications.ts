import { t } from '@/constants/i18n';
import { AppLanguage } from '@/store/useSettingsStore';
import { ITask } from '@/types/task';
import { trackEvent } from '@/utils/analytics';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

let presentationConfigured = false;
let channelConfigured = false;
let permissionCache: boolean | null = null;

export const configureNotificationPresentation = () => {
  if (presentationConfigured) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  presentationConfigured = true;
};

const ensureAndroidNotificationChannel = async () => {
  if (Platform.OS !== 'android' || channelConfigured) return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Default',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#0ea5e9',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  channelConfigured = true;
};

export const ensureNotificationPermissions = async () => {
  if (permissionCache === true) return true;
  try {
    configureNotificationPresentation();
    await ensureAndroidNotificationChannel();

    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      trackEvent('notification_permission_granted', { source: 'current' });
      permissionCache = true;
      return permissionCache;
    }

    const requested = await Notifications.requestPermissionsAsync();
    if (requested.granted) {
      trackEvent('notification_permission_granted', { source: 'request' });
      permissionCache = true;
      return permissionCache;
    }

    trackEvent('notification_permission_denied', { canAskAgain: requested.canAskAgain });
    return false;
  } catch {
    return false;
  }
};

const reminderBody = (language: AppLanguage, title: string) => `${t(language, 'taskReminderBodyPrefix')} ${title}`;

export const scheduleTaskReminder = async (
  task: Pick<ITask, 'id' | 'title' | 'reminderAt'>,
  language: AppLanguage
) => {
  if (!task.reminderAt || task.reminderAt <= Date.now()) return null;

  const granted = await ensureNotificationPermissions();
  if (!granted) return null;

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: t(language, 'taskReminderTitle'),
        body: reminderBody(language, task.title),
        data: { taskId: task.id, kind: 'task-reminder' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: task.reminderAt,
        channelId: 'default',
      },
    });

    trackEvent('task_reminder_scheduled', { taskId: task.id });
    return notificationId;
  } catch {
    return null;
  }
};

export const cancelTaskReminder = async (notificationId: string, taskId?: string) => {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    trackEvent('task_reminder_canceled', { taskId: taskId ?? null });
  } catch {
    // Intentionally swallow notification cancel errors.
  }
};

export const isFutureReminder = (reminderAt: number | null) =>
  typeof reminderAt === 'number' && Number.isFinite(reminderAt) && reminderAt > Date.now();
