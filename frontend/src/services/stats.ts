import { api } from './api';

export interface Stats {
  xp: number;
  level: number;
  current_streak: number;
  best_streak: number;
  total_completed: number;
  completion_rate: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  icon: string;
}

export interface Gamification {
  xp: number;
  level: number;
  xp_to_next_level: number;
  progress_percent: number;
  current_streak: number;
  best_streak: number;
  achievements: Achievement[];
}

export const statsApi = {
  getStats: async (): Promise<Stats> => {
    const { data } = await api.get('/stats');
    return data;
  },

  getGamification: async (): Promise<Gamification> => {
    const { data } = await api.get('/stats/gamification');
    return data;
  },
};
