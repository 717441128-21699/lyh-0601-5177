import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

interface MainLayoutProps {
  title?: string;
  subtitle?: string;
}

export default function MainLayout({ title = '仪表板', subtitle }: MainLayoutProps) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      
      <div className="ml-64">
        <Header title={title} subtitle={subtitle} />
        
        <main className="p-8 relative z-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
