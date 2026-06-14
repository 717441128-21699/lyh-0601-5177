import { create } from 'zustand';
import type { Statistics, SimulationTaskSummary, TrendDataPoint } from '@/types';
import { statisticsAPI, tasksAPI } from '@/services/api';

interface AppState {
  statistics: Statistics | null;
  trendData: TrendDataPoint[];
  recentTasks: SimulationTaskSummary[];
  loading: boolean;
  error: string | null;
  
  fetchStatistics: () => Promise<void>;
  fetchTrendData: (days?: number) => Promise<void>;
  fetchRecentTasks: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  statistics: null,
  trendData: [],
  recentTasks: [],
  loading: false,
  error: null,

  fetchStatistics: async () => {
    set({ loading: true });
    try {
      const data = await statisticsAPI.getStatistics();
      set({ statistics: data, error: null });
    } catch (err: any) {
      set({ error: err.message });
    } finally {
      set({ loading: false });
    }
  },

  fetchTrendData: async (days = 30) => {
    try {
      const data = await statisticsAPI.getTrendData(days);
      set({ trendData: data });
    } catch (err: any) {
      console.error('Failed to fetch trend data:', err);
    }
  },

  fetchRecentTasks: async () => {
    try {
      const data = await tasksAPI.getTasks({ limit: 10 });
      set({ recentTasks: data });
    } catch (err: any) {
      console.error('Failed to fetch recent tasks:', err);
    }
  },

  refreshAll: async () => {
    await Promise.all([
      get().fetchStatistics(),
      get().fetchTrendData(),
      get().fetchRecentTasks(),
    ]);
  },
}));
