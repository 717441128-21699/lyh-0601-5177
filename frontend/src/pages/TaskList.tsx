import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Filter, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import ProgressBar from '@/components/ui/ProgressBar';
import { tasksAPI } from '@/services/api';
import type { SimulationTaskSummary, TaskStatus } from '@/types';

const statusFilters = [
  { value: '', label: '全部' },
  { value: 'model_building', label: '模型构建' },
  { value: 'frequency_calculation', label: '频率计算' },
  { value: 'pattern_recognition', label: '模式识别' },
  { value: 'structure_inversion', label: '结构反演' },
  { value: 'completed', label: '已完成' },
  { value: 'fallback', label: '异常回退' },
  { value: 'approval_level1', label: '审批中' },
];

export default function TaskList() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<SimulationTaskSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadTasks();
  }, [statusFilter]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      
      const data = await tasksAPI.getTasks(params);
      setTasks(data);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredTasks = tasks.filter(task =>
    task.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono">任务管理</h2>
          <p className="text-gray-400 mt-1">共 {filteredTasks.length} 个模拟任务</p>
        </div>
        <button
          onClick={() => navigate('/tasks/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          新建模拟
        </button>
      </div>

      <div className="glass-card p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="搜索任务名称..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-400">状态：</span>
            <div className="flex gap-1 flex-wrap">
              {statusFilters.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setStatusFilter(filter.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    statusFilter === filter.value
                      ? 'bg-stellar-cyan/20 text-stellar-cyan'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>任务名称</th>
              <th>状态</th>
              <th>进度</th>
              <th>恒星类型</th>
              <th>演化阶段</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">
                  加载中...
                </td>
              </tr>
            ) : filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">
                  暂无任务
                </td>
              </tr>
            ) : (
              filteredTasks.map((task) => (
                <tr
                  key={task.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  <td>
                    <div className="font-medium text-white">{task.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {task.current_step}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={task.status} size="sm" showPulse />
                  </td>
                  <td>
                    <div className="w-32">
                      <ProgressBar value={task.progress} size="sm" />
                      <div className="text-xs text-gray-500 mt-1">
                        {task.progress.toFixed(1)}%
                      </div>
                    </div>
                  </td>
                  <td className="text-gray-300">{task.star_type || '-'}</td>
                  <td className="text-gray-300">{task.evolution_stage || '-'}</td>
                  <td className="text-gray-400 text-sm">
                    {new Date(task.created_at).toLocaleString('zh-CN')}
                  </td>
                  <td>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/tasks/${task.id}`);
                      }}
                      className="text-stellar-cyan hover:text-stellar-cyan/80 text-sm"
                    >
                      查看详情
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
          <span className="text-sm text-gray-500">
            显示 1-{filteredTasks.length} 条，共 {filteredTasks.length} 条
          </span>
          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors">
              <ChevronLeft className="w-4 h-4 text-gray-400" />
            </button>
            <button className="w-8 h-8 rounded-lg bg-stellar-cyan/20 text-stellar-cyan flex items-center justify-center text-sm font-medium">
              1
            </button>
            <button className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-sm text-gray-400">
              2
            </button>
            <button className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors">
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
