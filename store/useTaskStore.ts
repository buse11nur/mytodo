import AsyncStorage from '@react-native-async-storage/async-storage';
import { trackEvent } from '@/utils/analytics';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  CategoryType,
  IArchivedTask,
  ISubTask,
  ITask,
  PriorityType,
  TaskSourceType,
  TaskRecurrence,
} from '../types/task';

interface AddTaskOptions {
  estimatedMinutes?: number;
  dueAt?: number | null;
  reminderAt?: number | null;
  source?: TaskSourceType;
  notes?: string;
  isPinned?: boolean;
  recurrence?: TaskRecurrence;
}

interface TaskState {
  tasks: ITask[];
  archivedTasks: IArchivedTask[];
  addTask: (title: string, category: CategoryType, priority: PriorityType, options?: AddTaskOptions) => void;
  insertTask: (task: ITask) => void;
  insertTasks: (tasks: ITask[]) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  archiveTask: (id: string) => void;
  restoreArchivedTask: (id: string) => void;
  deleteArchivedTask: (id: string) => void;
  clearCompleted: () => void;
  togglePinTask: (id: string) => void;
  updateTask: (
    id: string,
    updates: Partial<
      Pick<
        ITask,
        | 'title'
        | 'category'
        | 'priority'
        | 'reminderAt'
        | 'reminderNotificationId'
        | 'estimatedMinutes'
        | 'dueAt'
        | 'notes'
        | 'isPinned'
        | 'recurrence'
      >
    >
  ) => void;
  reorderTasks: (nextTasks: ITask[]) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  removeSubtask: (taskId: string, subtaskId: string) => void;
  addFocusMinutes: (taskId: string, minutes: number) => void;
}

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const normalizeCategory = (value: unknown): CategoryType => {
  const raw = String(value ?? '').toLowerCase();
  if (raw.includes('work') || raw.includes('is') || raw.includes('iş')) return 'work';
  if (raw.includes('personal') || raw.includes('kisisel') || raw.includes('kişisel')) return 'personal';
  if (raw.includes('shopping') || raw.includes('alisveris') || raw.includes('alışveriş')) return 'shopping';
  return 'other';
};

const normalizePriority = (value: unknown): PriorityType => {
  if (value === 'high' || value === 'medium' || value === 'low') return value;
  return 'medium';
};

const normalizeSource = (value: unknown): TaskSourceType => {
  return value === 'meeting' ? 'meeting' : 'manual';
};

const normalizeRecurrence = (value: unknown): TaskRecurrence => {
  return value === 'daily' || value === 'weekly' || value === 'monthly' ? value : 'none';
};

const normalizeEstimatedMinutes = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 30;
  return Math.min(480, Math.max(5, Math.round(value)));
};

const normalizeNotes = (value: unknown) => {
  if (typeof value !== 'string') return '';
  return value.slice(0, 2000);
};

const normalizeSubtasks = (value: unknown): ISubTask[] => {
  if (!Array.isArray(value)) return [];
  return value.map((item) => ({
    id: typeof item?.id === 'string' ? item.id : createId(),
    title: typeof item?.title === 'string' ? item.title : '',
    isCompleted: Boolean(item?.isCompleted),
    createdAt: typeof item?.createdAt === 'number' ? item.createdAt : Date.now(),
  }));
};

const normalizeTask = (task: any): ITask => ({
  id: typeof task?.id === 'string' ? task.id : createId(),
  title: typeof task?.title === 'string' ? task.title : '',
  isCompleted: Boolean(task?.isCompleted),
  createdAt: typeof task?.createdAt === 'number' ? task.createdAt : Date.now(),
  completedAt: typeof task?.completedAt === 'number' ? task.completedAt : null,
  category: normalizeCategory(task?.category),
  priority: normalizePriority(task?.priority),
  estimatedMinutes: normalizeEstimatedMinutes(task?.estimatedMinutes),
  dueAt: typeof task?.dueAt === 'number' ? task.dueAt : null,
  source: normalizeSource(task?.source),
  focusMinutes: typeof task?.focusMinutes === 'number' ? task.focusMinutes : 0,
  subtasks: normalizeSubtasks(task?.subtasks),
  reminderAt: typeof task?.reminderAt === 'number' ? task.reminderAt : null,
  reminderNotificationId: typeof task?.reminderNotificationId === 'string' ? task.reminderNotificationId : null,
  notes: normalizeNotes(task?.notes),
  isPinned: Boolean(task?.isPinned),
  recurrence: normalizeRecurrence(task?.recurrence),
});

