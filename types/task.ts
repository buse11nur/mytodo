export type CategoryType = 'İş' | 'Kişisel' | 'Alışveriş' | 'Diğer';

export interface ITask {
  id: string;
  title: string;
  isCompleted: boolean;
  createdAt: number;
  category: CategoryType;
  focusMinutes: number;
}