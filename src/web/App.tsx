import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import DeptCard from './components/DeptCard';
import QueueChart from './components/QueueChart';
import LastUpdate from './components/LastUpdate';
import ExportButton from './components/ExportButton';
import ImportPage from './pages/ImportPage';
import SettingsPage from './pages/SettingsPage';
import MobileNav from './components/MobileNav';
import { DeptMetrics } from '../types';
import { usePolling } from './hooks/usePolling';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

// Responsive breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-100">
        {/* Desktop header */}
        <header className="hidden md:block bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-800">护理交班排队态势屏</h1>
            </div>
            <div className="flex gap-3">
              <Link
                to="/settings"
                className="px-3 py-1.5 bg-gray-500 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
              >
                设置
              </Link>
              <Link
                to="/import"
                className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
              >
                批量导入
              </Link>
            </div>
          </div>
        </header>

        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>

        {/* Mobile bottom navigation */}
        <MobileNav />
      </div>
    </BrowserRouter>
  );
}

function HomePage() {
  const { data: metrics, loading, error, lastUpdate, refresh } = usePolling<DeptMetrics[]>({
    fetchFn: async () => {
      const response = await fetch(`${API_BASE}/api/dept-metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ depts: [] }),
      });
      if (!response.ok) throw new Error('Failed to fetch metrics');
      const data = await response.json();
      return Array.isArray(data) ? data : [data];
    },
    intervalMs: 60000,
  });

  return (
    <div className="p-4 pb-16">
      {/* Mobile header */}
      <div className="md:hidden mb-4">
        <h1 className="text-2xl font-bold text-gray-800">护理交班排队态势屏</h1>
        <p className="text-gray-600 text-sm">实时监控各病区护理交班压力</p>
      </div>

      {loading && !metrics.length && (
        <div className="text-center py-8 text-gray-500">加载中...</div>
      )}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          错误: {error}
        </div>
      )}

      {metrics.length > 0 && (
        <>
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="w-full sm:w-auto overflow-x-auto">
              <QueueChart metrics={metrics} />
            </div>
            <LastUpdate date={lastUpdate} onRefresh={refresh} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metrics.map((dept) => (
              <DeptCard key={dept.deptId || dept.dept_id} metrics={dept} />
            ))}
          </div>
        </>
      )}

      {!loading && !metrics.length && !error && (
        <div className="text-center py-8 text-gray-500">
          暂无数据，请确保后端服务正在运行
        </div>
      )}
    </div>
  );
}

export default App;