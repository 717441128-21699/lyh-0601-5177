import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  Eye,
  Clock,
  User,
  Award,
} from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import { approvalAPI, tasksAPI } from '@/services/api';
import type { SimulationTaskSummary } from '@/types';

export default function ApprovalCenter() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<number | 'all'>('all');
  const [tasks, setTasks] = useState<SimulationTaskSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [approvalForm, setApprovalForm] = useState({
    status: 'approved',
    comments: '',
    frequency_residual: 0.0003,
    structure_valid: true,
  });

  useEffect(() => {
    loadTasks();
  }, [activeTab]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const level = activeTab === 'all' ? undefined : activeTab;
      const data = await approvalAPI.getPendingApprovals(level);
      setTasks(data);
    } catch (err) {
      console.error('Failed to load approvals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (taskId: string, approve: boolean) => {
    try {
      await approvalAPI.submitApproval({
        task_id: taskId,
        level: 1,
        approver: '张博士后',
        status: approve ? 'approved' : 'rejected',
        comments: approvalForm.comments,
        frequency_residual: approvalForm.frequency_residual,
        structure_valid: approvalForm.structure_valid,
      });
      setSelectedTask(null);
      loadTasks();
    } catch (err) {
      console.error('Approval failed:', err);
    }
  };

  const tabs = [
    { id: 'all' as const, label: '全部待审', icon: Clock, count: 0 },
    { id: 1 as const, label: '博士后审批', icon: User, count: 0 },
    { id: 2 as const, label: '教授审批', icon: Award, count: 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono">审批中心</h2>
          <p className="text-gray-500 mt-1">两级审批流程，确保模拟结果质量</p>
        </div>
      </div>

      <div className="flex gap-1 border-b border-white/5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id.toString()}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
                isActive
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <div className="text-center py-12 text-gray-500">加载中...</div>
          ) : tasks.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-stellar-green opacity-50" />
              <p className="text-xl text-white mb-2">暂无待审批任务</p>
              <p className="text-gray-500">所有模拟任务都已处理完毕</p>
            </div>
          ) : (
            tasks.map((task) => (
              <ApprovalCard
                key={task.id}
                task={task}
                isSelected={selectedTask === task.id}
                onSelect={() => setSelectedTask(task.id)}
                onView={() => navigate(`/tasks/${task.id}`)}
              />
            ))
          )}
        </div>

        <div className="space-y-6">
          {selectedTask ? (
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">审批操作</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    频率残差 (μHz)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={approvalForm.frequency_residual}
                    onChange={(e) => setApprovalForm(prev => ({
                      ...prev,
                      frequency_residual: parseFloat(e.target.value),
                    }))}
                    className="input-field"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="structure_valid"
                    checked={approvalForm.structure_valid}
                    onChange={(e) => setApprovalForm(prev => ({
                      ...prev,
                      structure_valid: e.target.checked,
                    }))}
                    className="w-4 h-4 rounded"
                  />
                  <label htmlFor="structure_valid" className="text-sm text-gray-300">
                    内部结构合理
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    审批意见
                  </label>
                  <textarea
                    value={approvalForm.comments}
                    onChange={(e) => setApprovalForm(prev => ({
                      ...prev,
                      comments: e.target.value,
                    }))}
                    placeholder="输入审批意见..."
                    className="input-field h-24 resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => handleApproval(selectedTask, true)}
                    className="flex-1 btn-primary flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    通过
                  </button>
                  <button
                    onClick={() => handleApproval(selectedTask, false)}
                    className="flex-1 btn-secondary flex items-center justify-center gap-2 text-stellar-red border-stellar-red/30 hover:bg-stellar-red/10"
                  >
                    <XCircle className="w-4 h-4" />
                    驳回
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-8 text-center">
              <Eye className="w-12 h-12 mx-auto mb-3 text-gray-600" />
              <p className="text-gray-500">选择一个任务进行审批</p>
            </div>
          )}

          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">审批统计</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">待审批总数</span>
                <span className="text-2xl font-bold text-white font-mono">{tasks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">一级审批</span>
                <span className="text-lg font-medium text-stellar-orange font-mono">
                  {tasks.filter(t => t.status === 'approval_level1').length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">二级审批</span>
                <span className="text-lg font-medium text-stellar-purple font-mono">
                  {tasks.filter(t => t.status === 'approval_level2').length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ApprovalCard({ 
  task, 
  isSelected, 
  onSelect, 
  onView 
}: { 
  task: SimulationTaskSummary;
  isSelected: boolean;
  onSelect: () => void;
  onView: () => void;
}) {
  return (
    <div
      className={`glass-card p-5 cursor-pointer transition-all ${
        isSelected ? 'ring-2 ring-stellar-cyan' : ''
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h4 className="font-medium text-white">{task.name}</h4>
            <StatusBadge status={task.status} size="sm" />
          </div>
          <p className="text-sm text-gray-500 mb-3">
            {task.star_type} · {task.evolution_stage}
          </p>
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>创建于 {new Date(task.created_at).toLocaleDateString('zh-CN')}</span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onView();
          }}
          className="text-stellar-cyan hover:text-stellar-cyan/80 text-sm flex items-center gap-1"
        >
          <Eye className="w-4 h-4" />
          详情
        </button>
      </div>
    </div>
  );
}
