
import React from 'react';
import { motion } from 'motion/react';

interface StatsCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: 'blue' | 'emerald' | 'rose' | 'amber';
  trend?: string;
  trendUp?: boolean;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon, color, trend, trendUp }) => {
  const colorSchemes = {
    blue: {
      bg: 'bg-blue-50/50',
      iconBg: 'bg-blue-500',
      text: 'text-blue-600',
      border: 'border-blue-100',
      glow: 'shadow-blue-200/50'
    },
    emerald: {
      bg: 'bg-emerald-50/50',
      iconBg: 'bg-emerald-500',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
      glow: 'shadow-emerald-200/50'
    },
    rose: {
      bg: 'bg-rose-50/50',
      iconBg: 'bg-rose-500',
      text: 'text-rose-600',
      border: 'border-rose-100',
      glow: 'shadow-rose-200/50'
    },
    amber: {
      bg: 'bg-amber-50/50',
      iconBg: 'bg-amber-500',
      text: 'text-amber-600',
      border: 'border-amber-100',
      glow: 'shadow-amber-200/50'
    }
  };

  const scheme = colorSchemes[color];

  return (
    <motion.div 
      whileHover={{ y: -4, scale: 1.02 }}
      className={`relative overflow-hidden bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-between h-full group transition-all duration-300 hover:shadow-xl ${scheme.glow}`}
    >
      {/* Decorative background element */}
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${scheme.bg} blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
      
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-2xl ${scheme.iconBg} text-white shadow-lg ${scheme.glow} transition-transform duration-300 group-hover:scale-110`}>
          {React.cloneElement(icon as React.ReactElement, { size: 24, strokeWidth: 2.5 })}
        </div>
        {trend && (
          <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black tracking-tight ${trendUp ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            {trendUp ? '↑' : '↓'} {trend}
          </div>
        )}
      </div>

      <div>
        <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest mb-1">{title}</p>
        <div className="flex items-baseline gap-2">
          <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-none">{value}</h3>
        </div>
      </div>

      {/* Progress bar or subtle indicator at bottom */}
      <div className="mt-4 h-1 w-full bg-slate-50 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: '60%' }}
          transition={{ duration: 1, delay: 0.5 }}
          className={`h-full rounded-full ${scheme.iconBg} opacity-30`}
        ></motion.div>
      </div>
    </motion.div>
  );
};

export default StatsCard;
