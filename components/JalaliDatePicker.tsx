import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { 
  toJalaali, 
  toGregorian, 
  jalaaliMonthLength, 
  jalaaliMonths, 
  jalaaliDays 
} from '../utils/dateUtils';

interface JalaliDatePickerProps {
  value?: Date | string | null;
  onChange: (date: Date) => void;
  onClose?: () => void;
  className?: string;
  isGregorian?: boolean;
}

const gregorianMonths = [
  'جنوری', 'فبروری', 'مارچ', 'اپریل', 'می', 'جون',
  'جولای', 'اگست', 'سپتمبر', 'اکتوبر', 'نومبر', 'دسمبر'
];

const gregorianDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({ 
  value, 
  onChange, 
  onClose,
  className = '',
  isGregorian = false
}) => {
  // Initialize state based on value or today
  const initialDate = value ? new Date(value) : new Date();
  
  // State for Jalali
  const initialJalali = toJalaali(initialDate.getFullYear(), initialDate.getMonth() + 1, initialDate.getDate());
  
  // State for Gregorian
  const [gViewYear, setGViewYear] = useState(initialDate.getFullYear());
  const [gViewMonth, setGViewMonth] = useState(initialDate.getMonth()); // 0-11

  const [jViewYear, setJViewYear] = useState(initialJalali.jy);
  const [jViewMonth, setJViewMonth] = useState(initialJalali.jm);

  const [internalIsGregorian, setInternalIsGregorian] = useState(isGregorian);
  const [selectedDate, setSelectedDate] = useState<Date | null>(value ? new Date(value) : null);

  // Update state when value changes
  useEffect(() => {
    if (value) {
      const date = new Date(value);
      setSelectedDate(date);
      
      if (internalIsGregorian) {
        setGViewYear(date.getFullYear());
        setGViewMonth(date.getMonth());
      } else {
        const j = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
        setJViewYear(j.jy);
        setJViewMonth(j.jm);
      }
    }
  }, [value, internalIsGregorian]);

  const handlePrevMonth = () => {
    if (internalIsGregorian) {
      if (gViewMonth === 0) {
        setGViewMonth(11);
        setGViewYear(gViewYear - 1);
      } else {
        setGViewMonth(gViewMonth - 1);
      }
    } else {
      if (jViewMonth === 1) {
        setJViewMonth(12);
        setJViewYear(jViewYear - 1);
      } else {
        setJViewMonth(jViewMonth - 1);
      }
    }
  };

  const handleNextMonth = () => {
    if (internalIsGregorian) {
      if (gViewMonth === 11) {
        setGViewMonth(0);
        setGViewYear(gViewYear + 1);
      } else {
        setGViewMonth(gViewMonth + 1);
      }
    } else {
      if (jViewMonth === 12) {
        setJViewMonth(1);
        setJViewYear(jViewYear + 1);
      } else {
        setJViewMonth(jViewMonth + 1);
      }
    }
  };

  const handleToday = () => {
    const now = new Date();
    setSelectedDate(now);
    if (internalIsGregorian) {
      setGViewYear(now.getFullYear());
      setGViewMonth(now.getMonth());
    } else {
      const j = toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
      setJViewYear(j.jy);
      setJViewMonth(j.jm);
    }
  };

  const handleDayClick = (day: number) => {
    let date: Date;
    if (internalIsGregorian) {
      date = new Date(gViewYear, gViewMonth, day);
    } else {
      const g = toGregorian(jViewYear, jViewMonth, day);
      date = new Date(g.gy, g.gm - 1, g.gd);
    }
    setSelectedDate(date);
  };

  const handleConfirm = () => {
    if (selectedDate) {
      onChange(selectedDate);
    }
    if (onClose) onClose();
  };

  // Calculate grid
  let daysInMonth: number;
  let startDayOfWeek: number;
  let days: (number | null)[] = [];

  if (internalIsGregorian) {
    daysInMonth = new Date(gViewYear, gViewMonth + 1, 0).getDate();
    const firstDay = new Date(gViewYear, gViewMonth, 1);
    startDayOfWeek = firstDay.getDay(); // 0=Sun, 1=Mon...
    
    for (let i = 0; i < startDayOfWeek; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
  } else {
    daysInMonth = jalaaliMonthLength(jViewYear, jViewMonth);
    const firstDayGregorian = toGregorian(jViewYear, jViewMonth, 1);
    const firstDayDate = new Date(firstDayGregorian.gy, firstDayGregorian.gm - 1, firstDayGregorian.gd);
    startDayOfWeek = (firstDayDate.getDay() + 1) % 7; // Sat=0, Sun=1...
    
    for (let i = 0; i < startDayOfWeek; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
  }

  // Header Date String
  const getHeaderDateString = () => {
    const date = selectedDate || new Date();
    
    if (internalIsGregorian) {
      const dayOfWeekIndex = date.getDay();
      const dayNames = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
      const dayName = dayNames[dayOfWeekIndex];
      const dayNum = date.getDate();
      const monthName = gregorianMonths[date.getMonth()];
      return {
        title: 'انتخاب تاریخ (میلادی)',
        subtitle: `${dayName} ${dayNum} ${monthName}`
      };
    } else {
      const j = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
      const g = toGregorian(j.jy, j.jm, j.jd);
      const d = new Date(g.gy, g.gm - 1, g.gd);
      const dayOfWeekIndex = (d.getDay() + 1) % 7;
      return {
        title: 'انتخاب تاریخ هجری شمسی',
        subtitle: `${jalaaliDays[dayOfWeekIndex]} ${j.jd} ${jalaaliMonths[j.jm - 1]}`
      };
    }
  };

  const header = getHeaderDateString();

  return (
    <div className={`bg-white rounded-lg shadow-2xl overflow-hidden flex flex-col md:flex-row w-full max-w-[500px] font-sans ${className}`} dir="rtl">
      {/* Header - Vertical on Desktop, Horizontal on Mobile */}
      <div className="bg-[#007991] text-white p-6 flex flex-col justify-between md:w-48 shrink-0">
        <div>
          <div className="text-xs opacity-90 mb-4 font-medium">
            {header.title}
          </div>
          <div className="text-3xl font-bold leading-tight" style={{ fontFamily: 'Inter, Vazirmatn, sans-serif' }}>
            {header.subtitle}
          </div>
        </div>
        <div className="mt-6 md:mt-auto space-y-3">
          <div className="flex bg-white/10 p-1 rounded-lg border border-white/20">
            <button 
              onClick={() => setInternalIsGregorian(false)}
              className={`flex-1 py-1 text-[10px] font-bold rounded transition-all ${!internalIsGregorian ? 'bg-white text-[#007991]' : 'text-white hover:bg-white/10'}`}
            >
              شمسی
            </button>
            <button 
              onClick={() => setInternalIsGregorian(true)}
              className={`flex-1 py-1 text-[10px] font-bold rounded transition-all ${internalIsGregorian ? 'bg-white text-[#007991]' : 'text-white hover:bg-white/10'}`}
            >
              میلادی
            </button>
          </div>
          <button 
            onClick={handleToday}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-xs font-bold border border-white/20"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>امروز</span>
          </button>
        </div>
      </div>

      {/* Calendar Section */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Controls */}
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-1">
            <button onClick={handlePrevMonth} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <ChevronRight size={20} className="text-slate-600" />
            </button>
            <button onClick={handleNextMonth} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <ChevronLeft size={20} className="text-slate-600" />
            </button>
          </div>
          
          <div className="flex items-center gap-1 font-bold text-slate-700 cursor-pointer hover:bg-slate-50 px-2 py-1 rounded transition-colors" style={{ fontFamily: 'Inter, Vazirmatn, sans-serif' }}>
            <span>
              {internalIsGregorian 
                ? `${gregorianMonths[gViewMonth]} ${gViewYear}`
                : `${jalaaliMonths[jViewMonth - 1]} ${jViewYear}`
              }
            </span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Week Days Header */}
        <div className="grid grid-cols-7 text-center px-4 mb-2">
          {(internalIsGregorian ? ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'] : ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']).map((day, index) => (
            <div key={index} className="text-[10px] text-slate-400 font-bold">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 px-4 pb-4 gap-1">
          {days.map((day, index) => {
            if (day === null) return <div key={index} />;
            
            let isSelected = false;
            if (selectedDate) {
              if (internalIsGregorian) {
                isSelected = selectedDate.getFullYear() === gViewYear && 
                             selectedDate.getMonth() === gViewMonth && 
                             selectedDate.getDate() === day;
              } else {
                const j = toJalaali(selectedDate.getFullYear(), selectedDate.getMonth() + 1, selectedDate.getDate());
                isSelected = j.jy === jViewYear && j.jm === jViewMonth && j.jd === day;
              }
            }

            const isToday = !isSelected && (() => {
              const now = new Date();
              if (internalIsGregorian) {
                return now.getFullYear() === gViewYear && now.getMonth() === gViewMonth && now.getDate() === day;
              } else {
                const j = toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
                return j.jy === jViewYear && j.jm === jViewMonth && j.jd === day;
              }
            })();

            return (
              <button
                key={index}
                onClick={() => day && handleDayClick(day)}
                className={`
                  h-9 w-9 rounded-full flex items-center justify-center text-sm font-medium transition-all
                  ${isSelected 
                    ? 'bg-[#007991] text-white font-bold' 
                    : isToday
                      ? 'text-[#007991] border border-[#007991]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }
                `}
                style={{ fontFamily: 'Inter, sans-serif' }}
              >
                {day}
              </button>
            );
          })}
        </div>
        
        {/* Footer */}
        <div className="p-4 flex justify-end gap-6 border-t border-slate-100">
          <button 
            onClick={onClose}
            className="text-[#007991] font-bold text-sm hover:bg-cyan-50 px-4 py-2 rounded transition-colors"
          >
            لغو
          </button>
          <button 
            onClick={handleConfirm}
            className="text-[#007991] font-bold text-sm hover:bg-cyan-50 px-4 py-2 rounded transition-colors"
          >
            تأیید
          </button>
        </div>
      </div>
    </div>
  );
};

export default JalaliDatePicker;
