import { AppLanguage } from '@/store/useSettingsStore';
import { ITask } from '@/types/task';
import {
  cancelTaskReminder,
  configureNotificationPresentation,
  isFutureReminder,
  scheduleTaskReminder,
} from '@/utils/notifications';
import { useEffect, useRef } from 'react';

type ReminderSnapshot = {
  reminderAt: number | null;
  reminderNotificationId: string | null;
};

type ReminderMap = Map<string, ReminderSnapshot>;

const toReminderMap = (tasks: ITask[]): ReminderMap =>
  new Map(
    tasks.map((task) => [
      task.id,
      {
        reminderAt: task.reminderAt,
        reminderNotificationId: task.reminderNotificationId,
      },
    ])
  );

export const useReminderScheduler = (
  tasks: ITask[],
  language: AppLanguage,
  updateTask: (id: string, updates: Partial<Pick<ITask, 'reminderNotificationId'>>) => void
) => {
  const previousTasksRef = useRef<ReminderMap>(new Map());

  useEffect(() => {
    configureNotificationPresentation();
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const syncReminders = async () => {
      const previousMap = previousTasksRef.current;
      const currentMap = toReminderMap(tasks);

      for (const [taskId, snapshot] of previousMap.entries()) {
        if (currentMap.has(taskId) || !snapshot.reminderNotificationId) continue;
        await cancelTaskReminder(snapshot.reminderNotificationId, taskId);
      }

      for (const task of tasks) {
        const previous = previousMap.get(task.id);
        const hasNotificationId = Boolean(task.reminderNotificationId);
        const reminderChanged = previous ? previous.reminderAt !== task.reminderAt : false;
        const shouldSchedule = isFutureReminder(task.reminderAt);

        if (!shouldSchedule) {
          if (task.reminderNotificationId) {
            await cancelTaskReminder(task.reminderNotificationId, task.id);
            if (!isCancelled) {
              updateTask(task.id, { reminderNotificationId: null });
            }
          }
          continue;
        }

        if (!hasNotificationId || reminderChanged) {
          if (task.reminderNotificationId) {
            await cancelTaskReminder(task.reminderNotificationId, task.id);
          }

          const nextId = await scheduleTaskReminder(task, language);
          if (isCancelled) return;

          if (nextId) {
            if (nextId !== task.reminderNotificationId) {
              updateTask(task.id, { reminderNotificationId: nextId });
            }
          } else if (task.reminderNotificationId) {
            updateTask(task.id, { reminderNotificationId: null });
          }
        }
      }

      previousTasksRef.current = currentMap;
    };

    void syncReminders();

    return () => {
      isCancelled = true;
    };
  }, [language, tasks, updateTask]);
};
