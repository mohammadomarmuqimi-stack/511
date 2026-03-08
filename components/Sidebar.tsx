
import React from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  ArrowLeftRight, 
  Wallet, 
  BarChart3, 
  Settings,
  LogOut,
  Package,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { View } from '../types';

interface SidebarProps {
  currentView: View;
  setView: (view: View) => void;
  userRole?: 'admin' | 'staff';
  onLogout: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  logo?: string;
  companyName: string;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, 
  setView, 
  userRole = 'staff', 
  onLogout,
  isCollapsed,
  onToggleCollapse,
  logo,
  companyName
}) => {
  const navItems = [
    { id: 'dashboard', label: 'داشبورد', icon: LayoutDashboard, roles: ['admin', 'staff'] },
    { id: 'offices', label: 'مدیریت دفاتر', icon: Building2, roles: ['admin', 'staff'] },
    { id: 'transactions', label: 'تراکنش‌ها', icon: ArrowLeftRight, roles: ['admin', 'staff'] },
    { id: 'payments', label: 'پرداخت‌های دفاتر', icon: Wallet, roles: ['admin', 'staff'] },
    { id: 'reports', label: 'گزارشات', icon: BarChart3, roles: ['admin'] },
    { id: 'settings', label: 'تنظیمات', icon: Settings, roles: ['admin'] },
  ];

  const filteredItems = navItems.filter(item => item.roles.includes(userRole));

  return (
    <div className={`${isCollapsed ? 'w-20' : 'w-64'} bg-slate-900 text-white h-screen hidden md:flex flex-col fixed right-0 top-0 z-40 transition-all duration-300`}>
      <div className="p-6 text-center relative">
        <div className="flex flex-col items-center justify-center">
          <button 
            onClick={onToggleCollapse}
            className="cursor-pointer group relative mb-3 outline-none hover:scale-105 transition-transform"
            title={isCollapsed ? "باز کردن منو" : "بستن منو"}
          >
            {logo ? (
              <img src={logo} alt="Logo" className={`${isCollapsed ? 'w-10 h-10 rounded-full' : 'w-16 h-16 rounded-xl'} object-cover border border-slate-700 shadow-lg transition-all duration-300`} />
            ) : (
              <div className={`${isCollapsed ? 'w-10 h-10 text-xl rounded-full' : 'w-16 h-16 text-3xl rounded-xl'} bg-emerald-600 flex items-center justify-center text-white font-black shadow-lg shadow-emerald-600/20 transition-all duration-300`}>
                {companyName.charAt(0)}
              </div>
            )}
          </button>

          {!isCollapsed && (
            <>
              <h1 className="text-lg font-bold text-white truncate w-full px-2">{companyName}</h1>
              <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest">ASOAMS v1.0</p>
            </>
          )}
        </div>
      </div>

      <nav className={`flex-1 mt-6 ${isCollapsed ? 'px-2' : 'px-4'} space-y-2`}>
        {filteredItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as View)}
            title={isCollapsed ? item.label : ''}
            className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'space-x-reverse space-x-3 px-4'} py-3 rounded-lg transition-all ${
              currentView === item.id 
                ? 'bg-emerald-600 text-white shadow-lg' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <item.icon size={20} />
            {!isCollapsed && <span className="font-medium">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className={`p-4 ${isCollapsed ? 'flex justify-center' : ''}`}>
        <button 
          onClick={onLogout}
          title={isCollapsed ? 'خروج از سیستم' : ''}
          className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'space-x-reverse space-x-3 px-4'} py-3 rounded-lg text-rose-400 hover:bg-rose-950/30 transition-all`}
        >
          <LogOut size={20} />
          {!isCollapsed && <span className="font-medium">خروج از سیستم</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
