import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  RotateCcw,
  AlertTriangle,
  Info,
  ChevronRight,
  Activity,
  Eye,
  FileText,
} from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import ProgressBar from '@/components/ui/ProgressBar';
import { tasksAPI } from '@/services/api';
import type { SimulationTask, TaskStatus } from '@/types';
import { SIMULATION_STEPS_ORDER, TASK_STATUS_LABELS } from '@/types';

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<SimulationTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (id) {
      loadTask();
    }
  }, [id]);

  const loadTask = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await tasksAPI.getTask(id);
      setTask(data);
    } catch (err) {
      console.error('Failed to load task:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestart = async () => {
    if (!id) return;
    try {
      await tasksAPI.restartTask(id, { reason: '手动重启' });
      loadTask();
    } catch (err) {
      console.error('Failed to restart task:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-gray-500 mb-4">任务不存在</p>
        <button onClick={() => navigate('/tasks')} className="btn-secondary">
          返回任务列表
        </button>
      </div>
    );
  }

  const currentStepIndex = SIMULATION_STEPS_ORDER.indexOf(task.status as TaskStatus);

  const tabs = [
    { id: 'overview', label: '总览', icon: Activity },
    { id: 'frequencies', label: '频率分析', icon: Eye },
    { id: 'structure', label: '结构剖面', icon: FileText },
    { id: 'warnings', label: `预警 (${task.warnings.length})`, icon: AlertTriangle },
    { id: 'history', label: '历史记录', icon: RotateCcw },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/tasks')}
          className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-400" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-white font-mono">{task.name}</h2>
            <StatusBadge status={task.status} showPulse />
          </div>
          <p className="text-gray-500 text-sm mt-1">
            任务ID: {task.id}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/tasks/${id}/report`)}
            className="btn-secondary flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            查看报告
          </button>
          <button
            onClick={handleRestart}
            className="btn-primary flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            重新计算
          </button>
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-6">模拟进度</h3>
        
        <div className="relative">
          <div className="flex justify-between items-start">
            {SIMULATION_STEPS_ORDER.map((step, index) => {
              const isActive = index <= currentStepIndex;
              const isCurrent = index === currentStepIndex;
              
              return (
                <div key={step} className="flex flex-col items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    isCurrent
                      ? 'bg-gradient-to-br from-stellar-cyan to-stellar-blue text-white animate-glow'
                      : isActive
                        ? 'bg-stellar-green/20 text-stellar-green border-2 border-stellar-green/50'
                        : 'bg-white/5 text-gray-500 border-2 border-white/10'
                  }`}>
                    {index + 1}
                  </div>
                  <span className={`mt-2 text-xs text-center font-medium ${
                    isCurrent ? 'text-stellar-cyan' : isActive ? 'text-white' : 'text-gray-500'
                  }`}>
                    {TASK_STATUS_LABELS[step]}
                  </span>
                  {isCurrent && (
                    <span className="text-xs text-gray-500 mt-1">
                      {task.current_step}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          
          <div className="absolute top-5 left-0 right-0 h-0.5 -z-10">
            <div className="h-full bg-white/10 mx-8" />
            <div 
              className="h-full bg-gradient-to-r from-stellar-cyan to-stellar-blue transition-all duration-500"
              style={{ 
                width: `calc(${(currentStepIndex / (SIMULATION_STEPS_ORDER.length - 1)) * 100}% + 2rem)`,
                marginLeft: '2rem'
              }}
            />
          </div>
        </div>

        <div className="mt-8">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">总体进度</span>
            <span className="text-white font-mono">{task.progress.toFixed(1)}%</span>
          </div>
          <ProgressBar value={task.progress} size="lg" />
        </div>
      </div>

      <div className="flex gap-1 border-b border-white/5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'text-stellar-cyan border-stellar-cyan'
                  : 'text-gray-400 border-transparent hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">恒星参数</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <ParamItem label="光度" value={`${task.stellar_params.luminosity.toFixed(3)} L☉`} />
                <ParamItem label="有效温度" value={`${task.stellar_params.effective_temp.toFixed(0)} K`} />
                <ParamItem label="金属丰度" value={`${task.stellar_params.metallicity.toFixed(2)} [Fe/H]`} />
                <ParamItem label="自转速率" value={`${task.stellar_params.rotation_rate.toFixed(2)} km/s`} />
                <ParamItem label="质量" value={`${task.stellar_params.mass?.toFixed(3) || '-'} M☉`} />
                <ParamItem label="半径" value={`${task.stellar_params.radius?.toFixed(3) || '-'} R☉`} />
                <ParamItem label="恒星类型" value={task.stellar_params.star_type || '-'} />
                <ParamItem label="演化阶段" value={task.stellar_params.evolution_stage || '-'} />
              </div>
            </div>

            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">高级参数</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <ParamItem label="混合长度 α" value={task.advanced_params.mixing_length.toFixed(2)} />
                <ParamItem label="对流超射" value={task.advanced_params.convective_overshoot.toFixed(4)} />
                <ParamItem label="扩散系数" value={task.advanced_params.diffusion_coefficient.toFixed(6)} />
                <ParamItem label="初始氦丰度" value={task.advanced_params.initial_helium.toFixed(3)} />
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">模拟结果摘要</h3>
              <div className="space-y-4">
                <ResultItem label="基频" value={task.base_frequency ? `${task.base_frequency.toFixed(2)} μHz` : '-'} />
                <ResultItem 
                  label="频率偏差" 
                  value={task.frequency_deviation ? `${(task.frequency_deviation * 100).toFixed(4)}%` : '-'}
                  status={task.frequency_deviation && task.frequency_deviation > 0.001 ? 'warning' : 'normal'}
                />
                <ResultItem label="收敛迭代次数" value={task.convergence_iterations.toString()} />
                <ResultItem label="模式数量" value={task.pulsation_modes.length.toString()} />
                <ResultItem label="重启次数" value={task.restart_count.toString()} />
                <ResultItem 
                  label="创建时间" 
                  value={new Date(task.created_at).toLocaleString('zh-CN')}
                />
              </div>
            </div>

            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">最新预警</h3>
                {task.warnings.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-stellar-orange/20 text-stellar-orange text-xs">
                    {task.warnings.length}
                  </span>
                )}
              </div>
              
              {task.warnings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>暂无预警信息</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {task.warnings.slice(0, 3).map((warning) => (
                    <div
                      key={warning.id}
                      className="p-3 rounded-lg bg-white/5 border-l-2"
                      style={{
                        borderLeftColor: 
                          warning.level === 'critical' ? '#ef4444' :
                          warning.level === 'warning' ? '#ff9500' : '#3b82f6',
                      }}
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className={`w-4 h-4 mt-0.5 ${
                          warning.level === 'critical' ? 'text-stellar-red' :
                          warning.level === 'warning' ? 'text-stellar-orange' : 'text-stellar-blue'
                        }`} />
                        <div>
                          <p className="text-sm text-white">{warning.message}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(warning.timestamp).toLocaleString('zh-CN')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'frequencies' && (
        <div className="glass-card p-6">
          <FrequencyPanel taskId={task.id} modes={task.pulsation_modes} />
        </div>
      )}

      {activeTab === 'structure' && (
        <div className="glass-card p-6">
          <StructurePanel taskId={task.id} />
        </div>
      )}

      {activeTab === 'warnings' && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">预警记录</h3>
          {task.warnings.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Info className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无预警信息</p>
            </div>
          ) : (
            <div className="space-y-3">
              {task.warnings.map((warning) => (
                <div
                  key={warning.id}
                  className="p-4 rounded-xl bg-white/5 border-l-4"
                  style={{
                    borderLeftColor:
                      warning.level === 'critical' ? '#ef4444' :
                      warning.level === 'warning' ? '#ff9500' : '#3b82f6',
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className={`w-5 h-5 mt-0.5 ${
                        warning.level === 'critical' ? 'text-stellar-red' :
                        warning.level === 'warning' ? 'text-stellar-orange' : 'text-stellar-blue'
                      }`} />
                      <div>
                        <p className="font-medium text-white">{warning.message}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span>类型: {warning.type}</span>
                          {warning.frequency_deviation !== undefined && (
                            <span>偏差: {(warning.frequency_deviation * 100).toFixed(4)}%</span>
                          )}
                          <span>{new Date(warning.timestamp).toLocaleString('zh-CN')}</span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      warning.level === 'critical' ? 'bg-red-500/20 text-red-400' :
                      warning.level === 'warning' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {warning.level === 'critical' ? '严重' :
                       warning.level === 'warning' ? '警告' : '信息'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">调整历史</h3>
          {task.adjustment_logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <RotateCcw className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无调整记录</p>
            </div>
          ) : (
            <div className="space-y-4">
              {task.adjustment_logs.map((log) => (
                <div key={log.id} className="p-4 rounded-xl bg-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-white">
                      参数调整: {log.parameter_name}
                    </span>
                    <span className="text-sm text-gray-500">
                      {new Date(log.timestamp).toLocaleString('zh-CN')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-gray-400">{log.old_value}</span>
                    <ChevronRight className="w-4 h-4 text-stellar-cyan" />
                    <span className="text-stellar-cyan font-medium">{log.new_value}</span>
                  </div>
                  {log.reason && (
                    <p className="text-sm text-gray-500 mt-2">原因: {log.reason}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ParamItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg bg-white/5">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-white font-mono font-medium">{value}</p>
    </div>
  );
}

function ResultItem({ label, value, status = 'normal' }: { 
  label: string; 
  value: string; 
  status?: 'normal' | 'warning' | 'success';
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <span className="text-gray-400 text-sm">{label}</span>
      <span className={`font-mono font-medium ${
        status === 'warning' ? 'text-stellar-orange' :
        status === 'success' ? 'text-stellar-green' : 'text-white'
      }`}>
        {value}
      </span>
    </div>
  );
}

function FrequencyPanel({ taskId, modes }: { taskId: string; modes: any[] }) {
  const [spectrumData, setSpectrumData] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await tasksAPI.getPowerSpectrum(taskId);
        setSpectrumData(data);
      } catch (err) {
        console.error('Failed to load spectrum:', err);
      }
    };
    loadData();
  }, [taskId]);

  return (
    <div>
      <h4 className="text-md font-medium text-white mb-4">脉动模式列表</h4>
      <div className="max-h-96 overflow-auto scrollbar-thin">
        <table className="data-table">
          <thead>
            <tr>
              <th>频率 (μHz)</th>
              <th>l</th>
              <th>n</th>
              <th>类型</th>
              <th>振幅</th>
              <th>寿命 (天)</th>
            </tr>
          </thead>
          <tbody>
            {modes.map((mode, index) => (
              <tr key={index}>
                <td className="font-mono text-stellar-cyan">{mode.frequency.toFixed(3)}</td>
                <td>{mode.l_value}</td>
                <td>{mode.n_value}</td>
                <td>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    mode.mode_type === 'p' ? 'bg-blue-500/20 text-blue-400' :
                    mode.mode_type === 'g' ? 'bg-purple-500/20 text-purple-400' :
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {mode.mode_type}
                  </span>
                </td>
                <td>{mode.amplitude?.toFixed(2) || '-'}</td>
                <td>{mode.lifetime?.toFixed(1) || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StructurePanel({ taskId }: { taskId: string }) {
  const [structure, setStructure] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStructure = async () => {
      try {
        const data = await tasksAPI.getStructure(taskId);
        setStructure(data);
      } catch (err) {
        console.error('Failed to load structure:', err);
      } finally {
        setLoading(false);
      }
    };
    loadStructure();
  }, [taskId]);

  if (loading) {
    return <div className="text-gray-500 text-center py-12">加载中...</div>;
  }

  if (!structure) {
    return <div className="text-gray-500 text-center py-12">暂无结构数据</div>;
  }

  return (
    <div className="grid grid-cols-2 gap-6">
      <div>
        <h4 className="text-md font-medium text-white mb-3">温度剖面</h4>
        <div className="h-48 bg-white/5 rounded-lg p-4">
          <div className="text-sm text-gray-500 text-center">
            温度随半径变化曲线 (可视化图表)
          </div>
        </div>
      </div>
      <div>
        <h4 className="text-md font-medium text-white mb-3">密度剖面</h4>
        <div className="h-48 bg-white/5 rounded-lg p-4">
          <div className="text-sm text-gray-500 text-center">
            密度随半径变化曲线 (可视化图表)
          </div>
        </div>
      </div>
      <div>
        <h4 className="text-md font-medium text-white mb-3">Brunt-Väisälä 频率</h4>
        <div className="h-48 bg-white/5 rounded-lg p-4">
          <div className="text-sm text-gray-500 text-center">
            浮力频率剖面 (可视化图表)
          </div>
        </div>
      </div>
      <div>
        <h4 className="text-md font-medium text-white mb-3">自转速率剖面</h4>
        <div className="h-48 bg-white/5 rounded-lg p-4">
          <div className="text-sm text-gray-500 text-center">
            内核旋转剪切断面 (可视化图表)
          </div>
        </div>
      </div>
    </div>
  );
}
