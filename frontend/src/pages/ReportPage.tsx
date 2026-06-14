import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileText, Activity, Layers } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { tasksAPI } from '@/services/api';
import type { SimulationTask, PowerSpectrumData, EchelleData, StellarStructureData } from '@/types';

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<SimulationTask | null>(null);
  const [spectrum, setSpectrum] = useState<PowerSpectrumData | null>(null);
  const [echelle, setEchelle] = useState<EchelleData | null>(null);
  const [structure, setStructure] = useState<StellarStructureData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('spectrum');

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [taskData, spectrumData, echelleData, structureData] = await Promise.all([
        tasksAPI.getTask(id),
        tasksAPI.getPowerSpectrum(id).catch(() => null),
        tasksAPI.getEchelleData(id).catch(() => null),
        tasksAPI.getStructure(id).catch(() => null),
      ]);
      setTask(taskData);
      setSpectrum(spectrumData);
      setEchelle(echelleData);
      setStructure(structureData);
    } catch (err) {
      console.error('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !task) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  const tabs = [
    { id: 'spectrum', label: '功率谱', icon: Activity },
    { id: 'echelle', label: 'Echelle图', icon: Layers },
    { id: 'structure', label: '结构剖面', icon: FileText },
  ];

  const spectrumOption = spectrum ? {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 31, 56, 0.9)',
      borderColor: 'rgba(0, 212, 255, 0.3)',
      textStyle: { color: '#e2e8f0' },
      formatter: (params: any) => {
        const data = params[0];
        return `频率: ${data.value[0].toFixed(2)} μHz<br/>功率: ${data.value[1].toFixed(2)}`;
      },
    },
    grid: {
      left: '3%',
      right: '3%',
      bottom: '3%',
      top: '5%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: '频率 (μHz)',
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
      nameTextStyle: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    yAxis: {
      type: 'value',
      name: '功率',
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
      nameTextStyle: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    series: [
      {
        type: 'line',
        showSymbol: false,
        data: spectrum.frequencies.map((f, i) => [f, spectrum.power[i]]),
        lineStyle: { color: '#00d4ff', width: 1 },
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
      },
    ],
  } : {};

  const echelleOption = echelle ? {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(15, 31, 56, 0.9)',
      borderColor: 'rgba(0, 212, 255, 0.3)',
      textStyle: { color: '#e2e8f0' },
      formatter: (params: any) => {
        return `频率: ${params.value[0].toFixed(2)} μHz<br/>相位: ${params.value[1].toFixed(3)}<br/>l: ${params.data.l}`;
      },
    },
    grid: {
      left: '10%',
      right: '5%',
      bottom: '10%',
      top: '5%',
    },
    xAxis: {
      type: 'value',
      name: '相位',
      max: 1,
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
      nameTextStyle: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    yAxis: {
      type: 'value',
      name: '频率 (μHz)',
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
      nameTextStyle: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    series: [
      {
        type: 'scatter',
        data: echelle.echelle_freq.map((f, i) => ({
          value: [echelle.echelle_phase[i], f],
          l: echelle.l_values[i],
        })),
        symbolSize: 8,
        itemStyle: {
          color: (params: any) => {
            const colors = ['#00d4ff', '#a855f7', '#10b981', '#ff9500'];
            return colors[params.data.l % colors.length];
          },
        },
      },
    ],
  } : {};

  const structureOption = structure ? {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 31, 56, 0.9)',
      borderColor: 'rgba(0, 212, 255, 0.3)',
      textStyle: { color: '#e2e8f0' },
    },
    legend: {
      data: ['温度', '密度', 'Brunt-Väisälä', '自转速率'],
      textStyle: { color: '#94a3b8' },
      top: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '12%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      name: '半径 (R☉)',
      data: structure.radius.map(r => r.toFixed(2)),
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#94a3b8', fontSize: 10, rotate: 45 },
      nameTextStyle: { color: '#94a3b8' },
    },
    yAxis: [
      {
        type: 'log',
        name: '温度/密度',
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        nameTextStyle: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: '频率 (μHz)',
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '温度',
        type: 'line',
        data: structure.temperature,
        lineStyle: { color: '#ff9500', width: 2 },
        showSymbol: false,
      },
      {
        name: '密度',
        type: 'line',
        data: structure.density,
        lineStyle: { color: '#a855f7', width: 2 },
        showSymbol: false,
      },
      {
        name: 'Brunt-Väisälä',
        type: 'line',
        yAxisIndex: 1,
        data: structure.brunt_vaisala,
        lineStyle: { color: '#00d4ff', width: 2 },
        showSymbol: false,
      },
      {
        name: '自转速率',
        type: 'line',
        yAxisIndex: 1,
        data: structure.rotation_rate,
        lineStyle: { color: '#10b981', width: 2, type: 'dashed' },
        showSymbol: false,
      },
    ],
  } : {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/tasks/${id}`)}
            className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-white font-mono">{task.name} - 分析报告</h2>
            <p className="text-gray-500 text-sm">星震学模拟综合分析报告</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            下载 PDF
          </button>
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            导出数据
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <InfoCard label="恒星质量" value={`${task.stellar_params.mass?.toFixed(3) || '-'} M☉`} />
        <InfoCard label="光度" value={`${task.stellar_params.luminosity.toFixed(3)} L☉`} />
        <InfoCard label="有效温度" value={`${task.stellar_params.effective_temp.toFixed(0)} K`} />
        <InfoCard label="模式数" value={`${task.pulsation_modes.length} 个`} />
      </div>

      <div className="glass-card p-6">
        <div className="flex gap-1 border-b border-white/5 mb-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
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

        <div className="h-96">
          {activeTab === 'spectrum' && spectrum && (
            <ReactECharts option={spectrumOption} style={{ height: '100%' }} />
          )}
          {activeTab === 'echelle' && echelle && (
            <ReactECharts option={echelleOption} style={{ height: '100%' }} />
          )}
          {activeTab === 'structure' && structure && (
            <ReactECharts option={structureOption} style={{ height: '100%' }} />
          )}
          {!spectrum && !echelle && !structure && (
            <div className="flex items-center justify-center h-full text-gray-500">
              暂无数据
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">脉动模式摘要</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white/5">
              <p className="text-sm text-gray-500 mb-1">p模式数量</p>
              <p className="text-2xl font-bold text-stellar-cyan font-mono">
                {task.pulsation_modes.filter(m => m.mode_type === 'p').length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/5">
              <p className="text-sm text-gray-500 mb-1">g模式数量</p>
              <p className="text-2xl font-bold text-stellar-purple font-mono">
                {task.pulsation_modes.filter(m => m.mode_type === 'g').length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/5">
              <p className="text-sm text-gray-500 mb-1">基频</p>
              <p className="text-xl font-bold text-stellar-green font-mono">
                {task.base_frequency?.toFixed(2) || '-'}
                <span className="text-sm text-gray-500"> μHz</span>
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/5">
              <p className="text-sm text-gray-500 mb-1">最大l阶</p>
              <p className="text-2xl font-bold text-stellar-orange font-mono">
                {Math.max(...task.pulsation_modes.map(m => m.l_value), 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">物理参数摘要</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-white/5">
              <span className="text-gray-400">混合长度参数 α</span>
              <span className="text-white font-mono">{task.advanced_params.mixing_length.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-white/5">
              <span className="text-gray-400">对流超射</span>
              <span className="text-white font-mono">{task.advanced_params.convective_overshoot.toFixed(4)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-white/5">
              <span className="text-gray-400">扩散系数</span>
              <span className="text-white font-mono">{task.advanced_params.diffusion_coefficient.toFixed(6)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-white/5">
              <span className="text-gray-400">收敛迭代次数</span>
              <span className="text-white font-mono">{task.convergence_iterations}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-400">频率残差</span>
              <span className={`font-mono ${
                (task.frequency_deviation || 0) > 0.001 ? 'text-stellar-orange' : 'text-stellar-green'
              }`}>
                {task.frequency_deviation ? `${(task.frequency_deviation * 100).toFixed(4)}%` : '-'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-card p-4">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-lg font-bold text-white font-mono">{value}</p>
    </div>
  );
}
