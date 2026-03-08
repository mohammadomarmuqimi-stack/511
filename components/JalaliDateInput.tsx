import React, { useState, useRef } from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import JalaliDatePicker from './JalaliDatePicker';
import { formatJalali, formatGregorian } from '../utils/dateUtils';
import { getStore } from '../store';

interface JalaliDateInputProps {
  value: string; // ISO Date String YYYY-MM-DD
  onChange: (dateString: string) => void;
  placeholder?: string;
  className?: string;
}

const JalaliDateInput: React.FC<JalaliDateInputProps> = ({ 
  value, 
  onChange, 
  placeholder = "انتخاب تاریخ",
  className 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const store = getStore();
  const calendarSystem = store.calendarSystem || 'jalali';

  const handleDateChange = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const isoDate = `${year}-${month}-${day}`;
    
    onChange(isoDate);
    setIsOpen(false);
  };

  const displayValue = value 
    ? (calendarSystem === 'jalali' ? formatJalali(value) : formatGregorian(value))
    : '';

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div 
        onClick={() => setIsOpen(true)}
        className="flex items-center w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg cursor-pointer hover:border-emerald-500 focus:ring-2 focus:ring-emerald-500 transition-all"
      >
        <CalendarIcon size={16} className="text-slate-400 ml-2" />
        <span className={`flex-1 text-right text-xs ${!value ? 'text-slate-400' : 'text-slate-700'}`} dir="ltr" style={{ fontFamily: 'Inter, sans-serif' }}>
          {displayValue || placeholder}
        </span>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 p-1">
            <button 
              onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
              className="absolute -top-10 right-0 text-white hover:text-slate-200 transition-colors"
            >
              <X size={24} />
            </button>
            <JalaliDatePicker 
              value={value} 
              onChange={handleDateChange}
              onClose={() => setIsOpen(false)}
              isGregorian={calendarSystem === 'gregorian'}
            />
          </div>
          <div className="absolute inset-0 -z-10" onClick={() => setIsOpen(false)} />
        </div>
      )}
    </div>
  );
};

export default JalaliDateInput;
