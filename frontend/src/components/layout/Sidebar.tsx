import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  PlusCircle,
  CheckSquare,
  Database,
  Sparkles,
  Settings,
  Atom,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: '仪表板', icon: LayoutDashboard },
  { path: '/tasks', label: '任务管理', icon: ListTodo },
  { path: '/tasks/new', label: '新建模拟', icon: PlusCircle },
  { path: '/approval', label: '审批中心', icon: CheckSquare },
  { path: '/archive', label: '数据归档', icon: Database },
  { path: '/recommendations', label: '智能推荐', icon: Sparkles },
  { path: '/settings', label: '系统设置', icon: Settings },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 glass-card border-r border-stellar-cyan/10 rounded-none z-40">
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-stellar-cyan to-stellar-blue flex items-center justify-center animate-glow">
            <Atom className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-mono font-bold text-lg text-white glow-text">
              星震模拟
            </h1>
            <p className="text-xs text-gray-500">Stellar Seismology</p>
          </div>
        </div>
      </div>

      <nav className="p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || 
            (item.path !== '/' && location.pathname.startsWith(item.path));

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 group',
                isActive
                  ? 'bg-gradient-to-r from-stellar-cyan/20 to-transparent text-stellar-cyan border-l-2 border-stellar-cyan'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon className={cn(
                'w-5 h-5 transition-transform',
                isActive ? 'text-stellar-cyan' : 'group-hover:scale-110'
              )} />
              <span className="font-medium text-sm">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/5">
        <div className="glass-card p-4 rounded-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-stellar-purple to-stellar-blue flex items-center justify-center text-xs font-bold text-white">
              研
            </div>
            <div>
              <p className="text-sm font-medium text-white">张研究员</p>
              <p className="text-xs text-gray-500">天体物理学</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-stellar-green animate-pulse"></span>
            系统运行正常
          </div>
        </div>
      </div>
    </aside>
  );
}
