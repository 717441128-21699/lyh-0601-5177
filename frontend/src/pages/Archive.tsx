import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, Download, Search, FileText, Calendar } from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import { archiveAPI } from '@/services/api';
import type { SimulationTaskSummary } from '@/types';

export default function Archive() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<SimulationTaskSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await archiveAPI.getArchivedTasks();
      setTasks(data);
    } catch (err) {
      console.error('Failed to load archive:', err);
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
          <h2 className="text-2xl font-bold text-white font-mono">数据归档</h2>
          <p className="text-gray-500 mt-1">已通过两级审批的模拟结果</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-stellar-cyan/20 flex items-center justify-center">
              <Database className="w-5 h-5 text-stellar-cyan" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">{filteredTasks.length}</p>
              <p className="text-xs text-gray-500">总归档数</p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-stellar-green/20 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-stellar-green" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">3</p>
              <p className="text-xs text-gray-500">本月新增</p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-stellar-purple/20 flex items-center justify-center">
              <FileText className="w-5 h-5 text-stellar-purple" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">G型</p>
              <p className="text-xs text-gray-500">最多类型</p>
            </div>
          </div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-stellar-orange/20 flex items-center justify-center">
              <Download className="w-5 h-5 text-stellar-orange" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">128</p>
              <p className="text-xs text-gray-500">总下载次数</p>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="搜索归档任务..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            批量导出
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>任务名称</th>
              <th>恒星类型</th>
              <th>演化阶段</th>
              <th>归档时间</th>
              <th>审批状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-500">
                  加载中...
                </td>
              </tr>
            ) : filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-500">
                  暂无归档数据
                </td>
              </tr>
            ) : (
              filteredTasks.map((task) => (
                <tr key={task.id} className="cursor-pointer"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  <td>
                    <div className="font-medium text-white">{task.name}</div>
                    <div className="text-xs text-gray-500">ID: {task.id.slice(0, 8)}...</div>
                  </td>
                  <td className="text-gray-300">{task.star_type || '-'}</td>
                  <td className="text-gray-300">{task.evolution_stage || '-'}</td>
                  <td className="text-gray-400 text-sm">
                    {new Date(task.updated_at).toLocaleDateString('zh-CN')}
                  </td>
                  <td>
                    <StatusBadge status={task.status} size="sm" />
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                        title="下载数据"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/tasks/${task.id}/report`);
                        }}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                        title="查看报告"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
