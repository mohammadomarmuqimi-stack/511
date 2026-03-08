
import React, { useState, useMemo } from 'react';
import { 
  FileText, Download, Printer, Filter, PieChart, Table as TableIcon, 
  Calendar, Search, User, TrendingUp, ArrowUpRight, ArrowDownRight,
  BarChart3, Clock, X
} from 'lucide-react';
import { SystemData, Transaction, Payment } from '../types';
import { toEnglishDigits } from '../utils/numberUtils';
import { formatDate } from '../utils/dateUtils';
import { getStore } from '../store';
import JalaliDateInput from '../components/JalaliDateInput';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Cell, PieChart as RePieChart, Pie, Legend
} from 'recharts';

import * as XLSX from 'xlsx';

interface ReportsProps {
  data: SystemData;
}

const Reports: React.FC<ReportsProps> = ({ data }) => {
  const store = getStore();
  const calendarSystem = store.calendarSystem || 'jalali';

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedOfficeId, setSelectedOfficeId] = useState('');
  const [filterAmount, setFilterAmount] = useState('');
  const [filterId, setFilterId] = useState('');
  const [activeTab, setActiveTab] = useState<'transactions' | 'activity' | 'charts'>('charts');
  const [aggregationType, setAggregationType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<'date' | 'officeName' | 'recipientName' | 'amount'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Predefined Date Ranges
  const setQuickRange = (range: 'today' | 'week' | 'month') => {
    const now = new Date();
    let start = new Date();
    
    if (range === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (range === 'week') {
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
    } else if (range === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(now.toISOString().split('T')[0]);
  };

  const filteredTransactions = useMemo(() => {
    return data.transactions.filter(t => {
      const txDate = new Date(t.date);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;
      
      if (start && txDate < start) return false;
      if (end && txDate > end) return false;
      if (selectedOfficeId && t.officeId !== selectedOfficeId) return false;
      if (filterAmount && !t.amount.toString().includes(filterAmount)) return false;
      if (filterId && !t.id.toLowerCase().includes(filterId.toLowerCase())) return false;
      
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        return (
          t.recipientName.toLowerCase().includes(search) ||
          t.officeName.toLowerCase().includes(search) ||
          t.serviceName.toLowerCase().includes(search) ||
          t.id.toLowerCase().includes(search)
        );
      }
      return true;
    }).sort((a, b) => {
      const direction = sortDirection === 'asc' ? 1 : -1;
      
      if (sortKey === 'amount') {
        return (a.amount - b.amount) * direction;
      }
      
      if (sortKey === 'date') {
        return a.date.localeCompare(b.date) * direction;
      }
      
      const valA = a[sortKey].toLowerCase();
      const valB = b[sortKey].toLowerCase();
      return valA.localeCompare(valB) * direction;
    });
  }, [data.transactions, startDate, endDate, selectedOfficeId, filterAmount, filterId, searchTerm, sortKey, sortDirection]);

  const filteredPayments = useMemo(() => {
    return data.payments.filter(p => {
      const pDate = new Date(p.date);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;
      
      if (start && pDate < start) return false;
      if (end && pDate > end) return false;
      if (selectedOfficeId && p.officeId !== selectedOfficeId) return false;
      
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        return (
          p.officeName.toLowerCase().includes(search) ||
          (p.description && p.description.toLowerCase().includes(search)) ||
          p.id.toLowerCase().includes(search)
        );
      }
      return true;
    });
  }, [data.payments, startDate, endDate, selectedOfficeId, searchTerm]);

  const filteredLogs = useMemo(() => {
    return data.activityLogs.filter(log => {
      const logDate = new Date(log.timestamp);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;
      
      if (start && logDate < start) return false;
      if (end && logDate > end) return false;
      // If an office is selected, we might want to filter logs related to that office
      // But ActivityLog doesn't have officeId directly. We could check details if needed.
      return true;
    });
  }, [data.activityLogs, startDate, endDate]);

  const selectedOffice = useMemo(() => {
    return data.offices.find(o => o.id === selectedOfficeId);
  }, [data.offices, selectedOfficeId]);

  // Chart Data Preparation
  const chartData = useMemo(() => {
    const aggregated: { [key: string]: { sales: number, payments: number } } = {};
    
    const getGroupKey = (dateStr: string) => {
      const d = new Date(dateStr);
      if (aggregationType === 'daily') return dateStr;
      if (aggregationType === 'weekly') {
        const firstDay = new Date(d.setDate(d.getDate() - d.getDay()));
        return firstDay.toISOString().split('T')[0];
      }
      if (aggregationType === 'monthly') {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      }
      return dateStr;
    };

    filteredTransactions.forEach(t => {
      const key = getGroupKey(t.date);
      if (!aggregated[key]) aggregated[key] = { sales: 0, payments: 0 };
      aggregated[key].sales += t.amount;
    });

    filteredPayments.forEach(p => {
      const key = getGroupKey(p.date);
      if (!aggregated[key]) aggregated[key] = { sales: 0, payments: 0 };
      aggregated[key].payments += p.amount;
    });

    return Object.entries(aggregated)
      .map(([date, values]) => ({
        date,
        ...values
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredTransactions, filteredPayments, aggregationType]);

  const officeBreakdown = useMemo(() => {
    const breakdown: { [key: string]: number } = {};
    filteredTransactions.forEach(t => {
      breakdown[t.officeName] = (breakdown[t.officeName] || 0) + t.amount;
    });
    return Object.entries(breakdown)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredTransactions]);

  const exportToExcel = () => {
    if (typeof XLSX === 'undefined') {
      alert('کتابخانه اکسل در دسترس نیست.');
      return;
    }
    const wb = XLSX.utils.book_new();
    
    // Process transactions for export
    const txExport = filteredTransactions.map(t => ({
      'شناسه': t.id.slice(0, 8),
      'تاریخ': t.date,
      'نام دفتر': t.officeName,
      'نوع خدمت': t.serviceName,
      'دریافت کننده': t.recipientName,
      'مبلغ (AFN)': t.amount,
      'توضیحات': t.description
    }));

    const txWs = XLSX.utils.json_to_sheet(txExport);
    XLSX.utils.book_append_sheet(wb, txWs, "تراکنش‌ها");
    
    const payExport = filteredPayments.map(p => ({
      'شناسه': p.id.slice(0, 8),
      'تاریخ': p.date,
      'نام دفتر': p.officeName,
      'مبلغ (AFN)': p.amount,
      'توضیحات': p.description
    }));
    const payWs = XLSX.utils.json_to_sheet(payExport);
    XLSX.utils.book_append_sheet(wb, payWs, "پرداختی‌ها");
    
    XLSX.writeFile(wb, `ASOAMS_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleProfessionalPrint = () => {
    const windowUrl = 'about:blank';
    const uniqueName = new Date().getTime();
    const windowName = 'PrintReport' + uniqueName;
    const printWindow = window.open(windowUrl, windowName, 'left=0,top=0,width=1000,height=1000');

    const totalSales = filteredTransactions.reduce((acc, t) => acc + t.amount, 0);
    const totalPayments = filteredPayments.reduce((acc, p) => acc + p.amount, 0);

    if (printWindow) {
      printWindow.document.write(`
        <html dir="rtl" lang="fa">
          <head>
            <title>گزارش جامع سیستم - ASOAMS</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700&display=swap');
              body { font-family: 'Vazirmatn', 'Tahoma', sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
              .header { border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
              .header h1 { margin: 0; font-size: 24px; color: #0f172a; }
              .stats-grid { display: grid; grid-template-cols: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
              .stat-item { background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 12px; text-align: center; }
              .stat-label { font-size: 12px; color: #64748b; font-weight: bold; margin-bottom: 5px; }
              .stat-value { font-size: 18px; font-weight: 800; color: #1e293b; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 11px; }
              th { background: #f1f5f9; color: #475569; text-align: right; padding: 10px; border: 1px solid #e2e8f0; }
              td { padding: 8px; border: 1px solid #e2e8f0; }
              .section-title { border-right: 4px solid #3b82f6; padding-right: 10px; margin: 30px 0 15px; font-size: 16px; font-weight: bold; }
              .footer { margin-top: 50px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px; }
              @media print { .no-print { display: none; } }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <h1>گزارش فروش و حسابات</h1>
                <p>${data.companyName}</p>
                ${selectedOffice ? `<p style="font-weight: bold; color: #3b82f6;">دفتر: ${selectedOffice.name}</p>` : ''}
              </div>
              <div>
                <p>تاریخ گزارش: ${toEnglishDigits(formatDate(new Date().toISOString().split('T')[0], calendarSystem))}</p>
                <p>بازه زمانی: ${startDate ? formatDate(startDate, calendarSystem) : 'ابتدا'} الی ${endDate ? formatDate(endDate, calendarSystem) : 'امروز'}</p>
              </div>
            </div>

            <div class="stats-grid">
              <div class="stat-item">
                <div class="stat-label">مجموع فروش در بازه</div>
                <div class="stat-value">${toEnglishDigits(totalSales.toLocaleString())} AFN</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">مجموع دریافتی در بازه</div>
                <div class="stat-value" style="color: #10b981">${toEnglishDigits(totalPayments.toLocaleString())} AFN</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">تراز مالی بازه</div>
                <div class="stat-value" style="color: ${totalSales - totalPayments > 0 ? '#e11d48' : '#10b981'}">
                  ${toEnglishDigits((totalSales - totalPayments).toLocaleString())} AFN
                </div>
              </div>
            </div>

            ${officeBreakdown.length > 0 && !selectedOffice ? `
              <div class="section-title">تفکیک فروش دفاتر برتر</div>
              <table>
                <thead>
                  <tr>
                    <th>نام دفتر</th>
                    <th>مبلغ کل فروش (AFN)</th>
                    <th>درصد از کل</th>
                  </tr>
                </thead>
                <tbody>
                  ${officeBreakdown.map(o => `
                    <tr>
                      <td>${o.name}</td>
                      <td>${toEnglishDigits(o.value.toLocaleString())}</td>
                      <td>${toEnglishDigits(((o.value / totalSales) * 100).toFixed(1))}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : ''}

            <div class="section-title">لیست تراکنش‌ها</div>
            <table>
              <thead>
                <tr>
                  <th>تاریخ</th>
                  <th>دفتر همکار</th>
                  <th>نوع خدمت</th>
                  <th>دریافت کننده</th>
                  <th style="text-align: left">مبلغ (AFN)</th>
                </tr>
              </thead>
              <tbody>
                ${filteredTransactions.map(t => `
                  <tr>
                    <td>${t.date}</td>
                    <td>${t.officeName}</td>
                    <td>${t.serviceName}</td>
                    <td>${t.recipientName}</td>
                    <td style="text-align: left; font-weight: bold;">${toEnglishDigits(t.amount.toLocaleString())}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="footer">
              <p>این گزارش توسط سیستم مدیریت حسابات ASOAMS به صورت خودکار تولید شده است.</p>
            </div>
            <script>window.print();</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800">گزارشات هوشمند</h2>
          <p className="text-slate-500">تحلیل عمیق فروشات، بدهی‌ها و خروجی‌های رسمی</p>
        </div>
        <div className="flex items-center space-x-reverse space-x-3">
          <button 
            onClick={handleProfessionalPrint}
            className="bg-slate-900 hover:bg-black text-white px-6 py-2.5 rounded-xl flex items-center space-x-reverse space-x-2 shadow-xl shadow-slate-900/20 transition-all font-bold"
          >
            <Printer size={20} />
            <span>چاپ گزارش حرفه‌ای</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Compact Two-Line Filter Section */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-50 pb-3">
            <div className="flex items-center gap-2 text-slate-800 font-black text-sm">
              <Filter size={18} className="text-blue-500" />
              <span>فیلتر گزارش</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button 
                onClick={() => setQuickRange('month')} 
                className="px-3 py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 text-[10px] font-bold rounded-lg border border-slate-200 transition-all active:scale-95"
              >
                ماه
              </button>
              <button 
                onClick={() => setQuickRange('week')} 
                className="px-3 py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 text-[10px] font-bold rounded-lg border border-slate-200 transition-all active:scale-95"
              >
                هفته
              </button>
              <button 
                onClick={() => setQuickRange('today')} 
                className="px-3 py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 text-[10px] font-bold rounded-lg border border-slate-200 transition-all active:scale-95"
              >
                امروز
              </button>
              <div className="w-px h-4 bg-slate-200 mx-1"></div>
              <button 
                onClick={() => { 
                  setStartDate(''); 
                  setEndDate(''); 
                  setSelectedOfficeId(''); 
                  setFilterAmount('');
                  setFilterId('');
                }}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold rounded-lg border border-rose-100 transition-all active:scale-95 flex items-center gap-1"
              >
                <X size={12} />
                <span>پاکسازی</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
              <input
                type="text"
                placeholder="جستجو..."
                className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-4 focus:ring-blue-100 transition-all text-xs"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
              <select 
                className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-4 focus:ring-blue-100 transition-all appearance-none text-xs"
                value={selectedOfficeId}
                onChange={(e) => setSelectedOfficeId(e.target.value)}
              >
                <option value="">همه دفاتر</option>
                {data.offices.map(o => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>

            <JalaliDateInput
              value={startDate}
              onChange={setStartDate}
              placeholder="از تاریخ..."
              className="text-xs"
            />

            <JalaliDateInput
              value={endDate}
              onChange={setEndDate}
              placeholder="تا تاریخ..."
              className="text-xs"
            />
          </div>
        </div>

        {/* Summary Cards */}
        <div className={`grid grid-cols-1 ${selectedOffice ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-4`}>
          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <TrendingUp size={20} />
                </div>
                <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg flex items-center">
                  <ArrowUpRight size={12} className="ml-1" />
                  فروش
                </span>
              </div>
              <p className="text-xs font-bold text-slate-400">مجموع فروشات</p>
              <h3 className="text-xl font-black text-slate-800 mt-1">
                {toEnglishDigits(filteredTransactions.reduce((acc, t) => acc + t.amount, 0).toLocaleString())} <span className="text-[10px]">AFN</span>
              </h3>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <Download size={20} />
                </div>
                <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded-lg flex items-center">
                  <ArrowDownRight size={12} className="ml-1" />
                  دریافتی
                </span>
              </div>
              <p className="text-xs font-bold text-slate-400">مجموع دریافتی‌ها</p>
              <h3 className="text-xl font-black text-slate-800 mt-1">
                {toEnglishDigits(filteredPayments.reduce((acc, p) => acc + p.amount, 0).toLocaleString())} <span className="text-[10px]">AFN</span>
              </h3>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                  <Clock size={20} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">
                  باقی‌مانده
                </span>
              </div>
              <p className="text-xs font-bold text-slate-400">تراز مالی بازه</p>
              <h3 className="text-xl font-black text-rose-600 mt-1">
                {toEnglishDigits((filteredTransactions.reduce((acc, t) => acc + t.amount, 0) - filteredPayments.reduce((acc, p) => acc + p.amount, 0)).toLocaleString())} <span className="text-[10px]">AFN</span>
              </h3>
            </div>

            {selectedOffice && (
              <div className="bg-blue-600 p-5 rounded-3xl border border-blue-500 shadow-lg shadow-blue-200 text-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 bg-white/20 text-white rounded-xl">
                    <User size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-white bg-white/10 px-2 py-1 rounded-lg">
                    حساب کل
                  </span>
                </div>
                <p className="text-xs font-bold text-blue-100">باقیمانده کل دفتر</p>
                <h3 className="text-xl font-black mt-1">
                  {toEnglishDigits(selectedOffice.balance.toLocaleString())} <span className="text-[10px]">AFN</span>
                </h3>
              </div>
            )}
          </div>

          {/* Tabs and Content */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center space-x-reverse space-x-6">
                <button 
                  onClick={() => setActiveTab('charts')}
                  className={`flex items-center space-x-reverse space-x-2 pb-2 border-b-2 transition-all font-black text-sm ${
                    activeTab === 'charts' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400'
                  }`}
                >
                  <BarChart3 size={18} />
                  <span>نمودارها و تحلیل</span>
                </button>
                <button 
                  onClick={() => setActiveTab('transactions')}
                  className={`flex items-center space-x-reverse space-x-2 pb-2 border-b-2 transition-all font-black text-sm ${
                    activeTab === 'transactions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400'
                  }`}
                >
                  <TableIcon size={18} />
                  <span>لیست تراکنش‌ها</span>
                </button>
                <button 
                  onClick={() => setActiveTab('activity')}
                  className={`flex items-center space-x-reverse space-x-2 pb-2 border-b-2 transition-all font-black text-sm ${
                    activeTab === 'activity' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400'
                  }`}
                >
                  <User size={18} />
                  <span>فعالیت کاربران</span>
                </button>
              </div>
              
              <div className="flex items-center space-x-reverse space-x-2">
                {(activeTab === 'transactions' || activeTab === 'charts') && (
                  <button onClick={exportToExcel} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="خروجی اکسل">
                    <Download size={20} />
                  </button>
                )}
              </div>
            </div>

            <div className="p-6">
              {activeTab === 'charts' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Sales vs Payments Chart */}
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="flex items-center justify-between mb-6">
                        <h5 className="font-bold text-slate-700 flex items-center space-x-reverse space-x-2">
                          <TrendingUp size={16} className="text-blue-500" />
                          <span>روند فروش و دریافتی</span>
                        </h5>
                        <div className="flex bg-white p-1 rounded-xl border border-slate-200">
                          <button 
                            onClick={() => setAggregationType('daily')}
                            className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all ${aggregationType === 'daily' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                          >روزانه</button>
                          <button 
                            onClick={() => setAggregationType('weekly')}
                            className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all ${aggregationType === 'weekly' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                          >هفتگی</button>
                          <button 
                            onClick={() => setAggregationType('monthly')}
                            className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all ${aggregationType === 'monthly' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                          >ماهانه</button>
                        </div>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis 
                              dataKey="date" 
                              tick={{ fontSize: 10, fill: '#64748b' }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis 
                              tick={{ fontSize: 10, fill: '#64748b' }}
                              axisLine={false}
                              tickLine={false}
                              tickFormatter={(value) => value.toLocaleString()}
                            />
                            <Tooltip 
                              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', direction: 'rtl' }}
                              labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
                              formatter={(value: number) => [toEnglishDigits(value.toLocaleString()) + ' AFN', '']}
                            />
                            <Legend verticalAlign="top" height={36} iconType="circle" />
                            <Line name="فروش" type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                            <Line name="دریافتی" type="monotone" dataKey="payments" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Office Breakdown Chart */}
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <h5 className="font-bold text-slate-700 mb-6 flex items-center space-x-reverse space-x-2">
                        <PieChart size={16} className="text-emerald-500" />
                        <span>فروش به تفکیک دفاتر (Top 5)</span>
                      </h5>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RePieChart>
                            <Pie
                              data={officeBreakdown}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {officeBreakdown.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            />
                            <Legend />
                          </RePieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Summary Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">آنالیز کلی</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-white rounded-2xl border border-slate-100">
                          <span className="text-sm text-slate-500">تعداد کل تراکنش‌ها:</span>
                          <span className="font-black text-slate-800">{filteredTransactions.length} مورد</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-2xl border border-slate-100">
                          <span className="text-sm text-slate-500">میانگین ارزش تراکنش:</span>
                          <span className="font-black text-blue-600">
                            {filteredTransactions.length > 0 
                              ? toEnglishDigits(Math.round(filteredTransactions.reduce((acc, t) => acc + t.amount, 0) / filteredTransactions.length).toLocaleString()) 
                              : 0} AFN
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">وضعیت دفاتر</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-white rounded-2xl border border-slate-100">
                          <span className="text-sm text-slate-500">دفاتر فعال در بازه:</span>
                          <span className="font-black text-slate-800">{new Set(filteredTransactions.map(t => t.officeId)).size} دفتر</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded-2xl border border-slate-100">
                          <span className="text-sm text-slate-500">بدهی کل دفاتر:</span>
                          <span className="font-black text-rose-600">{toEnglishDigits(data.offices.reduce((acc, o) => acc + o.balance, 0).toLocaleString())} AFN</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'transactions' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-right">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                        <th 
                          className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                          onClick={() => {
                            if (sortKey === 'date') setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
                            else { setSortKey('date'); setSortDirection('desc'); }
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span>تاریخ</span>
                            {sortKey === 'date' && (sortDirection === 'asc' ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />)}
                          </div>
                        </th>
                        <th 
                          className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                          onClick={() => {
                            if (sortKey === 'officeName') setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
                            else { setSortKey('officeName'); setSortDirection('asc'); }
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span>دفتر</span>
                            {sortKey === 'officeName' && (sortDirection === 'asc' ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />)}
                          </div>
                        </th>
                        <th className="px-4 py-3">خدمت</th>
                        <th 
                          className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                          onClick={() => {
                            if (sortKey === 'recipientName') setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
                            else { setSortKey('recipientName'); setSortDirection('asc'); }
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span>دریافت کننده</span>
                            {sortKey === 'recipientName' && (sortDirection === 'asc' ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />)}
                          </div>
                        </th>
                        <th 
                          className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                          onClick={() => {
                            if (sortKey === 'amount') setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
                            else { setSortKey('amount'); setSortDirection('desc'); }
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span>مبلغ</span>
                            {sortKey === 'amount' && (sortDirection === 'asc' ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />)}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 text-xs text-slate-500 font-mono">{formatDate(t.date, calendarSystem)}</td>
                          <td className="px-4 py-3 font-bold text-slate-700 text-sm">{t.officeName}</td>
                          <td className="px-4 py-3 text-sm text-slate-600">{t.serviceName}</td>
                          <td className="px-4 py-3 text-sm text-slate-500">{t.recipientName}</td>
                          <td className="px-4 py-3 font-black text-slate-800 text-sm">{toEnglishDigits(t.amount.toLocaleString())}</td>
                        </tr>
                      ))}
                      {filteredTransactions.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-slate-400">تراکنشی یافت نشد.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'activity' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-right">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                        <th className="px-4 py-3">کاربر</th>
                        <th className="px-4 py-3">عملیات</th>
                        <th className="px-4 py-3">جزئیات</th>
                        <th className="px-4 py-3">زمان</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center space-x-reverse space-x-2">
                              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[10px]">
                                {log.userName.charAt(0)}
                              </div>
                              <span className="font-bold text-slate-700 text-sm">{log.userName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black">
                              {log.action}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">{log.details}</td>
                          <td className="px-4 py-3 text-[10px] text-slate-400 font-mono" dir="ltr">
                            {formatDate(log.timestamp, calendarSystem)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
  );
};

export default Reports;


