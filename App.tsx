
import React, { useState, useEffect } from 'react';
import { Menu, X, Bell, User as UserIcon, LogOut, AlertTriangle, ChevronLeft } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Dashboard from './views/Dashboard';
import OfficeManagement from './views/OfficeManagement';
import TransactionManagement from './views/TransactionManagement';
import PaymentManagement from './views/PaymentManagement';
import Reports from './views/Reports';
import Settings from './views/Settings';
import Login from './views/Login';
import ClockWidget from './components/ClockWidget';
import { View, SystemData, User } from './types';
import { getStore, updateSettings } from './store';

import { toEnglishDigits } from './utils/numberUtils';

const App: React.FC = () => {
  const [loggedInUser, setLoggedInUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('asoams_session');
    return saved ? JSON.parse(saved) : null;
  });
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [data, setData] = useState<SystemData>(getStore());
  const debtAlerts = data.offices.filter(o => o.balance >= o.debtAlertThreshold && o.debtAlertThreshold > 0);

  const refreshData = () => {
    // ایجاد یک رفرنس جدید برای اطمینان از بروزرسانی React
    const freshData = getStore();
    setData({ ...freshData });
    
    if (loggedInUser) {
      const updatedUser = freshData.users.find(u => u.id === loggedInUser.id);
      if (updatedUser) {
        setLoggedInUser(updatedUser);
        localStorage.setItem('asoams_session', JSON.stringify(updatedUser));
      }
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    // Apply font family
    const fonts: Record<string, string> = {
      'Inter': "'Inter', 'Vazirmatn', 'Tahoma', sans-serif",
      'Tahoma': "'Tahoma', 'Vazirmatn', sans-serif",
      'Sahel': "'Sahel', 'Vazirmatn', 'Tahoma', sans-serif",
      'Shabnam': "'Shabnam', 'Vazirmatn', 'Tahoma', sans-serif",
      'Samim': "'Samim', 'Vazirmatn', 'Tahoma', sans-serif",
      'Yekan': "'Yekan', 'Vazirmatn', 'Tahoma', sans-serif",
      'IRANSans': "'IRANSans', 'Vazirmatn', 'Tahoma', sans-serif",
    };
    document.body.style.fontFamily = fonts[data.fontFamily || 'Vazirmatn'] || "'Vazirmatn', 'Tahoma', sans-serif";

    // Apply font size
    const baseSize = 16;
    const adjustment = data.fontSizeAdjustment || 0;
    const newSize = baseSize + (adjustment * 0.5);
    document.documentElement.style.fontSize = `${newSize}px`;

    // Apply dark mode
    const applyDarkMode = (isDark: boolean) => {
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    const themeMode = data.themeMode || (data.darkMode ? 'dark' : 'system');
    
    let mediaQuery: MediaQueryList | null = null;
    let listener: ((e: MediaQueryListEvent) => void) | null = null;

    if (themeMode === 'system') {
      mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      applyDarkMode(mediaQuery.matches);
      
      listener = (e: MediaQueryListEvent) => applyDarkMode(e.matches);
      mediaQuery.addEventListener('change', listener);
    } else {
      applyDarkMode(themeMode === 'dark');
    }

    // Apply theme color
    const theme = data.theme || 'blue';
    if (theme.startsWith('#')) {
      document.documentElement.setAttribute('data-theme', 'custom');
      
      // Convert hex to hue
      let r = parseInt(theme.slice(1, 3), 16) / 255;
      let g = parseInt(theme.slice(3, 5), 16) / 255;
      let b = parseInt(theme.slice(5, 7), 16) / 255;
      let max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0;
      if (max !== min) {
        if (max === r) h = (g - b) / (max - min) + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / (max - min) + 2;
        else if (max === b) h = (r - g) / (max - min) + 4;
      }
      h = Math.round(h * 60);
      
      // Base tailwind blue is ~220 hue
      const hueRotate = h - 220;
      document.documentElement.style.setProperty('--custom-hue-rotate', `${hueRotate}deg`);
    } else {
      document.documentElement.setAttribute('data-theme', theme);
      document.documentElement.style.removeProperty('--custom-hue-rotate');
    }

    return () => {
      if (mediaQuery && listener) {
        mediaQuery.removeEventListener('change', listener);
      }
    };
  }, [data.fontFamily, data.fontSize, data.fontSizeAdjustment, data.darkMode, data.themeMode, data.theme]);

  const handleLogin = (user: User) => {
    setLoggedInUser(user);
    localStorage.setItem('asoams_session', JSON.stringify(user));
  };

  const handleLogout = () => {
    setLoggedInUser(null);
    localStorage.removeItem('asoams_session');
    setCurrentView('dashboard');
  };

  if (!loggedInUser) {
    return <Login onLogin={handleLogin} companyName={data.companyName} />;
  }

  const renderView = () => {
    if (loggedInUser.role === 'staff' && (currentView === 'settings' || currentView === 'reports')) {
       return (
         <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400 space-y-4">
           <LogOut size={48} className="opacity-20" />
           <p className="font-bold">شما به این بخش دسترسی ندارید.</p>
         </div>
       );
    }

    switch (currentView) {
      case 'dashboard':
        return <Dashboard data={data} />;
      case 'offices':
        return <OfficeManagement offices={data.offices} globalServices={data.globalServices || []} onRefresh={refreshData} />;
      case 'transactions':
        return <TransactionManagement transactions={data.transactions} offices={data.offices} onRefresh={refreshData} />;
      case 'payments':
        return <PaymentManagement payments={data.payments} offices={data.offices} onRefresh={refreshData} />;
      case 'reports':
        return <Reports data={data} />;
      case 'settings':
        return <Settings data={data} onRefresh={refreshData} />;
      default:
        return <Dashboard data={data} />;
    }
  };

  return (
    <div className="h-screen bg-slate-50 flex overflow-hidden" dir="rtl">
      <Sidebar 
        currentView={currentView} 
        setView={setCurrentView} 
        userRole={loggedInUser.role} 
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        logo={data.logo}
        companyName={data.companyName}
      />

      <main className={`flex-1 overflow-y-auto transition-all duration-300 ${isSidebarCollapsed ? 'md:mr-20' : 'md:mr-64'} p-4 md:p-8`}>
        {currentView === 'dashboard' && (
          <header className="flex flex-col xl:flex-row items-start xl:items-center justify-between mb-8 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 gap-4">
            <div className="flex items-center space-x-reverse space-x-4">
              <button 
                className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              >
                {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <div className="flex items-center gap-3">
                <div className="hidden sm:block">
                  <h1 className="font-bold text-slate-800 text-base">{data.companyName}</h1>
                  <p className="text-[10px] text-slate-400">مدیریت حسابات هوشمند • {loggedInUser.role === 'admin' ? 'مدیریت کل' : 'پنل کارمندی'}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-reverse space-x-6 w-full xl:w-auto justify-between xl:justify-end">
              <div className="hidden lg:block">
                <ClockWidget />
              </div>
              
              <div className="flex items-center space-x-reverse space-x-3 shrink-0">
                <div className="relative">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className={`p-2 rounded-full transition-all relative ${
                      showNotifications 
                        ? 'bg-blue-50 text-blue-600' 
                        : debtAlerts.length > 0 
                          ? 'bg-rose-50 text-rose-600 animate-pulse ring-4 ring-rose-500/10' 
                          : 'text-slate-400 hover:bg-slate-50 hover:text-blue-500'
                    }`}
                  >
                    <Bell size={20} className={debtAlerts.length > 0 ? 'animate-bounce' : ''} />
                    {debtAlerts.length > 0 && (
                      <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-600 rounded-full border-2 border-white shadow-sm"></span>
                    )}
                  </button>

                  {showNotifications && (
                    <>
                      <div 
                        className="fixed inset-0 z-20" 
                        onClick={() => setShowNotifications(false)}
                      />
                      <div className="absolute left-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-30 animate-in fade-in zoom-in duration-200 overflow-hidden">
                        <div className="p-4 border-b border-slate-50 flex items-center justify-between bg-rose-50/50">
                          <div className="flex items-center gap-2">
                            <AlertTriangle size={16} className="text-rose-600" />
                            <h4 className="font-black text-rose-900 text-sm">هشدارهای سیستم</h4>
                          </div>
                          <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full font-bold shadow-sm">
                            {debtAlerts.length} هشدار فعال
                          </span>
                        </div>
                        <div className="max-h-96 overflow-y-auto p-2 bg-white">
                          {debtAlerts.length > 0 ? (
                            <div className="space-y-1">
                              {debtAlerts.map(office => (
                                <div 
                                  key={office.id} 
                                  onClick={() => { setCurrentView('offices'); setShowNotifications(false); }}
                                  className="p-3 rounded-xl hover:bg-rose-50/30 transition-colors cursor-pointer border border-transparent hover:border-rose-100 group relative overflow-hidden"
                                >
                                  <div className="absolute right-0 top-0 bottom-0 w-1 bg-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold shrink-0 shadow-inner">
                                      {office.name[0]}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-black text-slate-800 truncate">{office.name}</p>
                                      <p className="text-[10px] text-rose-600 mt-1 font-bold flex items-center gap-1">
                                        <AlertTriangle size={10} />
                                        بدهی از سقف مجاز عبور کرد
                                      </p>
                                    </div>
                                    <div className="text-left">
                                      <p className="text-xs font-black text-rose-700" dir="ltr">
                                        {toEnglishDigits(office.balance.toLocaleString())}
                                      </p>
                                      <p className="text-[9px] text-slate-400 font-bold">AFN</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="py-12 text-center">
                              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                <Bell size={32} className="text-slate-200" />
                              </div>
                              <p className="text-xs text-slate-400 font-bold">هیچ اعلان یا هشداری وجود ندارد</p>
                            </div>
                          )}
                        </div>
                        {debtAlerts.length > 0 && (
                          <button 
                            onClick={() => { setCurrentView('offices'); setShowNotifications(false); }}
                            className="w-full p-3 text-center text-[10px] font-bold text-blue-600 hover:bg-blue-50 border-t border-slate-50 transition-colors flex items-center justify-center gap-2"
                          >
                            <span>مدیریت و تسویه حساب دفاتر</span>
                            <ChevronLeft size={14} />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
                <div className="h-8 w-px bg-slate-200 mx-2"></div>
                <div className="flex items-center space-x-reverse space-x-3 group">
                  <div className="text-left hidden sm:block">
                    <p className="text-sm font-bold text-slate-700">{loggedInUser.fullName}</p>
                    <p className="text-[10px] text-slate-400">@{loggedInUser.username}</p>
                  </div>
                  <div className="relative group">
                    {loggedInUser.avatar ? (
                      <img src={loggedInUser.avatar} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                        <UserIcon size={20} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </header>
        )}

        <div className="animate-in fade-in duration-500">
          {renderView()}
        </div>
      </main>

      {isSidebarOpen && (
        <>
          <div 
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-64 bg-slate-900 z-50 animate-in slide-in-from-right duration-300">
             <Sidebar 
                currentView={currentView} 
                setView={(v) => { setCurrentView(v); setIsSidebarOpen(false); }} 
                userRole={loggedInUser.role}
                onLogout={handleLogout}
                isCollapsed={false}
                onToggleCollapse={() => {}}
              />
          </div>
        </>
      )}
    </div>
  );
};

export default App;
