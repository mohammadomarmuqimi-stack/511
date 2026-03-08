
import React, { useMemo, useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Users, 
  CreditCard, 
  ArrowDownCircle,
  BarChart,
  Activity,
  Package,
  History,
  CheckCircle2,
  AlertTriangle,
  X,
  ChevronLeft,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Clock,
  Zap
} from 'lucide-react';
import { 
  BarChart as ReBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import StatsCard from '../components/StatsCard';
import { SystemData } from '../types';
import { toEnglishDigits } from '../utils/numberUtils';
import { formatDate } from '../utils/dateUtils';
import { getStore } from '../store';

interface DashboardProps {
  data: SystemData;
}

const Dashboard: React.FC<DashboardProps> = ({ data }) => {
  const store = getStore();
  const calendarSystem = store.calendarSystem || 'jalali';

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = data.transactions
      .filter(t => t.date === today)
      .reduce((acc, t) => acc + t.amount, 0);
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const yesterdaySales = data.transactions
      .filter(t => t.date === yesterdayStr)
      .reduce((acc, t) => acc + t.amount, 0);

    const salesGrowth = yesterdaySales === 0 ? 100 : Math.round(((todaySales - yesterdaySales) / yesterdaySales) * 100);
    
    const totalDebt = data.offices.reduce((acc, o) => acc + o.balance, 0);
    const totalRevenue = data.transactions.reduce((acc, t) => acc + t.amount, 0);
    const totalPayments = data.payments.reduce((acc, p) => acc + p.amount, 0);
    
    const debtAlerts = data.offices.filter(o => o.balance >= o.debtAlertThreshold && o.debtAlertThreshold > 0);

    return {
      todaySales,
      yesterdaySales,
      salesGrowth,
      totalDebt,
      totalRevenue,
      transactionCount: data.transactions.length,
      cashInHand: totalPayments,
      debtAlerts,
      recentActivityCount: data.activityLogs.length
    };
  }, [data]);

  const [salesFilter, setSalesFilter] = useState('۷ روز اخیر');

  const dailySalesData = useMemo(() => {
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    let startDate = new Date(now);
    let endDate = new Date(now);
    
    switch (salesFilter) {
      case '۷ روز اخیر': {
        const daysSinceSaturday = (now.getDay() + 1) % 7;
        startDate.setDate(now.getDate() - daysSinceSaturday);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
        break;
      }
      case '۳۰ روز اخیر':
        startDate.setDate(now.getDate() - 29);
        startDate.setHours(0, 0, 0, 0);
        break;
      case '۹۰ روز اخیر':
        startDate.setDate(now.getDate() - 89);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'همه':
        startDate = new Date(0);
        break;
    }

    const filtered = data.transactions.filter(t => {
      const tDate = new Date(t.date + 'T00:00:00');
      return tDate >= startDate && tDate <= endDate;
    });
    
    const grouped: Record<string, number> = {};
    filtered.forEach(t => {
      grouped[t.date] = (grouped[t.date] || 0) + t.amount;
    });

    if (salesFilter === 'همه') {
      return Object.entries(grouped)
        .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
        .map(([date, amount]) => ({
          date: formatDate(date, calendarSystem),
          amount
        }));
    }

    const result = [];
    const tempDate = new Date(startDate);
    
    while (tempDate <= endDate) {
      const year = tempDate.getFullYear();
      const month = String(tempDate.getMonth() + 1).padStart(2, '0');
      const day = String(tempDate.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      result.push({
        date: formatDate(dateStr, calendarSystem),
        amount: grouped[dateStr] || 0
      });
      tempDate.setDate(tempDate.getDate() + 1);
    }

    return result;
  }, [data.transactions, salesFilter, calendarSystem]);

  const serviceChartData = useMemo(() => {
    const serviceCounts: Record<string, number> = {};
    data.transactions.forEach(t => {
      serviceCounts[t.serviceName] = (serviceCounts[t.serviceName] || 0) + t.amount;
    });
    return Object.entries(serviceCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [data.transactions]);

  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    const hasSeenWelcome = sessionStorage.getItem('asoams_welcome_seen');
    if (!hasSeenWelcome) {
      setShowWelcome(true);
      sessionStorage.setItem('asoams_welcome_seen', 'true');
    }
  }, []);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-700">
      {/* Welcome Modal */}
      {showWelcome && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-lg p-8 shadow-2xl animate-in zoom-in duration-300 relative overflow-hidden border border-slate-100">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 opacity-50 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-50 rounded-full -ml-16 -mb-16 opacity-50 pointer-events-none"></div>
            
            <button 
              type="button"
              onClick={() => setShowWelcome(false)}
              className="absolute top-6 left-6 p-3 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-all z-50 cursor-pointer"
              aria-label="بستن"
            >
              <X size={24} />
            </button>

            <div className="relative text-center space-y-6">
              <div className="w-20 h-20 bg-blue-600 text-white rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-blue-200">
                <Zap size={40} fill="currentColor" />
              </div>
              
              <div>
                <h2 className="text-2xl font-black text-slate-800">خوش آمدید به پنل مدیریت</h2>
                <p className="text-slate-500 mt-2 font-medium">سیستم هوشمند مدیریت حسابات و فروشات آماده خدمت‌رسانی است.</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-6 space-y-4 text-right border border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400">وضعیت عملیاتی:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                    <span className="text-xs font-black text-emerald-600">سیستم آنلاین</span>
                  </div>
                </div>
                <div className="h-px bg-slate-200"></div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-700">فروش امروز:</span>
                    <span className="text-sm font-black text-slate-900">{toEnglishDigits(stats.todaySales.toLocaleString())} AFN</span>
                  </div>
                  {stats.debtAlerts.length > 0 && (
                    <div className="flex items-center justify-between text-rose-600">
                      <span className="text-sm font-bold">هشدارهای بدهی:</span>
                      <span className="text-sm font-black">{toEnglishDigits(stats.debtAlerts.length.toString())} مورد</span>
                    </div>
                  )}
                </div>
              </div>

              <button 
                onClick={() => setShowWelcome(false)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 transition-all flex items-center justify-center gap-2 group"
              >
                <span>شروع کار با سیستم</span>
                <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header & Quick Stats */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">پیشخوان مدیریت</h2>
          <p className="text-slate-500 mt-1 font-medium">خلاصه وضعیت فروشات و حسابات دفاتر در یک نگاه</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Activity size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase">فعالیت امروز</p>
              <p className="text-sm font-black text-slate-800">{toEnglishDigits(stats.recentActivityCount)} عملیات</p>
            </div>
          </div>

          <div className="bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <TrendingUp size={18} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase">رشد فروش</p>
              <div className="flex items-center gap-1">
                <p className={`text-sm font-black ${stats.salesGrowth >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {stats.salesGrowth >= 0 ? '+' : ''}{toEnglishDigits(stats.salesGrowth)}%
                </p>
                {stats.salesGrowth >= 0 ? <ArrowUpRight size={14} className="text-emerald-500" /> : <ArrowDownRight size={14} className="text-rose-500" />}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Stats Cards */}
        <StatsCard 
          title="فروش امروز"
          value={`${toEnglishDigits(stats.todaySales.toLocaleString())} AFN`}
          icon={<CreditCard />}
          color="emerald"
          trend={`${Math.abs(stats.salesGrowth)}%`}
          trendUp={stats.salesGrowth >= 0}
        />

        <StatsCard 
          title="بدهی کل دفاتر"
          value={`${toEnglishDigits(stats.totalDebt.toLocaleString())} AFN`}
          icon={<Users />}
          color="rose"
          trend={stats.debtAlerts.length > 0 ? `${stats.debtAlerts.length} هشدار` : undefined}
          trendUp={false}
        />

        <StatsCard 
          title="مجموع عواید"
          value={`${toEnglishDigits(stats.totalRevenue.toLocaleString())} AFN`}
          icon={<TrendingUp />}
          color="blue"
        />

        <StatsCard 
          title="تعداد کل فروشات"
          value={`${toEnglishDigits(stats.transactionCount.toString())} مورد`}
          icon={<Package />}
          color="amber"
        />

        {/* Sales Chart - Spans 3 columns on XL */}
        <div className="md:col-span-2 xl:col-span-3 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <BarChart size={24} className="text-blue-600" />
                <span>روند فروشات روزانه</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">نمودار تحلیلی مجموع فروش در بازه‌های زمانی مختلف</p>
            </div>
            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
              {['۷ روز اخیر', '۳۰ روز اخیر', 'همه'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSalesFilter(filter)}
                  className={`px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all ${salesFilter === filter ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>
          
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySalesData}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                  dy={10}
                  interval="preserveStartEnd"
                  minTickGap={30}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                />
                <Tooltip 
                  contentStyle={{ border: 'none', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px', textAlign: 'right' }}
                  formatter={(value: number) => [`${toEnglishDigits(value.toLocaleString())} AFN`, 'مبلغ فروش']}
                  labelFormatter={(label) => `تاریخ: ${label}`}
                />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorAmount)" 
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Service Breakdown - Spans 1 column */}
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-3">
            <Zap size={20} className="text-amber-500" />
            <span>خدمات برتر</span>
          </h3>
          <div className="space-y-5">
            {serviceChartData.map((item, index) => (
              <div key={item.name} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600">{item.name}</span>
                  <span className="text-[10px] font-black text-slate-400">{toEnglishDigits(item.value.toLocaleString())} AFN</span>
                </div>
                <div className="h-2 bg-slate-50 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-1000" 
                    style={{ 
                      width: `${(item.value / Math.max(...serviceChartData.map(d => d.value))) * 100}%`,
                      backgroundColor: COLORS[index % COLORS.length]
                    }}
                  ></div>
                </div>
              </div>
            ))}
            {serviceChartData.length === 0 && (
              <div className="py-10 text-center text-slate-300">
                <p className="text-xs font-bold">داده‌ای موجود نیست</p>
              </div>
            )}
          </div>
        </div>

        {/* Latest Transactions - Full width on mobile, 3 cols on XL */}
        <div className="md:col-span-2 xl:col-span-3 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
              <History size={24} className="text-emerald-600" />
              <span>آخرین فعالیت‌های مالی</span>
            </h3>
            <button className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-xl transition-colors">مشاهده همه</button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                  <th className="pb-4 pr-4">دریافت کننده</th>
                  <th className="pb-4">دفتر صادرکننده</th>
                  <th className="pb-4">نوع خدمت</th>
                  <th className="pb-4">تاریخ ثبت</th>
                  <th className="pb-4 pl-4 text-left">مبلغ (AFN)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.transactions.slice(-5).reverse().map((tx) => (
                  <tr key={tx.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center font-black text-xs group-hover:bg-white transition-colors">
                          {tx.recipientName[0]}
                        </div>
                        <span className="text-sm font-bold text-slate-800">{tx.recipientName}</span>
                      </div>
                    </td>
                    <td className="py-4 text-sm text-slate-500 font-medium">{tx.officeName}</td>
                    <td className="py-4">
                      <span className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold">{tx.serviceName}</span>
                    </td>
                    <td className="py-4 text-xs text-slate-400 font-mono" dir="ltr">{formatDate(tx.date, calendarSystem)}</td>
                    <td className="py-4 pl-4 text-left">
                      <span className="text-sm font-black text-slate-900">{toEnglishDigits(tx.amount.toLocaleString())}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.transactions.length === 0 && (
              <div className="py-20 text-center text-slate-300">
                <Package size={48} strokeWidth={1} className="mx-auto mb-4" />
                <p className="font-bold">هیچ تراکنشی ثبت نشده است</p>
              </div>
            )}
          </div>
        </div>

        {/* System Logs / Alerts - 1 col */}
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col">
          <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-3">
            <AlertTriangle size={20} className="text-rose-500" />
            <span>هشدارهای سیستمی</span>
          </h3>
          <div className="flex-1 space-y-4">
            {stats.debtAlerts.slice(0, 4).map(office => (
              <div key={office.id} className="p-4 bg-rose-50/50 border border-rose-100 rounded-2xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-rose-900">{office.name}</span>
                  <span className="text-[10px] font-bold text-rose-600 bg-white px-2 py-0.5 rounded-md shadow-sm">بدهی بالا</span>
                </div>
                <div className="flex justify-between items-end">
                  <p className="text-[10px] text-rose-700/70 font-medium">مبلغ بدهی فعلی:</p>
                  <p className="text-sm font-black text-rose-600">{toEnglishDigits(office.balance.toLocaleString())} AFN</p>
                </div>
              </div>
            ))}
            {stats.debtAlerts.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full py-10 text-slate-300">
                <CheckCircle2 size={40} strokeWidth={1} className="mb-3 text-emerald-400 opacity-50" />
                <p className="text-xs font-bold">وضعیت تمام دفاتر عادی است</p>
              </div>
            )}
          </div>
          {stats.debtAlerts.length > 4 && (
            <button className="mt-4 w-full py-2 text-[10px] font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors">
              مشاهده {stats.debtAlerts.length - 4} هشدار دیگر
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

