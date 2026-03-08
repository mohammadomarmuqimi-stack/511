
import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Building, 
  Download, 
  Upload, 
  Save, 
  Database, 
  ShieldCheck, 
  Trash2, 
  Key, 
  UserPlus, 
  Users as UsersIcon,
  RefreshCcw,
  AlertTriangle,
  ChevronLeft,
  CheckCircle2,
  FileSpreadsheet,
  Palette,
  Type,
  Moon,
  Sun,
  Image as ImageIcon,
  Calendar
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { SystemData, User } from '../types';
import { updateSettings, getStore, saveStore, addUser, deleteUser, updateUser } from '../store';

interface SettingsProps {
  data: SystemData;
  onRefresh: () => void;
}

type SettingsTab = 'profile' | 'appearance' | 'backup' | 'security' | 'services';

const Settings: React.FC<SettingsProps> = ({ data, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [formData, setFormData] = useState({
    companyName: data.companyName,
    currency: data.currency,
    adminPin: data.adminPin || '1234',
    theme: data.theme || 'blue',
    fontFamily: data.fontFamily || 'Inter',
    fontSize: data.fontSize || 'medium',
    fontSizeAdjustment: data.fontSizeAdjustment || 0,
    calendarSystem: data.calendarSystem || 'jalali',
    darkMode: data.darkMode || false,
    themeMode: data.themeMode || 'system'
  });
  
  const [newUser, setNewUser] = useState({ username: '', password: '', fullName: '', role: 'staff' as 'staff' | 'admin' });
  const [newGlobalService, setNewGlobalService] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
    onRefresh();
    setSaveStatus('تنظیمات با موفقیت ذخیره شد.');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const handleBackup = () => {
    try {
      setIsProcessing(true);
      const storeData = getStore();
      const jsonString = JSON.stringify(storeData, null, 2);
      
      // Use a robust Blob approach with UTF-8 BOM for Persian characters support
      const blob = new Blob(["\ufeff", jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      
      const fileName = `ASOAMS_Backup_${new Date().toISOString().split('T')[0]}.json`;

      const linkElement = document.createElement('a');
      linkElement.href = url;
      linkElement.download = fileName;
      
      document.body.appendChild(linkElement);
      linkElement.click();
      
      // Cleanup
      setTimeout(() => {
        document.body.removeChild(linkElement);
        URL.revokeObjectURL(url);
        setIsProcessing(false);
        setSaveStatus('نسخه پشتیبان با موفقیت دانلود شد.');
        setTimeout(() => setSaveStatus(null), 3000);
      }, 100);
    } catch (error) {
      setIsProcessing(false);
      console.error('Backup Error:', error);
      alert('خطا در تهیه نسخه پشتیبان. لطفاً دوباره تلاش کنید.');
    }
  };

  const handleExcelExport = () => {
    try {
      setIsProcessing(true);
      const storeData = getStore();
      
      // Create a new workbook
      const wb = XLSX.utils.book_new();
      
      // 1. Offices Sheet
      const officesData = storeData.offices.map(o => ({
        'شناسه': o.id,
        'نام دفتر': o.name,
        'شماره تماس': o.phone,
        'آدرس': o.address,
        'مانده حساب': o.balance,
        'تاریخ ایجاد': new Date(o.createdAt).toLocaleString('fa-IR')
      }));
      const wsOffices = XLSX.utils.json_to_sheet(officesData);
      XLSX.utils.book_append_sheet(wb, wsOffices, "دفاتر");
      
      // 2. Transactions Sheet
      const transactionsData = storeData.transactions.map(t => ({
        'شناسه': t.id,
        'نام مشتری': t.recipientName,
        'نام دفتر': t.officeName,
        'نوع خدمت': t.serviceName,
        'مبلغ': t.amount,
        'تاریخ': t.date,
        'توضیحات': t.description
      }));
      const wsTransactions = XLSX.utils.json_to_sheet(transactionsData);
      XLSX.utils.book_append_sheet(wb, wsTransactions, "تراکنش‌ها");
      
      // 3. Payments Sheet
      const paymentsData = storeData.payments.map(p => ({
        'شناسه': p.id,
        'نام دفتر': p.officeName,
        'مبلغ': p.amount,
        'تاریخ': p.date,
        'توضیحات': p.description
      }));
      const wsPayments = XLSX.utils.json_to_sheet(paymentsData);
      XLSX.utils.book_append_sheet(wb, wsPayments, "پرداخت‌ها");
      
      // Generate Excel file and trigger download
      const fileName = `ASOAMS_Excel_Backup_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
      
      setIsProcessing(false);
      setSaveStatus('فایل اکسل با موفقیت ایجاد شد.');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (error) {
      setIsProcessing(false);
      console.error('Excel Export Error:', error);
      alert('خطا در ایجاد فایل اکسل.');
    }
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('توجه: با بازیابی این فایل، تمام اطلاعات فعلی سیستم (تراکنش‌ها، دفاتر و کاربران) حذف و با اطلاعات جدید جایگزین می‌شود. آیا ادامه می‌دهید؟')) {
      e.target.value = ''; 
      return;
    }

    setIsProcessing(true);
    const fileReader = new FileReader();
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');

    fileReader.onload = (event) => {
      const result = event.target?.result;
      if (!result) {
        setIsProcessing(false);
        return;
      }

      try {
        let parsedData: any = {};

        if (isExcel) {
          const data = new Uint8Array(result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          
          const getSheetData = (sheetName: string) => {
            const sheet = workbook.Sheets[sheetName];
            return sheet ? XLSX.utils.sheet_to_json(sheet) : [];
          };

          const officesRaw = getSheetData("دفاتر");
          const transactionsRaw = getSheetData("تراکنش‌ها");
          const paymentsRaw = getSheetData("پرداخت‌ها");

          parsedData.offices = officesRaw.map((o: any) => ({
            id: String(o['شناسه'] || Math.random().toString(36).substr(2, 9)),
            name: String(o['نام دفتر'] || ''),
            phone: String(o['شماره تماس'] || ''),
            address: String(o['آدرس'] || ''),
            balance: Number(o['مانده حساب']) || 0,
            createdAt: String(o['تاریخ ایجاد'] || new Date().toISOString()),
            services: []
          }));

          parsedData.transactions = transactionsRaw.map((t: any) => {
            const office = parsedData.offices.find((o: any) => o.name === t['نام دفتر']);
            return {
              id: String(t['شناسه'] || Math.random().toString(36).substr(2, 9)),
              recipientName: String(t['نام مشتری'] || ''),
              officeName: String(t['نام دفتر'] || ''),
              officeId: office ? office.id : '',
              serviceName: String(t['نوع خدمت'] || t['نوع خدمات'] || ''),
              amount: Number(t['مبلغ']) || 0,
              date: String(t['تاریخ'] || ''),
              description: String(t['توضیحات'] || '')
            };
          });

          parsedData.payments = paymentsRaw.map((p: any) => {
            const office = parsedData.offices.find((o: any) => o.name === p['نام دفتر']);
            return {
              id: String(p['شناسه'] || Math.random().toString(36).substr(2, 9)),
              officeName: String(p['نام دفتر'] || ''),
              officeId: office ? office.id : '',
              amount: Number(p['مبلغ']) || 0,
              date: String(p['تاریخ'] || ''),
              description: String(p['توضیحات'] || '')
            };
          });
        } else {
          parsedData = JSON.parse(result as string);
        }
        
        if (parsedData && (Array.isArray(parsedData.offices) || Array.isArray(parsedData.transactions))) {
          const currentStore = getStore();
          
          if (Array.isArray(parsedData.transactions)) {
            parsedData.transactions = parsedData.transactions.map((tx: any) => ({
              ...tx,
              serviceName: tx.serviceName || tx.serviceType || 'نامشخص'
            }));
          }

          const mergedData: SystemData = {
            ...currentStore,
            ...parsedData,
            offices: Array.isArray(parsedData.offices) ? parsedData.offices : currentStore.offices,
            transactions: Array.isArray(parsedData.transactions) ? parsedData.transactions : currentStore.transactions,
            payments: Array.isArray(parsedData.payments) ? parsedData.payments : currentStore.payments,
            users: Array.isArray(parsedData.users) ? parsedData.users : currentStore.users,
            companyName: parsedData.companyName || currentStore.companyName,
            currency: parsedData.currency || currentStore.currency,
            adminPin: parsedData.adminPin || currentStore.adminPin,
          };

          saveStore(mergedData);
          setIsProcessing(false);
          alert('اطلاعات با موفقیت بازیابی شد. برنامه برای اعمال تغییرات مجدداً بارگذاری می‌شود.');
          window.location.reload();
        } else {
          setIsProcessing(false);
          alert('فایل انتخاب شده ساختار استانداردی ندارد یا نسخه آن بسیار قدیمی است.');
        }
      } catch (err) {
        setIsProcessing(false);
        console.error('Restore Error:', err);
        alert('خطا در بازیابی اطلاعات! فایل ممکن است آسیب دیده باشد یا فرمت آن صحیح نباشد.');
      }
      e.target.value = '';
    };
    
    fileReader.onerror = () => {
      setIsProcessing(false);
      alert('خطا در خواندن فایل از حافظه دستگاه.');
      e.target.value = '';
    };

    if (isExcel) {
      fileReader.readAsArrayBuffer(file);
    } else {
      fileReader.readAsText(file);
    }
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.username || !newUser.fullName || !newUser.password) return alert('تمام فیلدها را پر کنید.');
    addUser(newUser);
    setNewUser({ username: '', password: '', fullName: '', role: 'staff' });
    onRefresh();
  };

  const handleDeleteUser = (id: string) => {
    if (confirm('آیا از حذف این کاربر مطمئن هستید؟')) {
      deleteUser(id);
      onRefresh();
    }
  };

  const handleClearData = () => {
    if (confirm('هشدار جدی: آیا مطمئن هستید که می‌خواهید تمام تراکنش‌ها و پرداخت‌ها را حذف کنید؟ مانده حساب تمام دفاتر صفر خواهد شد. این عمل غیرقابل بازگشت است.')) {
      const store = getStore();
      store.transactions = [];
      store.payments = [];
      store.offices.forEach(o => o.balance = 0);
      saveStore(store);
      onRefresh();
      alert('دیتابیس تراکنش‌ها با موفقیت پاکسازی شد.');
    }
  };

  const handleAddGlobalService = () => {
    if (!newGlobalService.trim()) return;
    const store = getStore();
    const services = store.globalServices || [];
    if (services.includes(newGlobalService.trim())) return alert('این خدمت قبلاً تعریف شده است.');
    
    store.globalServices = [...services, newGlobalService.trim()];
    saveStore(store);
    setNewGlobalService('');
    onRefresh();
  };

  const handleDeleteGlobalService = (service: string) => {
    if (confirm(`آیا از حذف خدمت "${service}" مطمئن هستید؟`)) {
      const store = getStore();
      store.globalServices = (store.globalServices || []).filter(s => s !== service);
      saveStore(store);
      onRefresh();
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const store = getStore();
        store.logo = reader.result as string;
        saveStore(store);
        onRefresh();
        setSaveStatus('لوگوی شرکت با موفقیت بروزرسانی شد.');
        setTimeout(() => setSaveStatus(null), 3000);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUserLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, userId: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateUser(userId, { avatar: reader.result as string });
        onRefresh();
        setSaveStatus('تصویر کاربر با موفقیت بروزرسانی شد.');
        setTimeout(() => setSaveStatus(null), 3000);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-reverse space-x-3">
          <div className="p-3 bg-slate-800 text-white rounded-2xl shadow-lg">
            <SettingsIcon size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800">تنظیمات پیشرفته</h2>
            <p className="text-slate-400 text-sm">مدیریت زیرساخت، امنیت و بکاپ سیستم</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-sm space-y-1">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${activeTab === 'profile' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <div className="flex items-center space-x-reverse space-x-3">
              <Building size={18} />
              <span className="font-bold">پروفایل سیستم</span>
            </div>
            {activeTab === 'profile' && <ChevronLeft size={16} />}
          </button>
          
          <button 
            onClick={() => setActiveTab('appearance')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${activeTab === 'appearance' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <div className="flex items-center space-x-reverse space-x-3">
              <Palette size={18} />
              <span className="font-bold">ظاهر و قالب</span>
            </div>
            {activeTab === 'appearance' && <ChevronLeft size={16} />}
          </button>

          <button 
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${activeTab === 'security' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <div className="flex items-center space-x-reverse space-x-3">
              <ShieldCheck size={18} />
              <span className="font-bold">امنیت و کاربران</span>
            </div>
            {activeTab === 'security' && <ChevronLeft size={16} />}
          </button>

          <button 
            onClick={() => setActiveTab('services')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${activeTab === 'services' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <div className="flex items-center space-x-reverse space-x-3">
              <FileSpreadsheet size={18} />
              <span className="font-bold">تعریف خدمات</span>
            </div>
            {activeTab === 'services' && <ChevronLeft size={16} />}
          </button>

          <button 
            onClick={() => setActiveTab('backup')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${activeTab === 'backup' ? 'bg-amber-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <div className="flex items-center space-x-reverse space-x-3">
              <Database size={18} />
              <span className="font-bold">بکاپ و نگهداری</span>
            </div>
            {activeTab === 'backup' && <ChevronLeft size={16} />}
          </button>
        </div>

        <div className="lg:col-span-3 space-y-6">
          
          {activeTab === 'services' && (
            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                <FileSpreadsheet className="text-emerald-500" />
                <span>مدیریت انواع خدمات</span>
              </h3>
              
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="نام خدمت جدید (مثلاً: حواله بانکی)"
                    className="flex-1 px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-100 outline-none transition-all"
                    value={newGlobalService}
                    onChange={(e) => setNewGlobalService(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddGlobalService()}
                  />
                  <button 
                    onClick={handleAddGlobalService}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-emerald-600/20 transition-all"
                  >
                    افزودن
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.globalServices?.map((service, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl group">
                      <span className="font-bold text-slate-700">{service}</span>
                      <button 
                        onClick={() => handleDeleteGlobalService(service)}
                        className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'appearance' && (
            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                <Palette className="text-purple-500" />
                <span>تنظیمات ظاهر و قالب</span>
              </h3>
              
              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                      <Palette size={16} />
                      تم رنگی سیستم
                    </label>
                    <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-2">
                      <input 
                        type="color" 
                        className="w-10 h-10 rounded cursor-pointer border-0 p-0 bg-transparent"
                        value={formData.theme?.startsWith('#') ? formData.theme : '#3b82f6'}
                        onChange={(e) => setFormData({...formData, theme: e.target.value})}
                      />
                      <span className="text-sm text-slate-600 font-medium">رنگ دلخواه خود را انتخاب کنید</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                      <Type size={16} />
                      فونت سیستم
                    </label>
                    <select 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-purple-100 outline-none transition-all"
                      value={formData.fontFamily}
                      onChange={(e) => setFormData({...formData, fontFamily: e.target.value})}
                    >
                      <option value="Inter">Inter (پیش‌فرض)</option>
                      <option value="Tahoma">Tahoma</option>
                      <option value="Vazirmatn">Vazirmatn</option>
                      <option value="Sahel">Sahel</option>
                      <option value="Shabnam">Shabnam</option>
                      <option value="Samim">Samim</option>
                      <option value="Yekan">Yekan</option>
                      <option value="IRANSans">IRANSans</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Type size={16} />
                        اندازه فونت
                      </div>
                      <span className="text-xs bg-slate-100 px-2 py-1 rounded-lg text-slate-500 font-mono" dir="ltr">
                        {formData.fontSizeAdjustment > 0 ? '+' : ''}{formData.fontSizeAdjustment}
                      </span>
                    </label>
                    <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                      <span className="text-xs text-slate-400">A-</span>
                      <input 
                        type="range" 
                        min="-10" 
                        max="10" 
                        step="1"
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                        value={formData.fontSizeAdjustment}
                        onChange={(e) => setFormData({...formData, fontSizeAdjustment: Number(e.target.value)})}
                      />
                      <span className="text-lg text-slate-600 font-bold">A+</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 px-1">
                      <span>کوچک (-10)</span>
                      <span>متوسط (0)</span>
                      <span>بزرگ (+10)</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                      <Calendar size={16} />
                      تقویم پیش‌فرض سیستم
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData({...formData, calendarSystem: 'jalali'})}
                        className={`px-4 py-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                          formData.calendarSystem === 'jalali'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-1 ring-emerald-500 shadow-sm shadow-emerald-100'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full ${formData.calendarSystem === 'jalali' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
                        <span className="font-bold">هجری شمسی (Jalali)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({...formData, calendarSystem: 'gregorian'})}
                        className={`px-4 py-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                          formData.calendarSystem === 'gregorian'
                            ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500 shadow-sm shadow-blue-100'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full ${formData.calendarSystem === 'gregorian' ? 'bg-blue-500 animate-pulse' : 'bg-slate-300'}`}></div>
                        <span className="font-bold">میلادی (Gregorian)</span>
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">این تنظیم تعیین می‌کند که تاریخ‌ها در سراسر سیستم به چه صورتی نمایش داده شوند.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                      {formData.themeMode === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
                      حالت نمایش
                    </label>
                    <select 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-purple-100 outline-none transition-all"
                      value={formData.themeMode}
                      onChange={(e) => setFormData({...formData, themeMode: e.target.value as any})}
                    >
                      <option value="light">روز (Light)</option>
                      <option value="dark">شب (Dark)</option>
                      <option value="system">خودکار (System)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button 
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-purple-600/20 transition-all flex items-center space-x-reverse space-x-2"
                  >
                    <Save size={20} />
                    <span>ذخیره تنظیمات ظاهر</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                <Building className="text-blue-500" />
                <span>پروفایل و هویت بصری</span>
              </h3>
              
              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-6 items-start">
                  <div className="shrink-0">
                    <label className="text-sm font-bold text-slate-600 block mb-2">لوگوی شرکت</label>
                    <label className="cursor-pointer group relative block w-24 h-24">
                      <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                      {data.logo ? (
                        <img src={data.logo} alt="Logo" className="w-24 h-24 rounded-2xl object-cover border border-slate-200 shadow-sm" />
                      ) : (
                        <div className="w-24 h-24 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-500 group-hover:bg-blue-50 group-hover:border-blue-300 group-hover:text-blue-600 transition-colors">
                          <Upload size={24} className="mb-1" />
                          <span className="text-[10px] font-bold">آپلود لوگو</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                        تغییر لوگو
                      </div>
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 w-full">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600 block">نام شرکت / صرافی</label>
                      <input
                        type="text"
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600 block">واحد پول پیش‌فرض</label>
                      <select
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                        value={formData.currency}
                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      >
                        <option value="AFN">افغانی (AFN)</option>
                        <option value="USD">دلار (USD)</option>
                        <option value="PKR">کلدار (PKR)</option>
                        <option value="IRR">تومان (IRR)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {saveStatus && (
                  <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl text-sm font-bold flex items-center space-x-reverse space-x-2 animate-pulse">
                    <CheckCircle2 size={18} />
                    <span>{saveStatus}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl flex items-center justify-center space-x-reverse space-x-2 shadow-lg shadow-blue-600/20 transition-all active:scale-95"
                >
                  <Save size={20} />
                  <span>بروزرسانی پروفایل</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                  <Key className="text-indigo-500" />
                  <span>امنیت دسترسی (Admin PIN)</span>
                </h3>
                <div className="flex flex-col sm:flex-row items-end gap-4">
                  <div className="flex-1 space-y-2 w-full">
                    <label className="text-sm font-bold text-slate-600 block">کد دسترسی مدیریت (PIN)</label>
                    <input
                      type="password"
                      maxLength={8}
                      className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 outline-none transition-all text-center tracking-[1em] font-mono"
                      value={formData.adminPin}
                      onChange={(e) => setFormData({ ...formData, adminPin: e.target.value })}
                    />
                  </div>
                  <button 
                    onClick={handleSaveSettings}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-600/20 transition-all"
                  >
                    تغییر رمز
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                  <UsersIcon className="text-indigo-500" />
                  <span>مدیریت کاربران و سطوح دسترسی</span>
                </h3>

                <form onSubmit={handleAddUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 mr-1">نام کاربری</label>
                    <input 
                      type="text" 
                      placeholder="Username"
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
                      value={newUser.username}
                      onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 mr-1">رمز عبور</label>
                    <input 
                      type="password" 
                      placeholder="Password"
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
                      value={newUser.password}
                      onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 mr-1">نام کامل</label>
                    <input 
                      type="text" 
                      placeholder="Full Name"
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
                      value={newUser.fullName}
                      onChange={(e) => setNewUser({...newUser, fullName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 mr-1">نقش</label>
                    <select 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
                      value={newUser.role}
                      onChange={(e) => setNewUser({...newUser, role: e.target.value as any})}
                    >
                      <option value="staff">کارمند (Staff)</option>
                      <option value="admin">مدیر (Admin)</option>
                    </select>
                  </div>
                  <button type="submit" className="lg:col-span-4 bg-slate-800 text-white py-3 rounded-xl flex items-center justify-center space-x-reverse space-x-2 font-bold hover:bg-slate-700 transition-colors">
                    <UserPlus size={18} />
                    <span>افزودن کاربر جدید</span>
                  </button>
                </form>

                <div className="space-y-3 pt-4">
                  {data.users?.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center space-x-reverse space-x-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold overflow-hidden ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-600'}`}>
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
                          ) : (
                            user.username[0].toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{user.fullName}</p>
                          <p className="text-[10px] text-slate-500">@{user.username} • {user.role === 'admin' ? 'مدیر سیستم' : 'کارمند عادی'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer" title="تغییر تصویر پروفایل">
                          <ImageIcon size={18} />
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleUserLogoUpload(e, user.id)}
                          />
                        </label>
                        <button 
                          onClick={() => handleDeleteUser(user.id)}
                          className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                          disabled={data.users.length <= 1}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                  <Database className="text-amber-500" />
                  <span>پشتیبان‌گیری و بازیابی محلی</span>
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                    <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl w-fit">
                      <FileSpreadsheet size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800">خروجی اکسل (Excel)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">اطلاعات دفاتر و تراکنش‌ها را در قالب فایل اکسل دریافت کنید.</p>
                    </div>
                    <button 
                      onClick={handleExcelExport}
                      disabled={isProcessing}
                      className="w-full bg-white border border-emerald-200 text-emerald-700 py-3 rounded-2xl font-bold hover:bg-emerald-600 hover:text-white transition-all shadow-sm disabled:opacity-50 flex items-center justify-center space-x-reverse space-x-2"
                    >
                      {isProcessing ? <RefreshCcw className="animate-spin" size={18} /> : <FileSpreadsheet size={18} />}
                      <span>{isProcessing ? 'در حال پردازش...' : 'دریافت فایل اکسل'}</span>
                    </button>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                    <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl w-fit">
                      <Download size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800">خروجی فایل بکاپ (JSON)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">یک نسخه از تمام اطلاعات سیستم را برای روز مبادا دانلود کنید.</p>
                    </div>
                    <button 
                      onClick={handleBackup}
                      disabled={isProcessing}
                      className="w-full bg-white border border-amber-200 text-amber-700 py-3 rounded-2xl font-bold hover:bg-amber-600 hover:text-white transition-all shadow-sm disabled:opacity-50 flex items-center justify-center space-x-reverse space-x-2"
                    >
                      {isProcessing ? <RefreshCcw className="animate-spin" size={18} /> : <Download size={18} />}
                      <span>{isProcessing ? 'در حال پردازش...' : 'ایجاد و دانلود بکاپ'}</span>
                    </button>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                    <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl w-fit">
                      <Upload size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800">بازیابی اطلاعات</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">فایل بکاپ قبلی را برای جایگزینی اطلاعات فعلی آپلود کنید.</p>
                    </div>
                    <label className="w-full bg-white border border-indigo-200 text-indigo-700 py-3 rounded-2xl font-bold hover:bg-indigo-600 hover:text-white transition-all shadow-sm cursor-pointer flex items-center justify-center space-x-reverse space-x-2">
                      <input type="file" className="hidden" accept=".json,.xlsx,.xls" onChange={handleRestore} />
                      <Upload size={18} />
                      <span>انتخاب و بازیابی فایل</span>
                    </label>
                  </div>
                </div>

                {saveStatus && (
                  <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl text-sm font-bold flex items-center space-x-reverse space-x-2">
                    <CheckCircle2 size={18} />
                    <span>{saveStatus}</span>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6 border-t-4 border-t-rose-500">
                <h3 className="text-xl font-black text-slate-800 pb-4 border-b border-slate-50 flex items-center space-x-reverse space-x-2">
                  <RefreshCcw className="text-rose-500" />
                  <span>منطقه خطر (پاکسازی)</span>
                </h3>
                
                <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-rose-50 rounded-3xl border border-rose-100 gap-4">
                  <div className="flex items-center space-x-reverse space-x-4">
                    <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl">
                      <AlertTriangle size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-rose-800">حذف تمام تراکنش‌ها</h4>
                      <p className="text-xs text-rose-600 mt-1">این عمل دیتابیس تراکنش‌ها را خالی کرده و حساب‌ها را صفر می‌کند.</p>
                    </div>
                  </div>
                  <button 
                    onClick={handleClearData}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-rose-600/20 transition-all whitespace-nowrap"
                  >
                    پاکسازی دیتابیس
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Settings;
