import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CategoryType, ITask } from '../types/task';

interface TaskState {
  tasks: ITask[];
  addTask: (title: string, category: CategoryType) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (title, category) => {
        const newTask: ITask = { 
          id: Math.random().toString(36).substring(7), 
          title, 
          isCompleted: false, 
          createdAt: Date.now(),
          category,
          focusMinutes: 0
        };
        set((state) => ({ tasks: [newTask, ...state.tasks] }));
      },
      toggleTask: (id) => set((state) => ({
        tasks: state.tasks.map(t => t.id === id ? { ...t, isCompleted: !t.isCompleted } : t)
      })),
      deleteTask: (id) => set((state) => ({
        tasks: state.tasks.filter(t => t.id !== id)
      })),
    }),
    {
      name: 'tasks-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);