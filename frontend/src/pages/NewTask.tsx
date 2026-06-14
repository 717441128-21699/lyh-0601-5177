import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  Sparkles,
  Info,
  FileText,
  Wand2,
} from 'lucide-react';
import { recommendationsAPI, tasksAPI } from '@/services/api';
import type { TaskCreateRequest, Recommendation } from '@/types';
import { useEffect } from 'react';

export default function NewTask() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    luminosity: 1.0,
    effective_temp: 5778,
    metallicity: 0.0,
    rotation_rate: 2.0,
    mass: 1.0,
    radius: 1.0,
    star_type: '',
    evolution_stage: '',
    mixing_length: 1.8,
    convective_overshoot: 0.0,
    diffusion_coefficient: 0.0,
    initial_helium: 0.27,
  });
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    loadRecommendations();
  }, []);

  const loadRecommendations = async () => {
    try {
      const data = await recommendationsAPI.getRecommendations({ mass: formData.mass });
      setRecommendations(data);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    }
  };

  const handleChange = (field: string, value: number | string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      alert('请输入任务名称');
      return;
    }

    setSubmitting(true);
    try {
      const taskData: TaskCreateRequest = {
        name: formData.name,
        stellar_params: {
          luminosity: formData.luminosity,
          effective_temp: formData.effective_temp,
          metallicity: formData.metallicity,
          rotation_rate: formData.rotation_rate,
          mass: formData.mass,
          radius: formData.radius,
          star_type: formData.star_type || undefined,
          evolution_stage: formData.evolution_stage || undefined,
        },
        advanced_params: {
          mixing_length: formData.mixing_length,
          convective_overshoot: formData.convective_overshoot,
          diffusion_coefficient: formData.diffusion_coefficient,
          initial_helium: formData.initial_helium,
        },
      };

      const task = await tasksAPI.createTask(taskData);
      navigate(`/tasks/${task.id}`);
    } catch (err) {
      console.error('Failed to create task:', err);
      alert('创建任务失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const applyRecommendation = (rec: Recommendation) => {
    setFormData(prev => ({
      ...prev,
      mixing_length: rec.recommended_mixing_length,
      convective_overshoot: rec.recommended_overshoot,
    }));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/tasks')}
          className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-400" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-white font-mono">新建模拟任务</h2>
          <p className="text-gray-500 text-sm">输入恒星参数，启动星震学模拟</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-6">
              <FileText className="w-5 h-5 text-stellar-cyan" />
              <h3 className="text-lg font-semibold text-white">基本信息</h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  任务名称 <span className="text-stellar-red">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="例如：太阳型恒星模拟-Sun-001"
                  className="input-field"
                />
              </div>

              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-stellar-cyan bg-stellar-cyan/5'
                    : 'border-white/10 hover:border-white/20'
                }`}
                onDragEnter={() => setDragActive(true)}
                onDragLeave={() => setDragActive(false)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                }}
              >
                <Upload className="w-10 h-10 text-gray-500 mx-auto mb-3" />
                <p className="text-gray-400 mb-1">拖拽参数文件到此处</p>
                <p className="text-xs text-gray-600">或点击选择文件 (.csv, .txt, .dat)</p>
                <button className="mt-4 btn-secondary text-sm">
                  选择文件
                </button>
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-5 h-5 text-stellar-cyan" />
              <h3 className="text-lg font-semibold text-white">恒星参数</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  光度 (L☉)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.luminosity}
                  onChange={(e) => handleChange('luminosity', parseFloat(e.target.value))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  有效温度 (K)
                </label>
                <input
                  type="number"
                  step="10"
                  value={formData.effective_temp}
                  onChange={(e) => handleChange('effective_temp', parseFloat(e.target.value))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  金属丰度 [Fe/H]
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.metallicity}
                  onChange={(e) => handleChange('metallicity', parseFloat(e.target.value))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  自转速率 (km/s)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.rotation_rate}
                  onChange={(e) => handleChange('rotation_rate', parseFloat(e.target.value))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  质量 (M☉) <span className="text-gray-600 text-xs">可选，自动估算</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.mass}
                  onChange={(e) => handleChange('mass', parseFloat(e.target.value))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  半径 (R☉) <span className="text-gray-600 text-xs">可选，自动估算</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.radius}
                  onChange={(e) => handleChange('radius', parseFloat(e.target.value))}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-6">
              <Wand2 className="w-5 h-5 text-stellar-purple" />
              <h3 className="text-lg font-semibold text-white">高级参数</h3>
              <span className="text-xs text-gray-500 ml-2">
                调整对流、扩散等物理参数
              </span>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    混合长度参数 α
                  </label>
                  <span className="text-sm text-stellar-cyan font-mono">
                    {formData.mixing_length.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.05"
                  value={formData.mixing_length}
                  onChange={(e) => handleChange('mixing_length', parseFloat(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    对流超射
                  </label>
                  <span className="text-sm text-stellar-cyan font-mono">
                    {formData.convective_overshoot.toFixed(4)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.5"
                  step="0.01"
                  value={formData.convective_overshoot}
                  onChange={(e) => handleChange('convective_overshoot', parseFloat(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    扩散系数
                  </label>
                  <span className="text-sm text-stellar-cyan font-mono">
                    {formData.diffusion_coefficient.toFixed(6)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.01"
                  step="0.0001"
                  value={formData.diffusion_coefficient}
                  onChange={(e) => handleChange('diffusion_coefficient', parseFloat(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    初始氦丰度 Y
                  </label>
                  <span className="text-sm text-stellar-cyan font-mono">
                    {formData.initial_helium.toFixed(3)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="0.35"
                  step="0.005"
                  value={formData.initial_helium}
                  onChange={(e) => handleChange('initial_helium', parseFloat(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-stellar-purple" />
              <h3 className="text-lg font-semibold text-white">智能推荐</h3>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              基于历史模拟数据推荐最优参数组合
            </p>

            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl bg-gradient-to-br from-stellar-purple/10 to-stellar-cyan/10 border border-stellar-purple/20 cursor-pointer hover:border-stellar-purple/40 transition-all"
                  onClick={() => applyRecommendation(rec)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-white">
                      {rec.star_type}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      rec.confidence === 'high'
                        ? 'bg-green-500/20 text-green-400'
                        : rec.confidence === 'medium'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {rec.confidence === 'high' ? '高置信' :
                       rec.confidence === 'medium' ? '中置信' : '低置信'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-500">混合长度: </span>
                      <span className="text-stellar-cyan font-mono">
                        {rec.recommended_mixing_length.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">超射: </span>
                      <span className="text-stellar-cyan font-mono">
                        {rec.recommended_overshoot.toFixed(3)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-gray-500">成功率: {(rec.success_rate * 100).toFixed(0)}%</span>
                    <span className="text-gray-600">{rec.sample_count} 样本</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-5 h-5 text-stellar-orange" />
              <h3 className="text-lg font-semibold text-white">提示</h3>
            </div>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex items-start gap-2">
                <span className="text-stellar-cyan mt-0.5">•</span>
                模拟将自动经历7个阶段，预计耗时2-5分钟
              </li>
              <li className="flex items-start gap-2">
                <span className="text-stellar-cyan mt-0.5">•</span>
                频率偏差超过0.1%时将自动触发预警
              </li>
              <li className="flex items-start gap-2">
                <span className="text-stellar-cyan mt-0.5">•</span>
                模拟完成后需经两级审批方可归档
              </li>
              <li className="flex items-start gap-2">
                <span className="text-stellar-cyan mt-0.5">•</span>
                可随时调整参数重新计算
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full btn-primary flex items-center justify-center gap-2 py-3"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  创建中...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  开始模拟
                </>
              )}
            </button>
            <button
              onClick={() => navigate('/tasks')}
              className="w-full btn-secondary py-3"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
