export type CategoryType = 'work' | 'personal' | 'shopping' | 'other';
export type PriorityType = 'low' | 'medium' | 'high';
export type TaskSourceType = 'manual' | 'meeting';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface ISubTask {
  id: string;
  title: string;
  isCompleted: boolean;
  createdAt: number;
}

export interface ITask {
  id: string;
  title: string;
  isCompleted: boolean;
  createdAt: number;
  completedAt: number | null;
  category: CategoryType;
  priority: PriorityType;
  estimatedMinutes: number;
  dueAt: number | null;
  source: TaskSourceType;
  focusMinutes: number;
  subtasks: ISubTask[];
  reminderAt: number | null;
  reminderNotificationId: string | null;
  notes: string;
  isPinned: boolean;
  recurrence: TaskRecurrence;
}

export interface IArchivedTask extends ITask {
  archivedAt: number;
}
