import { Bell, Search, RefreshCw, Moon } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
}

export default function Header({ title, subtitle, onRefresh }: HeaderProps) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    onRefresh?.();
    setTimeout(() => setRefreshing(false), 1000);
  };

  return (
    <header className="h-16 border-b border-white/5 flex items-center justify-between px-8">
      <div>
        <h2 className="text-xl font-bold text-white font-mono">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="搜索任务..."
            className="input-field pl-10 w-64 h-9 text-sm"
          />
        </div>

        <button
          onClick={handleRefresh}
          className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          title="刷新数据"
        >
          <RefreshCw className={`w-4 h-4 text-gray-400 ${refreshing ? 'animate-spin' : ''}`} />
        </button>

        <button className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors relative">
          <Bell className="w-4 h-4 text-gray-400" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-stellar-orange rounded-full animate-pulse"></span>
        </button>

        <button className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors">
          <Moon className="w-4 h-4 text-gray-400" />
        </button>
      </div>
    </header>
  );
}
