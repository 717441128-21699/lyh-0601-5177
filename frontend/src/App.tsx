import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import Dashboard from '@/pages/Dashboard';
import TaskList from '@/pages/TaskList';
import TaskDetail from '@/pages/TaskDetail';
import NewTask from '@/pages/NewTask';
import ApprovalCenter from '@/pages/ApprovalCenter';
import Archive from '@/pages/Archive';
import Recommendations from '@/pages/Recommendations';
import Settings from '@/pages/Settings';
import ReportPage from '@/pages/ReportPage';

function AppLayout() {
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return { title: '仪表板', subtitle: '星震学模拟平台总览' };
    if (path === '/tasks') return { title: '任务管理', subtitle: '查看和管理所有模拟任务' };
    if (path.startsWith('/tasks/new')) return { title: '新建模拟', subtitle: '创建新的星震学模拟任务' };
    if (path.startsWith('/tasks/') && path.endsWith('/report')) return { title: '分析报告', subtitle: '' };
    if (path.startsWith('/tasks/')) return { title: '任务详情', subtitle: '' };
    if (path === '/approval') return { title: '审批中心', subtitle: '两级审批流程管理' };
    if (path === '/archive') return { title: '数据归档', subtitle: '已归档的模拟结果' };
    if (path === '/recommendations') return { title: '智能推荐', subtitle: '最优参数组合推荐' };
    if (path === '/settings') return { title: '系统设置', subtitle: '配置系统参数' };
    return { title: '', subtitle: '' };
  };

  const { title, subtitle } = getPageTitle();

  return (
    <div className="min-h-screen">
      <Sidebar />
      
      <div className="ml-64">
        <Header title={title} subtitle={subtitle} />
        
        <main className="p-8 relative z-10">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<TaskList />} />
            <Route path="/tasks/new" element={<NewTask />} />
            <Route path="/tasks/:id" element={<TaskDetail />} />
            <Route path="/tasks/:id/report" element={<ReportPage />} />
            <Route path="/approval" element={<ApprovalCenter />} />
            <Route path="/archive" element={<Archive />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return <AppLayout />;
}
