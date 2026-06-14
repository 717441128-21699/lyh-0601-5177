import { useState } from 'react';
import { Settings, Bell, Shield, Sliders, Database, Save } from 'lucide-react';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    frequency_deviation_threshold: 0.1,
    base_frequency_consistency_threshold: 0.05,
    max_concurrent_simulations: 3,
    auto_restart_on_failure: true,
    notification_email: true,
    notification_sms: false,
    notification_in_app: true,
    warning_level: 'warning',
    data_retention_days: 365,
    auto_archive: true,
  });

  const handleSave = () => {
    alert('设置已保存');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white font-mono">系统设置</h2>
        <p className="text-gray-500 mt-1">配置模拟参数阈值和通知选项</p>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-stellar-cyan/20 flex items-center justify-center">
            <Sliders className="w-5 h-5 text-stellar-cyan" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">模拟参数</h3>
            <p className="text-sm text-gray-500">调整模拟阈值和限制</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm font-medium text-gray-300">
                频率偏差预警阈值
              </label>
              <span className="text-sm text-stellar-cyan font-mono">
                {settings.frequency_deviation_threshold}%
              </span>
            </div>
            <input
              type="range"
              min="0.01"
              max="1"
              step="0.01"
              value={settings.frequency_deviation_threshold}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                frequency_deviation_threshold: parseFloat(e.target.value)
              }))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-gray-600 mt-1">
              当实测与理论频率偏差超过此值时触发预警
            </p>
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm font-medium text-gray-300">
                基频一致性阈值
              </label>
              <span className="text-sm text-stellar-cyan font-mono">
                {settings.base_frequency_consistency_threshold}%
              </span>
            </div>
            <input
              type="range"
              min="0.01"
              max="0.5"
              step="0.01"
              value={settings.base_frequency_consistency_threshold}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                base_frequency_consistency_threshold: parseFloat(e.target.value)
              }))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-gray-600 mt-1">
              同一模型连续三次基频差异超过此值时暂停任务
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 block mb-2">
              最大并发模拟数
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={settings.max_concurrent_simulations}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                max_concurrent_simulations: parseInt(e.target.value)
              }))}
              className="input-field w-32"
            />
          </div>

          <div className="flex items-center justify-between py-3 border-y border-white/5">
            <div>
              <p className="text-sm font-medium text-gray-300">失败自动重试</p>
              <p className="text-xs text-gray-500">模拟失败时自动重启计算</p>
            </div>
            <button
              onClick={() => setSettings(prev => ({
                ...prev,
                auto_restart_on_failure: !prev.auto_restart_on_failure
              }))}
              className={`w-12 h-6 rounded-full transition-colors ${
                settings.auto_restart_on_failure
                  ? 'bg-stellar-cyan'
                  : 'bg-white/10'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.auto_restart_on_failure ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-stellar-orange/20 flex items-center justify-center">
            <Bell className="w-5 h-5 text-stellar-orange" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">通知设置</h3>
            <p className="text-sm text-gray-500">配置预警通知方式</p>
          </div>
        </div>

        <div className="space-y-4">
          {[
            { key: 'notification_in_app', label: '站内通知', desc: '系统内推送预警消息' },
            { key: 'notification_email', label: '邮件通知', desc: '发送预警邮件至绑定邮箱' },
            { key: 'notification_sms', label: '短信通知', desc: '发送预警短信（仅严重级别）' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-gray-300">{item.label}</p>
                <p className="text-xs text-gray-500">{item.desc}</p>
              </div>
              <button
                onClick={() => setSettings(prev => ({
                  ...prev,
                  [item.key]: !(prev as any)[item.key]
                }))}
                className={`w-12 h-6 rounded-full transition-colors ${
                  (settings as any)[item.key]
                    ? 'bg-stellar-cyan'
                    : 'bg-white/10'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    (settings as any)[item.key] ? 'translate-x-6' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          ))}

          <div className="pt-4">
            <label className="text-sm font-medium text-gray-300 block mb-3">
              预警级别
            </label>
            <div className="flex gap-2">
              {['info', 'warning', 'critical'].map((level) => (
                <button
                  key={level}
                  onClick={() => setSettings(prev => ({
                    ...prev,
                    warning_level: level
                  }))}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    settings.warning_level === level
                      ? 'bg-stellar-cyan/20 text-stellar-cyan'
                      : 'bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  {level === 'info' ? '信息' : level === 'warning' ? '警告' : '严重'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-stellar-purple/20 flex items-center justify-center">
            <Database className="w-5 h-5 text-stellar-purple" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">数据管理</h3>
            <p className="text-sm text-gray-500">数据保留和归档设置</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-2">
              数据保留期限（天）
            </label>
            <input
              type="number"
              min="30"
              max="3650"
              value={settings.data_retention_days}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                data_retention_days: parseInt(e.target.value)
              }))}
              className="input-field w-40"
            />
          </div>

          <div className="flex items-center justify-between py-3 border-y border-white/5">
            <div>
              <p className="text-sm font-medium text-gray-300">自动归档</p>
              <p className="text-xs text-gray-500">审批通过后自动归档至数据库</p>
            </div>
            <button
              onClick={() => setSettings(prev => ({
                ...prev,
                auto_archive: !prev.auto_archive
              }))}
              className={`w-12 h-6 rounded-full transition-colors ${
                settings.auto_archive
                  ? 'bg-stellar-cyan'
                  : 'bg-white/10'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.auto_archive ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button className="btn-secondary">重置默认</button>
        <button onClick={handleSave} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" />
          保存设置
        </button>
      </div>
    </div>
  );
}
