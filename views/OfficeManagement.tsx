
import React, { useState } from 'react';
import { Plus, Search, Building2, Phone, MapPin, Pencil, Trash2, Wallet, X, AlertTriangle } from 'lucide-react';
import { Office } from '../types';
import { addOffice, updateOffice, deleteOffice } from '../store';
import { toEnglishDigits, toPersianDate } from '../utils/numberUtils';

interface OfficeManagementProps {
  offices: Office[];
  globalServices: string[];
  onRefresh: () => void;
}

const OfficeManagement: React.FC<OfficeManagementProps> = ({ offices, globalServices, onRefresh }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({ name: '', phone: '', address: '', debtAlertThreshold: '' as string | number, services: [] as string[] });
  const [newService, setNewService] = useState('');

  const handleEdit = (office: Office) => {
    setEditingId(office.id);
    setFormData({ 
      name: office.name, 
      phone: office.phone, 
      address: office.address,
      debtAlertThreshold: office.debtAlertThreshold || '',
      services: office.services || []
    });
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('آیا مطمئن هستید که می‌خواهید این دفتر و تمام سوابق مربوط به آن را حذف کنید؟ این عمل غیرقابل بازگشت است.')) {
      deleteOffice(id);
      onRefresh();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = {
      ...formData,
      debtAlertThreshold: Number(formData.debtAlertThreshold) || 0
    };
    
    if (editingId) {
      updateOffice(editingId, submitData);
    } else {
      addOffice(submitData);
    }
    resetForm();
    onRefresh();
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '', address: '', debtAlertThreshold: '', services: [] });
    setNewService('');
    setEditingId(null);
    setShowModal(false);
  };

  const addService = () => {
    if (newService.trim()) {
      if (formData.services.includes(newService.trim())) return alert('این خدمت قبلاً اضافه شده است.');
      setFormData({ ...formData, services: [...formData.services, newService.trim()] });
      setNewService('');
    }
  };

  const removeService = (index: number) => {
    const updated = [...formData.services];
    updated.splice(index, 1);
    setFormData({ ...formData, services: updated });
  };

  const filteredOffices = offices.filter(o => 
    o.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    o.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800">مدیریت دفاتر</h2>
          <p className="text-slate-500">مشاهده و افزودن دفاتر همکار جدید</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl flex items-center space-x-reverse space-x-2 shadow-lg shadow-emerald-600/20 transition-all font-bold"
        >
          <Plus size={20} />
          <span>ثبت دفتر جدید</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6">
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="جستجو بر اساس نام یا شماره تماس..."
            className="w-full pr-12 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOffices.map((office) => {
          const isOverThreshold = office.debtAlertThreshold > 0 && office.balance >= office.debtAlertThreshold;
          return (
            <div key={office.id} className={`bg-white p-6 rounded-3xl shadow-sm border ${isOverThreshold ? 'border-rose-200 ring-1 ring-rose-100' : 'border-slate-100'} hover:shadow-xl transition-all relative overflow-hidden group`}>
              {isOverThreshold && (
                <div className="absolute top-0 right-0 bg-rose-500 text-white px-3 py-1 rounded-bl-xl flex items-center gap-1.5 z-10 animate-pulse">
                  <AlertTriangle size={12} />
                  <span className="text-[10px] font-bold">هشدار بدهی</span>
                </div>
              )}
              {/* دکمه‌های عملیات - همیشه نمایان برای دسترسی بهتر در موبایل */}
            <div className="absolute top-4 left-4 flex space-x-reverse space-x-2 z-20 opacity-100">
              <button 
                onClick={() => handleEdit(office)}
                className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm border border-blue-100"
                title="ویرایش"
              >
                <Pencil size={20} />
              </button>
              <button 
                onClick={() => handleDelete(office.id)}
                className="p-3 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white transition-all shadow-sm border border-rose-100"
                title="حذف"
              >
                <Trash2 size={20} />
              </button>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div className={`w-14 h-14 rounded-2xl ${isOverThreshold ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600'} flex items-center justify-center group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors`}>
                <Building2 size={28} />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">مانده حساب</p>
                <p className={`text-lg font-black ${office.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {toEnglishDigits(Math.abs(office.balance).toLocaleString())} <span className="text-[10px]">{office.balance > 0 ? 'بدهکار' : 'بستانکار'}</span>
                </p>
                {office.debtAlertThreshold > 0 && (
                  <p className="text-[9px] text-slate-400 font-medium mt-0.5">سقف: {toEnglishDigits(office.debtAlertThreshold.toLocaleString())}</p>
                )}
              </div>
            </div>

            <h3 className="text-xl font-black text-slate-800 mb-4">{office.name}</h3>
            
            <div className="space-y-3 pt-2">
              <div className="flex items-center space-x-reverse space-x-3 text-sm text-slate-500">
                <div className="p-1.5 bg-slate-50 rounded-lg"><Phone size={14} className="text-slate-400" /></div>
                <span className="font-mono">{office.phone}</span>
              </div>
              <div className="flex items-center space-x-reverse space-x-3 text-sm text-slate-500">
                <div className="p-1.5 bg-slate-50 rounded-lg"><MapPin size={14} className="text-slate-400" /></div>
                <span className="line-clamp-1">{office.address}</span>
              </div>
            </div>

            {office.services && office.services.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1">
                {office.services.slice(0, 3).map((s, i) => (
                  <span key={i} className="px-2 py-0.5 bg-slate-50 text-slate-500 text-[10px] rounded-md border border-slate-100">
                    {s}
                  </span>
                ))}
                {office.services.length > 3 && (
                  <span className="text-[10px] text-slate-400">+{office.services.length - 3} مورد دیگر</span>
                )}
              </div>
            )}
            
            <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center">
              <span className="text-[10px] text-slate-300">ثبت شده در: {toPersianDate(office.createdAt)}</span>
              <button 
                onClick={() => handleEdit(office)}
                className="text-xs font-bold text-blue-500 hover:underline"
              >
                جزئیات بیشتر
              </button>
            </div>
          </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-black text-slate-800 mb-6 text-right">
              {editingId ? 'ویرایش اطلاعات دفتر' : 'ثبت دفتر همکار جدید'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 text-right">نام دفتر / صرافی</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-right text-sm"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 text-right">آستانه هشدار (AFN)</label>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="مثلاً: 100000"
                      className="w-full px-4 py-2.5 pl-10 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-mono text-left dir-ltr [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-right text-sm"
                      style={{ direction: 'ltr', textAlign: 'right' }}
                      value={formData.debtAlertThreshold}
                      onChange={(e) => setFormData({...formData, debtAlertThreshold: e.target.value})}
                    />
                    <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 text-right">شماره تماس</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-mono text-left text-sm"
                    dir="ltr"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 text-right">آدرس کامل</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-right text-sm"
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-500 mb-1 text-right">خدمات قابل ارائه</label>
                
                <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-100">
                  <p className="text-[10px] text-slate-400 mb-2 font-bold text-right">انتخاب سریع:</p>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {globalServices.length > 0 ? globalServices.map((gs, idx) => {
                      const isSelected = formData.services.includes(gs);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => isSelected ? removeService(formData.services.indexOf(gs)) : setFormData({ ...formData, services: [...formData.services, gs] })}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${isSelected ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:border-emerald-500'}`}
                        >
                          {gs}
                        </button>
                      );
                    }) : (
                      <span className="text-[10px] text-slate-400">خدمتی تعریف نشده</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="نام خدمت سفارشی..."
                    className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-right text-xs"
                    value={newService}
                    onChange={(e) => setNewService(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addService())}
                  />
                  <button 
                    type="button"
                    onClick={addService}
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 transition-all"
                  >
                    افزودن
                  </button>
                </div>
                
                {formData.services.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2 border border-dashed border-slate-200 rounded-xl bg-white justify-end">
                    {formData.services.map((service, idx) => (
                      <span key={idx} className="inline-flex items-center bg-slate-50 border border-slate-100 pl-1.5 pr-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-600">
                        {service}
                        <button 
                          type="button"
                          onClick={() => removeService(idx)}
                          className="mr-1.5 p-0.5 text-rose-400 hover:text-rose-600 transition-colors"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-md shadow-emerald-600/10 transition-all text-sm"
                >
                  {editingId ? 'بروزرسانی' : 'ثبت نهایی'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-sm"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfficeManagement;
