import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Target,
  Zap,
  Calendar,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useAppStore } from '@/store/appStore';
import StatCard from '@/components/ui/StatCard';
import StatusBadge from '@/components/ui/StatusBadge';
import ProgressBar from '@/components/ui/ProgressBar';
import type { SimulationTaskSummary } from '@/types';
import { tasksAPI } from '@/services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const { statistics, trendData, recentTasks, fetchStatistics, fetchTrendData, fetchRecentTasks } = useAppStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await Promise.all([
          fetchStatistics(),
          fetchTrendData(),
          fetchRecentTasks(),
        ]);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const interval = setInterval(() => {
      fetchRecentTasks();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchStatistics, fetchTrendData, fetchRecentTasks]);

  const trendChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 31, 56, 0.9)',
      borderColor: 'rgba(0, 212, 255, 0.3)',
      textStyle: { color: '#e2e8f0' },
    },
    legend: {
      data: ['完成率', '平均频率残差'],
      textStyle: { color: '#94a3b8' },
      top: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendData.map(d => d.date.slice(5)),
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
    },
    yAxis: [
      {
        type: 'value',
        name: '完成率',
        min: 0,
        max: 1,
        axisLabel: {
          color: '#94a3b8',
          formatter: (val: number) => (val * 100).toFixed(0) + '%',
        },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: '频率残差',
        axisLabel: { color: '#94a3b8' },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '完成率',
        type: 'line',
        smooth: true,
        data: trendData.map(d => d.completion_rate),
        lineStyle: { color: '#00d4ff', width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(0, 212, 255, 0.3)' },
              { offset: 1, color: 'rgba(0, 212, 255, 0)' },
            ],
          },
        },
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: '#00d4ff' },
      },
      {
        name: '平均频率残差',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: trendData.map(d => d.avg_frequency_residual),
        lineStyle: { color: '#a855f7', width: 2, type: 'dashed' },
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: '#a855f7' },
      },
    ],
  };

  const statusChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(15, 31, 56, 0.9)',
      borderColor: 'rgba(0, 212, 255, 0.3)',
      textStyle: { color: '#e2e8f0' },
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: { color: '#94a3b8', fontSize: 11 },
    },
    series: [
      {
        name: '任务状态',
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: 'rgba(10, 22, 40, 1)',
          borderWidth: 2,
        },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#fff' },
        },
        labelLine: { show: false },
        data: [
          { value: statistics?.tasks_by_status?.completed || 3, name: '已完成', itemStyle: { color: '#10b981' } },
          { value: statistics?.tasks_by_status?.model_building || 1, name: '模型构建', itemStyle: { color: '#3b82f6' } },
          { value: statistics?.tasks_by_status?.frequency_calculation || 1, name: '频率计算', itemStyle: { color: '#a855f7' } },
          { value: statistics?.tasks_by_status?.pattern_recognition || 1, name: '模式识别', itemStyle: { color: '#ec4899' } },
          { value: statistics?.tasks_by_status?.structure_inversion || 1, name: '结构反演', itemStyle: { color: '#06b6d4' } },
          { value: statistics?.tasks_by_status?.approval_level1 || 1, name: '待审批', itemStyle: { color: '#f59e0b' } },
          { value: statistics?.tasks_by_status?.fallback || 1, name: '异常', itemStyle: { color: '#ef4444' } },
        ],
      },
    ],
  };

  const warnings = [
    { id: 1, level: 'warning', message: '任务 RGB-042 频率偏差接近阈值', time: '5分钟前' },
    { id: 2, level: 'critical', message: '任务 B-type-001 模拟不收敛', time: '1小时前' },
    { id: 3, level: 'info', message: '今日模拟完成率 85%', time: '2小时前' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="总任务数"
          value={statistics?.total_tasks || 8}
          unit="个"
          icon={Activity}
          trend={12.5}
          trendLabel="较上周"
          color="cyan"
          delay={0}
        />
        <StatCard
          title="模拟完成率"
          value={statistics ? (statistics.completion_rate * 100).toFixed(1) : '75.0'}
          unit="%"
          icon={Target}
          trend={3.2}
          trendLabel="较上周"
          color="green"
          delay={100}
        />
        <StatCard
          title="平均频率残差"
          value={statistics ? (statistics.avg_frequency_residual * 100).toFixed(3) : '0.050'}
          unit="%"
          icon={Zap}
          trend={-15.3}
          trendLabel="较上周"
          color="purple"
          delay={200}
        />
        <StatCard
          title="今日任务"
          value={statistics?.today_tasks || 5}
          unit="个"
          icon={Calendar}
          color="orange"
          delay={300}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">性能趋势</h3>
              <p className="text-sm text-gray-500">近30天模拟性能变化</p>
            </div>
            <div className="flex gap-2">
              {['7天', '15天', '30天'].map((period, i) => (
                <button
                  key={period}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    i === 2
                      ? 'bg-stellar-cyan/20 text-stellar-cyan'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <ReactECharts option={trendChartOption} style={{ height: '300px' }} />
        </div>

        <div className="glass-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-white">任务状态分布</h3>
            <p className="text-sm text-gray-500">当前各状态任务数量</p>
          </div>
          <ReactECharts option={statusChartOption} style={{ height: '280px' }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">最近任务</h3>
              <p className="text-sm text-gray-500">最新提交的模拟任务</p>
            </div>
            <button
              onClick={() => navigate('/tasks')}
              className="text-sm text-stellar-cyan hover:text-stellar-cyan/80 flex items-center gap-1 transition-colors"
            >
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {recentTasks.map((task, index) => (
              <TaskRow key={task.id} task={task} index={index} />
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">预警通知</h3>
              <p className="text-sm text-gray-500">系统监控预警</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-stellar-orange/20 text-stellar-orange text-xs font-medium">
              2 条新
            </span>
          </div>

          <div className="space-y-3">
            {warnings.map((warning) => (
              <div
                key={warning.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                {warning.level === 'critical' && (
                  <AlertTriangle className="w-5 h-5 text-stellar-red flex-shrink-0 mt-0.5" />
                )}
                {warning.level === 'warning' && (
                  <AlertTriangle className="w-5 h-5 text-stellar-orange flex-shrink-0 mt-0.5" />
                )}
                {warning.level === 'info' && (
                  <CheckCircle2 className="w-5 h-5 text-stellar-green flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{warning.message}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-3 h-3 text-gray-500" />
                    <span className="text-xs text-gray-500">{warning.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task, index }: { task: SimulationTaskSummary; index: number }) {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/tasks/${task.id}`)}
      className="flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer transition-all group animate-fade-in"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-2">
          <h4 className="font-medium text-white truncate">{task.name}</h4>
          <StatusBadge status={task.status} size="sm" showPulse />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex-1 max-w-[200px]">
            <ProgressBar value={task.progress} size="sm" />
          </div>
          <span className="text-xs text-gray-500 whitespace-nowrap">
            {task.star_type} · {task.evolution_stage}
          </span>
        </div>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-stellar-cyan transition-colors" />
    </div>
  );
}
