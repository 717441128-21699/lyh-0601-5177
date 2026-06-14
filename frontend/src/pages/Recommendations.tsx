import { useState, useEffect } from 'react';
import { Sparkles, Star, TrendingUp, Check, Zap, Target } from 'lucide-react';
import { recommendationsAPI } from '@/services/api';
import type { Recommendation } from '@/types';

export default function Recommendations() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMass, setSelectedMass] = useState(1.0);

  useEffect(() => {
    loadRecommendations();
  }, [selectedMass]);

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const data = await recommendationsAPI.getRecommendations({ mass: selectedMass });
      setRecommendations(data);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  const massOptions = [0.5, 0.8, 1.0, 1.5, 2.0, 3.0, 5.0, 10.0];

  const features = [
    {
      icon: Target,
      title: '基于历史数据',
      desc: '分析历史模拟结果，统计最优参数组合',
    },
    {
      icon: TrendingUp,
      title: '持续优化',
      desc: '每次模拟完成后自动更新推荐模型',
    },
    {
      icon: Zap,
      title: '快速应用',
      desc: '一键应用推荐参数到新模拟任务',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono">智能推荐</h2>
          <p className="text-gray-500 mt-1">
            基于历史模拟结果，智能推荐最优物理参数组合
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <div key={index} className="glass-card p-6 glass-card-hover">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-stellar-purple/20 to-stellar-cyan/20 flex items-center justify-center mb-4">
                <Icon className="w-6 h-6 text-stellar-cyan" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-400">{feature.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-6">
          <Star className="w-5 h-5 text-stellar-orange" />
          <h3 className="text-lg font-semibold text-white">按恒星质量筛选</h3>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {massOptions.map((mass) => (
            <button
              key={mass}
              onClick={() => setSelectedMass(mass)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                selectedMass === mass
                  ? 'bg-gradient-to-r from-stellar-cyan to-stellar-blue text-white'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {mass} M☉
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.map((rec, index) => (
              <RecommendationCard key={index} rec={rec} />
            ))}
          </div>
        )}
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-5 h-5 text-stellar-purple" />
          <h3 className="text-lg font-semibold text-white">推荐原理</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl bg-white/5">
            <h4 className="font-medium text-white mb-3">混合长度参数 α</h4>
            <p className="text-sm text-gray-400 mb-4">
              混合长度理论描述对流区能量传输效率。推荐值基于恒星质量和演化阶段：
            </p>
            <ul className="space-y-2 text-sm text-gray-500">
              <li>• 低质量恒星 (M {'<'} 0.8M☉): α ≈ 2.0</li>
              <li>• 类太阳恒星: α ≈ 1.8</li>
              <li>• 大质量恒星: α ≈ 1.3-1.5</li>
              <li>• 红巨星: α ≈ 1.9</li>
            </ul>
          </div>

          <div className="p-5 rounded-xl bg-white/5">
            <h4 className="font-medium text-white mb-3">对流超射</h4>
            <p className="text-sm text-gray-400 mb-4">
              对流超射描述对流物质超出对流边界的程度：
            </p>
            <ul className="space-y-2 text-sm text-gray-500">
              <li>• 低质量星: 可忽略 (≈ 0)</li>
              <li>• 中等质量: 0.05-0.1 H_p</li>
              <li>• 大质量星: 0.1-0.2 H_p</li>
              <li>• 影响核心核合成寿命和表面丰度</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const [applied, setApplied] = useState(false);

  const confidenceColor = 
    rec.confidence === 'high' ? 'text-stellar-green' :
    rec.confidence === 'medium' ? 'text-stellar-orange' : 'text-gray-500';

  return (
    <div className="p-5 rounded-xl bg-gradient-to-br from-stellar-purple/10 to-stellar-cyan/10 border border-stellar-purple/20 glass-card-hover">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h4 className="font-medium text-white">{rec.star_type}</h4>
          <p className="text-xs text-gray-500">{rec.evolution_stage}</p>
        </div>
        <span className={`text-xs font-medium ${confidenceColor}`}>
          {rec.confidence === 'high' ? '高置信' :
           rec.confidence === 'medium' ? '中置信' : '低置信'}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">推荐混合长度</span>
          <span className="text-stellar-cyan font-mono">{rec.recommended_mixing_length.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">推荐超射</span>
          <span className="text-stellar-cyan font-mono">{rec.recommended_overshoot.toFixed(3)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">成功率</span>
          <span className="text-stellar-green font-mono">{(rec.success_rate * 100).toFixed(0)}%</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">样本数</span>
          <span className="text-gray-400 font-mono">{rec.sample_count}</span>
        </div>
      </div>

      <button
        onClick={() => setApplied(true)}
        disabled={applied}
        className={`w-full py-2 rounded-lg text-sm font-medium transition-all ${
          applied
            ? 'bg-stellar-green/20 text-stellar-green'
            : 'bg-stellar-cyan/20 text-stellar-cyan hover:bg-stellar-cyan/30'
        }`}
      >
        {applied ? (
          <span className="flex items-center justify-center gap-2">
            <Check className="w-4 h-4" />
            已应用
          </span>
        ) : (
          '应用推荐'
        )}
      </button>
    </div>
  );
}
