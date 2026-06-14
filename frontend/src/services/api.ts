import axios from 'axios';
import type {
  SimulationTask,
  SimulationTaskSummary,
  StellarStructureData,
  PulsationMode,
  Warning,
  Statistics,
  TrendDataPoint,
  DailyStatsData,
  Recommendation,
  ApprovalRecord,
  TaskCreateRequest,
  ApprovalSubmitRequest,
  TaskRestartRequest,
  PowerSpectrumData,
  EchelleData,
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const tasksAPI = {
  getTasks: (params?: { status?: string; star_type?: string; evolution_stage?: string; skip?: number; limit?: number }) =>
    api.get<SimulationTaskSummary[]>('/tasks', { params }).then(res => res.data),

  getTask: (id: string) =>
    api.get<SimulationTask>(`/tasks/${id}`).then(res => res.data),

  createTask: (data: TaskCreateRequest) =>
    api.post<SimulationTask>('/tasks', data).then(res => res.data),

  deleteTask: (id: string) =>
    api.delete(`/tasks/${id}`).then(res => res.data),

  restartTask: (id: string, data: TaskRestartRequest) =>
    api.post<SimulationTask>(`/tasks/${id}/restart`, data).then(res => res.data),

  getModes: (taskId: string) =>
    api.get<PulsationMode[]>(`/tasks/${taskId}/modes`).then(res => res.data),

  getStructure: (taskId: string) =>
    api.get<StellarStructureData>(`/tasks/${taskId}/structure`).then(res => res.data),

  getPowerSpectrum: (taskId: string) =>
    api.get<PowerSpectrumData>(`/tasks/${taskId}/power-spectrum`).then(res => res.data),

  getEchelleData: (taskId: string) =>
    api.get<EchelleData>(`/tasks/${taskId}/echelle`).then(res => res.data),

  getWarnings: (taskId: string) =>
    api.get<Warning[]>(`/tasks/${taskId}/warnings`).then(res => res.data),

  acknowledgeWarning: (taskId: string, warningId: string) =>
    api.post<Warning>(`/tasks/${taskId}/warnings/${warningId}/acknowledge`).then(res => res.data),
};

export const approvalAPI = {
  getPendingApprovals: (level?: number) =>
    api.get<SimulationTaskSummary[]>('/approval/pending', { params: { level } }).then(res => res.data),

  submitApproval: (data: ApprovalSubmitRequest) =>
    api.post<ApprovalRecord>('/approval', data).then(res => res.data),

  getApprovalHistory: (taskId: string) =>
    api.get<ApprovalRecord[]>(`/approval/${taskId}/history`).then(res => res.data),
};

export const archiveAPI = {
  getArchivedTasks: (params?: { skip?: number; limit?: number }) =>
    api.get<SimulationTaskSummary[]>('/archive', { params }).then(res => res.data),
};

export const recommendationsAPI = {
  getRecommendations: (params?: { star_type?: string; evolution_stage?: string; mass?: number }) =>
    api.get<Recommendation[]>('/recommendations', { params }).then(res => res.data),
};

export const statisticsAPI = {
  getStatistics: () =>
    api.get<Statistics>('/statistics').then(res => res.data),

  getTrendData: (days?: number) =>
    api.get<TrendDataPoint[]>('/statistics/trend', { params: { days } }).then(res => res.data),

  getDailyStats: (date?: string) =>
    api.get<DailyStatsData>('/statistics/daily', { params: { date } }).then(res => res.data),
};

export default api;
