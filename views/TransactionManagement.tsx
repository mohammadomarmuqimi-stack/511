import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Filter, 
  Pencil, 
  Trash2, 
  Printer, 
  X, 
  FileText, 
  Download, 
  User as UserIcon, 
  Building2, 
  ChevronDown, 
  Calendar,
  Receipt,
  ArrowUpRight,
  CheckCircle2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Transaction, Office } from '../types';
import { addTransaction, deleteTransaction, updateTransaction, getStore } from '../store';
import { formatJalali, formatDate } from '../utils/dateUtils';
import { toEnglishDigits } from '../utils/numberUtils';
import JalaliDateInput from '../components/JalaliDateInput';

interface TransactionManagementProps {
  transactions: Transaction[];
  offices: Office[];
  onRefresh: () => void;
}

const TransactionManagement: React.FC<TransactionManagementProps> = ({ transactions, offices, onRefresh }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterOfficeId, setFilterOfficeId] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: 'date' | 'amount' | null, direction: 'asc' | 'desc' }>({ key: null, direction: 'desc' });

  const [formData, setFormData] = useState({
    recipientName: '',
    officeId: '',
    serviceName: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: ''
  });

  const store = getStore();
  const calendarSystem = store.calendarSystem || 'jalali';

  const selectedOffice = offices.find(o => o.id === formData.officeId);
  const availableServices = selectedOffice?.services || [];

  const printRef = useRef<HTMLDivElement>(null);

  const handleDelete = (id: string) => {
    if (confirm('آیا مطمئن هستید که می‌خواهید این تراکنش را حذف کنید؟ مانده حساب دفتر به طور خودکار تنظیم خواهد شد.')) {
      deleteTransaction(id);
      onRefresh();
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const windowUrl = 'about:blank';
    const uniqueName = new Date().getTime();
    const windowName = 'PrintInvoice' + uniqueName;
    const printWindow = window.open(windowUrl, windowName, 'left=500,top=500,width=900,height=900');

    if (printWindow) {
      printWindow.document.write(`
        <html dir="rtl" lang="fa">
          <head>
            <title>فاکتور فروش</title>
            <style>
              body { font-family: 'Tahoma', sans-serif; padding: 40px; color: #333; line-height: 1.6; }
              .invoice-box { border: 2px solid #f1f5f9; padding: 40px; border-radius: 12px; max-width: 800px; margin: 0 auto; background: #fff; }
              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
              .company-info h1 { margin: 0; font-size: 28px; color: #1e293b; }
              .invoice-title { font-size: 22px; font-weight: bold; color: #3b82f6; }
              .details-grid { display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 40px; }
              .detail-item { border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
              .label { font-weight: bold; color: #64748b; margin-left: 8px; font-size: 14px; }
              .value { color: #1e293b; font-weight: 500; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
              th { background: #f8fafc; color: #475569; text-align: right; padding: 12px; border-bottom: 2px solid #e2e8f0; }
              td { padding: 12px; border-bottom: 1px solid #f1f5f9; }
              .total-section { display: flex; justify-content: flex-end; margin-top: 20px; }
              .total-box { background: #3b82f6; color: white; padding: 15px 30px; border-radius: 8px; font-size: 20px; font-weight: bold; }
              .footer { margin-top: 60px; display: flex; justify-content: space-between; }
              .sig-box { text-align: center; width: 200px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 12px; color: #94a3b8; }
            </style>
          </head>
          <body>
            ${printContent.innerHTML}
            <script>window.print(); window.close();</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handleEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setFormData({
      recipientName: tx.recipientName,
      officeId: tx.officeId,
      serviceName: tx.serviceName,
      amount: tx.amount.toString(),
      date: tx.date,
      description: tx.description
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.officeId) return alert('لطفاً یک دفتر انتخاب کنید');
    if (!formData.serviceName) return alert('لطفاً نوع خدمت را وارد کنید');

    if (editingId) {
      updateTransaction(editingId, { ...formData, amount: Number(formData.amount) });
    } else {
      const newTx = addTransaction({ ...formData, amount: Number(formData.amount) });
      setSelectedTx(newTx);
    }
    
    resetForm();
    onRefresh();
  };

  const resetForm = () => {
    setFormData({
      recipientName: '',
      officeId: '',
      serviceName: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      description: ''
    });
    setEditingId(null);
    setShowModal(false);
  };

  const handleSort = (key: 'date' | 'amount') => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const handleQuickFilter = (type: 'today' | 'week' | 'month') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    if (type === 'today') {
      setFilterStartDate(todayStr);
      setFilterEndDate(todayStr);
    } else if (type === 'week') {
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      setFilterStartDate(lastWeek.toISOString().split('T')[0]);
      setFilterEndDate(todayStr);
    } else if (type === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      setFilterStartDate(firstDay.toISOString().split('T')[0]);
      setFilterEndDate(todayStr);
    }
  };

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.officeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesOffice = !filterOfficeId || t.officeId === filterOfficeId;
    const matchesStartDate = !filterStartDate || t.date >= filterStartDate;
    const matchesEndDate = !filterEndDate || t.date <= filterEndDate;

    return matchesSearch && matchesOffice && matchesStartDate && matchesEndDate;
  }).sort((a, b) => {
    if (!sortConfig.key) return 0;
    
    const aValue = a[sortConfig.key];
    const bValue = b[sortConfig.key];

    if (sortConfig.key === 'date') {
      return sortConfig.direction === 'asc' 
        ? new Date(aValue as string).getTime() - new Date(bValue as string).getTime()
        : new Date(bValue as string).getTime() - new Date(aValue as string).getTime();
    } else {
      return sortConfig.direction === 'asc'
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number);
    }
  });

  const handleExportExcel = () => {
    const data = filteredTransactions.map((tx, index) => ({
      "ردیف": index + 1,
      "دریافت کننده": tx.recipientName,
      "دفتر همکار": tx.officeName,
      "نوع خدمت": tx.serviceName,
      "تاریخ": formatDate(tx.date, calendarSystem),
      "مبلغ": tx.amount,
      "توضیحات": tx.description
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "تراکنش‌ها");
    XLSX.writeFile(workbook, `transactions_${new Date().getTime()}.xlsx`);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 }
    }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8 pb-12"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-200">
            <Receipt size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">مدیریت تراکنش‌ها</h2>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">ثبت فروش جدید و مشاهده تاریخچه کامل</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExportExcel}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-6 py-3 rounded-2xl flex items-center space-x-reverse space-x-2 shadow-sm transition-all font-bold text-sm"
          >
            <Download size={18} />
            <span>خروجی اکسل</span>
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-2xl flex items-center space-x-reverse space-x-2 shadow-xl shadow-indigo-200 transition-all font-black text-sm"
          >
            <Plus size={20} />
            <span>ثبت فروش جدید</span>
          </motion.button>
        </div>
      </div>

      {/* Filter Section */}
      <motion.div variants={itemVariants} className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-50 pb-4">
          <div className="flex items-center gap-3 text-slate-800 font-black text-sm">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Filter size={18} />
            </div>
            <span>فیلتر و جستجو</span>
          </div>
          <div className="flex items-center gap-2">
            {['month', 'week', 'today'].map((range) => (
              <button 
                key={range}
                onClick={() => handleQuickFilter(range as any)} 
                className="px-4 py-2 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 text-[10px] font-black rounded-xl border border-slate-200 transition-all uppercase tracking-wider"
              >
                {range === 'month' ? 'ماه' : range === 'week' ? 'هفته' : 'امروز'}
              </button>
            ))}
            <div className="w-px h-6 bg-slate-200 mx-2"></div>
            <button 
              onClick={() => {
                setFilterStartDate('');
                setFilterEndDate('');
                setFilterOfficeId('');
                setSearchTerm('');
              }}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-black rounded-xl border border-rose-100 transition-all flex items-center gap-2"
            >
              <X size={14} />
              <span>پاکسازی</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
            <input
              type="text"
              placeholder="جستجو..."
              className="w-full pr-12 pl-4 py-3 bg-slate-50/50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-xs font-bold"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="relative">
            <Building2 className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
            <select 
              value={filterOfficeId}
              onChange={(e) => setFilterOfficeId(e.target.value)}
              className="w-full pr-12 pl-4 py-3 bg-slate-50/50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer transition-all"
            >
              <option value="">همه دفاتر</option>
              {offices.map(o => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={14} />
          </div>

          <JalaliDateInput
            value={filterStartDate}
            onChange={setFilterStartDate}
            placeholder="از تاریخ..."
            className="text-xs font-bold"
          />

          <JalaliDateInput
            value={filterEndDate}
            onChange={setFilterEndDate}
            placeholder="تا تاریخ..."
            className="text-xs font-bold"
          />
        </div>
      </motion.div>

      {/* Table Section */}
      <motion.div variants={itemVariants} className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">دریافت کننده</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">دفتر همکار</th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">نوع خدمت</th>
                <th 
                  className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center cursor-pointer hover:text-indigo-600 transition-colors"
                  onClick={() => handleSort('date')}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>تاریخ</span>
                    {sortConfig.key === 'date' && (
                      <span className="text-[10px]">{sortConfig.direction === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </div>
                </th>
                <th 
                  className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest text-left cursor-pointer hover:text-indigo-600 transition-colors"
                  onClick={() => handleSort('amount')}
                >
                  <div className="flex items-center justify-start gap-1">
                    <span>مبلغ (AFN)</span>
                    {sortConfig.key === 'amount' && (
                      <span className="text-[10px]">{sortConfig.direction === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </div>
                </th>
                <th className="px-8 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              <AnimatePresence mode="popLayout">
                {filteredTransactions.map((tx) => (
                  <motion.tr 
                    key={tx.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                          <UserIcon size={18} />
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-sm">{tx.recipientName}</p>
                          <p className="text-[10px] text-slate-300 font-mono tracking-tighter">ID: {tx.id.slice(0, 8).toUpperCase()}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-slate-300" />
                        <span className="text-sm font-bold text-slate-600">{tx.officeName}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 rounded-lg text-[10px] font-black bg-indigo-50 text-indigo-600 border border-indigo-100">
                        {tx.serviceName}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-slate-500 text-xs text-center font-mono font-bold" dir="rtl">
                      {formatDate(tx.date, calendarSystem)}
                    </td>
                    <td className="px-8 py-6 text-left">
                      <div className="flex items-center gap-1 justify-end">
                        <span className="text-base font-black text-slate-800 tracking-tight">
                          {toEnglishDigits(tx.amount.toLocaleString())}
                        </span>
                        <span className="text-[10px] font-bold text-slate-300">AFN</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => setSelectedTx(tx)}
                          className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                          title="چاپ فاکتور"
                        >
                          <Printer size={18} />
                        </button>
                        <button 
                          onClick={() => handleEdit(tx)}
                          className="p-2.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                          title="ویرایش"
                        >
                          <Pencil size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(tx.id)}
                          className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                          title="حذف"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-8 py-24 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 bg-slate-50 rounded-full text-slate-200">
                        <Search size={48} />
                      </div>
                      <p className="text-sm font-bold text-slate-400">هیچ تراکنشی یافت نشد</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Modals */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            ></motion.div>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] w-full max-w-xl p-10 shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-50 -z-10"></div>
              
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-200">
                    {editingId ? <Pencil size={24} /> : <Plus size={24} />}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                      {editingId ? 'ویرایش تراکنش' : 'ثبت تراکنش جدید'}
                    </h3>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">اطلاعات دقیق فروش را وارد نمایید</p>
                  </div>
                </div>
                <button onClick={resetForm} className="p-3 text-slate-400 hover:bg-slate-50 rounded-2xl transition-colors">
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest mr-1">
                      <UserIcon size={14} className="text-indigo-500" />
                      نام دریافت کننده
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="نام کامل مشتری..."
                      className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-bold text-slate-700"
                      value={formData.recipientName}
                      onChange={(e) => setFormData({...formData, recipientName: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest mr-1">
                      <Building2 size={14} className="text-blue-500" />
                      انتخاب دفتر
                    </label>
                    <div className="relative">
                      <select
                        required
                        className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-bold text-slate-700 appearance-none cursor-pointer"
                        value={formData.officeId}
                        onChange={(e) => setFormData({...formData, officeId: e.target.value, serviceName: ''})}
                      >
                        <option value="">انتخاب کنید...</option>
                        {offices.map(o => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={18} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest mr-1">
                      <FileText size={14} className="text-emerald-500" />
                      نوع خدمت
                    </label>
                    <div className="relative">
                      <select
                        required
                        className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-bold text-slate-700 appearance-none cursor-pointer disabled:opacity-50"
                        value={formData.serviceName}
                        disabled={!formData.officeId}
                        onChange={(e) => setFormData({...formData, serviceName: e.target.value})}
                      >
                        <option value="">{formData.officeId ? 'انتخاب کنید...' : 'ابتدا دفتر را انتخاب کنید'}</option>
                        {availableServices.map((service, idx) => (
                          <option key={idx} value={service}>{service}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={18} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest mr-1">
                      <span className="text-amber-500 font-black">AFN</span>
                      مبلغ تراکنش
                    </label>
                    <input
                      required
                      type="number"
                      placeholder="0"
                      className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-xl font-black text-indigo-600 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      value={formData.amount}
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <label className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest mr-1">
                      <Calendar size={14} className="text-rose-500" />
                      تاریخ ثبت
                    </label>
                    <JalaliDateInput
                      value={formData.date}
                      onChange={(date) => setFormData({...formData, date})}
                      className="w-full"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <label className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest mr-1">
                      <FileText size={14} className="text-slate-300" />
                      توضیحات تکمیلی
                    </label>
                    <textarea
                      rows={2}
                      placeholder="جزئیات بیشتر (اختیاری)..."
                      className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-bold text-slate-700 resize-none"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                    />
                  </div>
                </div>

                <div className="flex gap-6 pt-6">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="flex-1 px-8 py-5 bg-indigo-600 text-white rounded-[1.5rem] font-black text-base hover:bg-indigo-700 shadow-2xl shadow-indigo-200 transition-all"
                  >
                    {editingId ? 'بروزرسانی تراکنش' : 'ثبت نهایی تراکنش'}
                  </motion.button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-8 py-5 bg-slate-100 text-slate-500 rounded-[1.5rem] font-black text-base hover:bg-slate-200 transition-all"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice Modal */}
      <AnimatePresence>
        {selectedTx && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTx(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            ></motion.div>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="flex items-center justify-between p-8 border-b border-slate-50 bg-slate-50/50">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl">
                    <FileText size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-800 tracking-tight">فاکتور خدمات ارائه شده</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">پیش‌نمایش و چاپ فاکتور رسمی</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedTx(null)}
                  className="p-3 text-slate-400 hover:bg-white rounded-2xl transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-10" ref={printRef}>
                <div className="invoice-box">
                  <div className="header">
                    <div className="company-info" style={{ display: 'flex', alignItems: 'center' }}>
                      {getStore().logo && (
                        <img 
                          src={getStore().logo} 
                          alt="Logo" 
                          style={{ width: '60px', height: '60px', objectFit: 'contain', marginLeft: '15px', borderRadius: '8px' }} 
                        />
                      )}
                      <div>
                        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '900' }}>{getStore().companyName}</h1>
                        <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>سیستم مدیریت حسابات هوشمند</p>
                      </div>
                    </div>
                    <div className="invoice-title" style={{ color: '#4f46e5', fontWeight: '900' }}>فاکتور فروش</div>
                  </div>

                  <div className="details-grid">
                    <div className="detail-item">
                      <span className="label">شماره فاکتور:</span>
                      <span className="value font-mono">#{selectedTx.id.slice(0, 8).toUpperCase()}</span>
                    </div>
                    <div className="detail-item text-left">
                      <span className="label">تاریخ صدور:</span>
                      <span className="value font-mono" dir="rtl">{formatDate(selectedTx.date, calendarSystem)}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">نام دفتر:</span>
                      <span className="value">{selectedTx.officeName}</span>
                    </div>
                    <div className="detail-item text-left">
                      <span className="label">واحد پول:</span>
                      <span className="value">{getStore().currency}</span>
                    </div>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '30px' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                        <th style={{ padding: '15px', textAlign: 'right', fontSize: '12px', color: '#64748b' }}>شرح خدمات</th>
                        <th style={{ padding: '15px', textAlign: 'right', fontSize: '12px', color: '#64748b' }}>نام دریافت کننده</th>
                        <th style={{ padding: '15px', textAlign: 'left', fontSize: '12px', color: '#64748b' }}>مبلغ کل</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ padding: '15px', borderBottom: '1px solid #f8fafc' }}>
                          <div style={{ fontWeight: '900', color: '#1e293b' }}>{selectedTx.serviceName}</div>
                          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '4px' }}>{selectedTx.description || 'بدون توضیحات اضافی'}</div>
                        </td>
                        <td style={{ padding: '15px', borderBottom: '1px solid #f8fafc', fontWeight: 'bold' }}>{selectedTx.recipientName}</td>
                        <td style={{ padding: '15px', borderBottom: '1px solid #f8fafc', textAlign: 'left', fontWeight: '900', color: '#4f46e5' }}>{toEnglishDigits(selectedTx.amount.toLocaleString())}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="total-section" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '40px' }}>
                    <div className="total-box" style={{ background: '#4f46e5', color: 'white', padding: '20px 40px', borderRadius: '16px', fontSize: '24px', fontWeight: '900', boxShadow: '0 20px 25px -5px rgb(79 70 229 / 0.2)' }}>
                      <span style={{ fontSize: '12px', opacity: 0.8, marginLeft: '10px', fontWeight: 'bold' }}>مبلغ قابل پرداخت:</span>
                      {toEnglishDigits(selectedTx.amount.toLocaleString())} <span style={{ fontSize: '14px' }}>AFN</span>
                    </div>
                  </div>

                  <div className="footer" style={{ marginTop: '80px', display: 'flex', justifyContent: 'space-between' }}>
                    <div className="sig-box" style={{ textAlign: 'center', width: '200px', borderTop: '2px solid #f1f5f9', paddingTop: '15px', fontSize: '11px', color: '#94a3b8', fontWeight: 'bold' }}>امضای تحویل گیرنده</div>
                    <div className="sig-box" style={{ textAlign: 'center', width: '200px', borderTop: '2px solid #f1f5f9', paddingTop: '15px', fontSize: '11px', color: '#94a3b8', fontWeight: 'bold' }}>مهر و امضای شرکت</div>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-6">
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handlePrint}
                  className="flex-1 flex items-center justify-center space-x-reverse space-x-3 bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-[1.5rem] font-black text-base transition-all shadow-2xl shadow-indigo-200"
                >
                  <Printer size={22} />
                  <span>چاپ فاکتور رسمی</span>
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-8 flex items-center justify-center space-x-reverse space-x-3 border border-slate-200 text-slate-600 py-5 rounded-[1.5rem] font-black text-base hover:bg-white transition-all"
                >
                  <Download size={22} />
                  <span>خروجی PDF</span>
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default TransactionManagement;
