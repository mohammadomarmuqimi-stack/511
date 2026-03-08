
import React, { useState, useEffect } from 'react';
import { RefreshCcw, Calendar } from 'lucide-react';
import { getStore } from '../store';

const toPersianDigits = (str: string | number | null | undefined) => {
  if (str === null || str === undefined) return '';
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.toString().replace(/\d/g, (d) => persianDigits[parseInt(d)]);
};

const ClockWidget: React.FC = () => {
  const [time, setTime] = useState(new Date());
  const store = getStore();
  const calendarSystem = store.calendarSystem || 'jalali';

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Extract parts for custom layout
  const faDayName = new Intl.DateTimeFormat('fa-AF', { calendar: 'persian', weekday: 'long' }).format(time);
  const faTime = new Intl.DateTimeFormat('fa-AF', { calendar: 'persian', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(time);
  const faMonth = new Intl.DateTimeFormat('fa-AF', { calendar: 'persian', month: 'long' }).format(time);
  const faDay = new Intl.DateTimeFormat('fa-AF', { calendar: 'persian', day: 'numeric' }).format(time);
  const faFullDate = new Intl.DateTimeFormat('fa-AF', { calendar: 'persian', year: 'numeric', month: '2-digit', day: '2-digit' }).format(time);

  const enMonth = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(time);
  const enDay = new Intl.DateTimeFormat('en-US', { day: 'numeric' }).format(time);
  const enFullDate = `${time.getDate()}/${time.getMonth() + 1}/${time.getFullYear()}`;

  return (
    <div className="flex items-center gap-3">
      <button 
        onClick={() => window.location.reload()}
        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-emerald-600 transition-all shadow-sm flex items-center gap-1.5 group"
      >
        <span className="text-xs font-bold whitespace-nowrap">تازه کردن</span>
        <RefreshCcw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
      </button>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 min-w-[320px] relative overflow-hidden group transition-all hover:shadow-md flex flex-col justify-between h-[88px]">
        <div className="flex justify-between items-end w-full">
          <div className="text-2xl font-black text-teal-700 tracking-tighter" dir="ltr">
            {faTime}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-800 text-sm font-bold">{faDayName}</span>
            <Calendar size={14} className="text-slate-300" />
          </div>
        </div>

        <div className="h-[1px] bg-slate-100 w-full my-1"></div>

        <div className="flex justify-between items-center w-full">
          {/* Gregorian Side */}
          <div className={`flex items-center gap-2 transition-all ${calendarSystem === 'gregorian' ? 'scale-110' : 'opacity-40'}`}>
            <span className={`text-xl font-black ${calendarSystem === 'gregorian' ? 'text-blue-600' : 'text-slate-800'}`}>{enDay}</span>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 font-bold leading-none">{enMonth}</span>
              <span className="text-[10px] text-slate-400 font-mono leading-none mt-0.5">{enFullDate}</span>
            </div>
          </div>

          {/* Jalali Side */}
          <div className={`flex items-center gap-2 flex-row-reverse transition-all ${calendarSystem === 'jalali' ? 'scale-110' : 'opacity-40'}`}>
            <span className={`text-xl font-black ${calendarSystem === 'jalali' ? 'text-emerald-600' : 'text-slate-800'}`}>{faDay}</span>
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-slate-500 font-bold leading-none">{faMonth}</span>
              <span className="text-[10px] text-slate-400 font-mono leading-none mt-0.5">{faFullDate}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClockWidget;
