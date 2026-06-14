export enum TaskStatus {
  PENDING_VALIDATION = 'pending_validation',
  MODEL_BUILDING = 'model_building',
  FREQUENCY_CALCULATION = 'frequency_calculation',
  PATTERN_RECOGNITION = 'pattern_recognition',
  STRUCTURE_INVERSION = 'structure_inversion',
  COMPLETED = 'completed',
  FALLBACK = 'fallback',
  APPROVAL_LEVEL1 = 'approval_level1',
  APPROVAL_LEVEL2 = 'approval_level2',
  ARCHIVED = 'archived',
  PAUSED = 'paused',
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.PENDING_VALIDATION]: '待校验',
  [TaskStatus.MODEL_BUILDING]: '模型构建',
  [TaskStatus.FREQUENCY_CALCULATION]: '频率计算',
  [TaskStatus.PATTERN_RECOGNITION]: '模式识别',
  [TaskStatus.STRUCTURE_INVERSION]: '结构反演',
  [TaskStatus.COMPLETED]: '已完成',
  [TaskStatus.FALLBACK]: '异常回退',
  [TaskStatus.APPROVAL_LEVEL1]: '博士后审批',
  [TaskStatus.APPROVAL_LEVEL2]: '教授审批',
  [TaskStatus.ARCHIVED]: '已归档',
  [TaskStatus.PAUSED]: '已暂停',
};

export const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  [TaskStatus.PENDING_VALIDATION]: 'bg-yellow-500/20 text-yellow-400',
  [TaskStatus.MODEL_BUILDING]: 'bg-blue-500/20 text-blue-400',
  [TaskStatus.FREQUENCY_CALCULATION]: 'bg-purple-500/20 text-purple-400',
  [TaskStatus.PATTERN_RECOGNITION]: 'bg-pink-500/20 text-pink-400',
  [TaskStatus.STRUCTURE_INVERSION]: 'bg-cyan-500/20 text-cyan-400',
  [TaskStatus.COMPLETED]: 'bg-green-500/20 text-green-400',
  [TaskStatus.FALLBACK]: 'bg-red-500/20 text-red-400',
  [TaskStatus.APPROVAL_LEVEL1]: 'bg-orange-500/20 text-orange-400',
  [TaskStatus.APPROVAL_LEVEL2]: 'bg-amber-500/20 text-amber-400',
  [TaskStatus.ARCHIVED]: 'bg-gray-500/20 text-gray-400',
  [TaskStatus.PAUSED]: 'bg-gray-500/20 text-gray-400',
};

export interface StellarParams {
  id?: string;
  luminosity: number;
  effective_temp: number;
  metallicity: number;
  rotation_rate: number;
  mass?: number;
  radius?: number;
  star_type?: string;
  evolution_stage?: string;
}

export interface AdvancedParams {
  id?: string;
  mixing_length: number;
  convective_overshoot: number;
  diffusion_coefficient: number;
  initial_helium: number;
}

export interface Warning {
  id: string;
  level: 'info' | 'warning' | 'critical';
  type: string;
  message: string;
  frequency_deviation?: number;
  acknowledged: boolean;
  timestamp: string;
}

export interface PulsationMode {
  id?: string;
  frequency: number;
  l_value: number;
  n_value: number;
  amplitude?: number;
  lifetime?: number;
  mode_type?: 'p' | 'g' | 'f';
  inertia?: number;
}

export interface ApprovalRecord {
  id: string;
  task_id: string;
  level: number;
  approver: string;
  status: string;
  comments?: string;
  frequency_residual?: number;
  structure_valid?: boolean;
  created_at: string;
}

export interface AdjustmentLog {
  id: string;
  task_id: string;
  parameter_name: string;
  old_value: number;
  new_value: number;
  reason?: string;
  timestamp: string;
}

export interface SimulationTask {
  id: string;
  name: string;
  status: TaskStatus;
  progress: number;
  current_step?: string;
  restart_count: number;
  base_frequency?: number;
  frequency_deviation?: number;
  convergence_iterations: number;
  created_at: string;
  updated_at: string;
  stellar_params: StellarParams;
  advanced_params: AdvancedParams;
  warnings: Warning[];
  pulsation_modes: PulsationMode[];
  approval_records: ApprovalRecord[];
  adjustment_logs: AdjustmentLog[];
}

export interface SimulationTaskSummary {
  id: string;
  name: string;
  status: TaskStatus;
  progress: number;
  current_step?: string;
  star_type?: string;
  evolution_stage?: string;
  created_at: string;
  updated_at: string;
}

export interface StellarStructureData {
  radius: number[];
  mass: number[];
  temperature: number[];
  density: number[];
  pressure: number[];
  brunt_vaisala: number[];
  rotation_rate: number[];
  convective_zone: boolean[];
}

export interface Statistics {
  total_tasks: number;
  completion_rate: number;
  avg_frequency_residual: number;
  avg_convergence_iterations: number;
  today_tasks: number;
  tasks_by_status: Record<string, number>;
}

export interface TrendDataPoint {
  date: string;
  completion_rate: number;
  avg_frequency_residual: number;
  total_tasks: number;
}

export interface DailyStatsData {
  date: string;
  total_tasks: number;
  completed_tasks: number;
  completion_rate: number;
  avg_frequency_residual: number;
  avg_convergence_iterations: number;
}

export interface Recommendation {
  star_type: string;
  evolution_stage: string;
  recommended_mixing_length: number;
  recommended_overshoot: number;
  success_rate: number;
  sample_count: number;
  confidence?: string;
  method?: string;
}

export interface TaskCreateRequest {
  name: string;
  stellar_params: StellarParams;
  advanced_params?: AdvancedParams;
}

export interface ApprovalSubmitRequest {
  task_id: string;
  level: number;
  approver: string;
  status: string;
  comments?: string;
  frequency_residual?: number;
  structure_valid?: boolean;
}

export interface TaskRestartRequest {
  adjust_params?: Record<string, number>;
  reason?: string;
}

export interface PowerSpectrumData {
  frequencies: number[];
  power: number[];
}

export interface EchelleData {
  frequencies: number[];
  l_values: number[];
  n_values: number[];
  delta_nu: number;
  echelle_freq: number[];
  echelle_phase: number[];
}

export const SIMULATION_STEPS_ORDER = [
  TaskStatus.PENDING_VALIDATION,
  TaskStatus.MODEL_BUILDING,
  TaskStatus.FREQUENCY_CALCULATION,
  TaskStatus.PATTERN_RECOGNITION,
  TaskStatus.STRUCTURE_INVERSION,
  TaskStatus.COMPLETED,
];