const addMonths = (epochMs: number, months: number) => {
  const date = new Date(epochMs);
  date.setMonth(date.getMonth() + months);
  return date.getTime();
};

const shiftEpochByRecurrence = (epochMs: number, recurrence: TaskRecurrence) => {
  if (recurrence === 'daily') return epochMs + 24 * 60 * 60 * 1000;
  if (recurrence === 'weekly') return epochMs + 7 * 24 * 60 * 60 * 1000;
  if (recurrence === 'monthly') return addMonths(epochMs, 1);
  return epochMs;
};

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [],
      archivedTasks: [],
      addTask: (title, category, priority, options) => {
        const newTask: ITask = {
          id: createId(),
          title,
          isCompleted: false,
          createdAt: Date.now(),
          completedAt: null,
          category,
          priority,
          estimatedMinutes: normalizeEstimatedMinutes(options?.estimatedMinutes),
          dueAt: typeof options?.dueAt === 'number' ? options.dueAt : null,
          reminderAt: typeof options?.reminderAt === 'number' ? options.reminderAt : null,
          source: options?.source === 'meeting' ? 'meeting' : 'manual',
          focusMinutes: 0,
          subtasks: [],
          reminderNotificationId: null,
          notes: normalizeNotes(options?.notes),
          isPinned: Boolean(options?.isPinned),
          recurrence: normalizeRecurrence(options?.recurrence),
        };
        trackEvent('task_created', {
          taskId: newTask.id,
          category: newTask.category,
          priority: newTask.priority,
          source: newTask.source,
          hasDueAt: Boolean(newTask.dueAt),
          hasReminderAt: Boolean(newTask.reminderAt),
        });
        set((state) => ({ tasks: [newTask, ...state.tasks] }));
      },
      insertTask: (task) =>
        set((state) => ({
          tasks: [normalizeTask(task), ...state.tasks.filter((existing) => existing.id !== task.id)],
        })),
      insertTasks: (tasks) =>
        set((state) => {
          const normalized = tasks.map(normalizeTask);
          const ids = new Set(normalized.map((task) => task.id));
          const rest = state.tasks.filter((task) => !ids.has(task.id));
          const pinned = [...normalized, ...rest].filter((task) => task.isPinned);
          const unpinned = [...normalized, ...rest].filter((task) => !task.isPinned);
          return { tasks: [...pinned, ...unpinned] };
        }),
      toggleTask: (id) =>
        set((state) => {
          let nextEvent: 'task_completed' | 'task_reopened' | null = null;
          const prevTask = state.tasks.find((task) => task.id === id) ?? null;
          const mapped = state.tasks.map((task) => {
            if (task.id !== id) return task;
            nextEvent = task.isCompleted ? 'task_reopened' : 'task_completed';
            const nextTask = {
              ...task,
              isCompleted: !task.isCompleted,
              completedAt: task.isCompleted ? null : Date.now(),
            };
            return nextTask;
          });
          if (nextEvent) {
            trackEvent(nextEvent, { taskId: id });
          }

          const nextTask = mapped.find((task) => task.id === id) ?? null;

          if (prevTask && nextTask && !prevTask.isCompleted && nextTask.isCompleted && nextTask.recurrence !== 'none') {
            const anchor = nextTask.dueAt ?? Date.now();
            const nextDueAt =
              nextTask.dueAt != null ? shiftEpochByRecurrence(nextTask.dueAt, nextTask.recurrence) : null;
            const nextReminderAt =
              nextTask.reminderAt != null
                ? shiftEpochByRecurrence(nextTask.reminderAt, nextTask.recurrence)
                : nextTask.dueAt != null
                  ? shiftEpochByRecurrence(nextTask.dueAt, nextTask.recurrence)
                  : null;

            const followUp: ITask = {
              ...nextTask,
              id: createId(),
              isCompleted: false,
              createdAt: Date.now(),
              completedAt: null,
              dueAt: nextDueAt,
              reminderAt: nextReminderAt,
              reminderNotificationId: null,
              focusMinutes: 0,
              subtasks: nextTask.subtasks.map((subtask) => ({
                ...subtask,
                id: createId(),
                isCompleted: false,
                createdAt: Date.now(),
              })),
            };

            trackEvent('task_created', {
              taskId: followUp.id,
              category: followUp.category,
              priority: followUp.priority,
              source: followUp.source,
              hasDueAt: Boolean(followUp.dueAt),
              hasReminderAt: Boolean(followUp.reminderAt),
              fromRecurrence: nextTask.recurrence,
              anchor,
            } as any);

            return { tasks: [followUp, ...mapped] };
          }

          return { tasks: mapped };
        }),
      deleteTask: (id) =>
        set((state) => {
          const exists = state.tasks.some((task) => task.id === id);
          if (exists) {
            trackEvent('task_deleted', { taskId: id });
          }
          return { tasks: state.tasks.filter((task) => task.id !== id) };
        }),
      archiveTask: (id) =>
        set((state) => {
          const task = state.tasks.find((currentTask) => currentTask.id === id);
          if (!task) return state;
          trackEvent('task_archived', { taskId: id });
          return {
            tasks: state.tasks.filter((currentTask) => currentTask.id !== id),
            archivedTasks: [{ ...task, archivedAt: Date.now() }, ...state.archivedTasks],
          };
        }),
      restoreArchivedTask: (id) =>
        set((state) => {
          const task = state.archivedTasks.find((currentTask) => currentTask.id === id);
          if (!task) return state;
          const { archivedAt: _archivedAt, ...restoredTask } = task;
          trackEvent('task_restored', { taskId: id });
          return {
            archivedTasks: state.archivedTasks.filter((currentTask) => currentTask.id !== id),
            tasks: [restoredTask, ...state.tasks],
          };
        }),
      deleteArchivedTask: (id) =>
        set((state) => {
          const exists = state.archivedTasks.some((task) => task.id === id);
          if (exists) {
            trackEvent('task_deleted', { taskId: id, source: 'archive' });
          }
          return {
            archivedTasks: state.archivedTasks.filter((task) => task.id !== id),
          };
        }),
      clearCompleted: () =>
        set((state) => {
          const removedCount = state.tasks.filter((task) => task.isCompleted).length;
          if (removedCount > 0) {
            trackEvent('task_cleared_completed', { removedCount });
          }
          return {
            tasks: state.tasks.filter((task) => !task.isCompleted),
          };
        }),
      togglePinTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((task) => (task.id === id ? { ...task, isPinned: !task.isPinned } : task)),
        })),
      updateTask: (id, updates) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  ...updates,
                  estimatedMinutes:
                    typeof updates.estimatedMinutes === 'number'
                      ? normalizeEstimatedMinutes(updates.estimatedMinutes)
                      : task.estimatedMinutes,
                  notes: updates.notes != null ? normalizeNotes(updates.notes) : task.notes,
                  recurrence: updates.recurrence != null ? normalizeRecurrence(updates.recurrence) : task.recurrence,
                }
              : task
          ),
        })),
      reorderTasks: (nextTasks) =>
        set(() => {
          const pinned = nextTasks.filter((task) => task.isPinned);
          const unpinned = nextTasks.filter((task) => !task.isPinned);
          return { tasks: [...pinned, ...unpinned] };
        }),
      addSubtask: (taskId, title) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: [
                    ...task.subtasks,
                    { id: createId(), title, isCompleted: false, createdAt: Date.now() },
                  ],
                }
              : task
          ),
        })),
      toggleSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: task.subtasks.map((subtask) =>
                    subtask.id === subtaskId
                      ? { ...subtask, isCompleted: !subtask.isCompleted }
                      : subtask
                  ),
                }
              : task
          ),
        })),
      removeSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, subtasks: task.subtasks.filter((subtask) => subtask.id !== subtaskId) }
              : task
          ),
        })),
      addFocusMinutes: (taskId, minutes) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== taskId) return task;
            const safeMinutes = Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0;
            return { ...task, focusMinutes: task.focusMinutes + safeMinutes };
          }),
        })),
    }),
    {
      name: 'tasks-storage',
      version: 4,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState) => {
        const state = persistedState as Partial<{ tasks: any[]; archivedTasks: any[] }> | null;
        return {
          tasks: Array.isArray(state?.tasks) ? state.tasks.map(normalizeTask) : [],
          archivedTasks: Array.isArray(state?.archivedTasks)
            ? state.archivedTasks.map((task) => ({
                ...normalizeTask(task),
                archivedAt: typeof task?.archivedAt === 'number' ? task.archivedAt : Date.now(),
              }))
            : [],
        };
      },
    }
  )
);
