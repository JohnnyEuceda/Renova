import { api } from './api';

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  is_active: boolean;
  created_at: string | null;
}

export interface HabitCreate {
  title: string;
  description?: string;
}

export interface HabitUpdate {
  title?: string;
  description?: string;
  is_active?: boolean;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  completed: boolean;
  comment: string | null;
  created_at: string | null;
}

export interface HabitLogCreate {
  date: string;
  completed: boolean;
  comment?: string;
}

export interface HabitLogUpdate {
  completed?: boolean;
  comment?: string;
}

export const habitsApi = {
  getAll: async (activeOnly = false): Promise<Habit[]> => {
    const { data } = await api.get(`/habits?active_only=${activeOnly}`);
    return data;
  },

  getById: async (habitId: string): Promise<Habit> => {
    const { data } = await api.get(`/habits/${habitId}`);
    return data;
  },

  create: async (habitData: HabitCreate): Promise<Habit> => {
    const { data } = await api.post('/habits', habitData);
    return data;
  },

  update: async (habitId: string, habitData: HabitUpdate): Promise<Habit> => {
    const { data } = await api.patch(`/habits/${habitId}`, habitData);
    return data;
  },

  delete: async (habitId: string): Promise<void> => {
    await api.delete(`/habits/${habitId}`);
  },

  toggle: async (habitId: string): Promise<Habit> => {
    const { data } = await api.post(`/habits/${habitId}/toggle`);
    return data;
  },

  getLogs: async (habitId: string, startDate?: string, endDate?: string): Promise<HabitLog[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    const { data } = await api.get(`/habits/${habitId}/logs?${params}`);
    return data;
  },

  createLog: async (habitId: string, logData: HabitLogCreate): Promise<HabitLog> => {
    const { data } = await api.post(`/habits/${habitId}/logs`, logData);
    return data;
  },

  updateLog: async (habitId: string, logId: string, logData: HabitLogUpdate): Promise<HabitLog> => {
    const { data } = await api.patch(`/habits/${habitId}/logs/${logId}`, logData);
    return data;
  },

  deleteLog: async (habitId: string, logId: string): Promise<void> => {
    await api.delete(`/habits/${habitId}/logs/${logId}`);
  },
};
