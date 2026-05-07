import { ITask } from '../types/task';

export type FilterType = 'all' | 'active' | 'completed';
export type SortType = 'manual' | 'newest' | 'oldest' | 'az' | 'priority';

export const applyTaskFilters = (
  tasks: ITask[],
  filter: FilterType,
  searchQuery: string,
  categoryFilter: string
) => {
  const filteredByStatus = tasks.filter((task) => {
    if (filter === 'active') return !task.isCompleted;
    if (filter === 'completed') return task.isCompleted;
    return true;
  });

  const filteredByCategory =
    categoryFilter === 'all'
      ? filteredByStatus
      : filteredByStatus.filter((task) => task.category === categoryFilter);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  if (!normalizedSearch) return filteredByCategory;

  return filteredByCategory.filter((task) => applyTaskSearch(task, normalizedSearch));
};

export const applyTaskSorting = (tasks: ITask[], sort: SortType) => {
  const pinned = tasks.filter((task) => task.isPinned);
  const unpinned = tasks.filter((task) => !task.isPinned);
  if (sort === 'manual') return [...pinned, ...unpinned];

  const next = [...unpinned];
  if (sort === 'newest') return next.sort((a, b) => b.createdAt - a.createdAt);
  if (sort === 'oldest') return next.sort((a, b) => a.createdAt - b.createdAt);
  if (sort === 'priority') {
    const rank = { high: 0, medium: 1, low: 2 } as const;
    return next.sort((a, b) => rank[a.priority] - rank[b.priority]);
  }
  return next.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
};

export const applyTaskSearch = (task: ITask, normalizedQuery: string) => {
  if (task.title.toLowerCase().includes(normalizedQuery)) return true;
  if (task.notes?.toLowerCase().includes(normalizedQuery)) return true;
  return task.subtasks.some((subtask) => subtask.title.toLowerCase().includes(normalizedQuery));
};
