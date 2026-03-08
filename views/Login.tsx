
import React, { useState } from 'react';
import { ShieldCheck, Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { validateLogin } from '../store';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
  companyName: string;
}

const Login: React.FC<LoginProps> = ({ onLogin, companyName }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Slight delay to simulate a real check and show loading state
    setTimeout(() => {
      const user = validateLogin(username, password);
      if (user) {
        onLogin(user);
      } else {
        setError('نام کاربری یا رمز عبور اشتباه است.');
        setLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4" dir="rtl">
      <div className="max-w-md w-full animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-500 text-white rounded-3xl shadow-xl shadow-emerald-500/20 mb-6 rotate-3">
            <ShieldCheck size={40} />
          </div>
          <h1 className="text-3xl font-black text-white mb-2">{companyName}</h1>
          <p className="text-slate-400">سیستم مدیریت فروشات و حسابات دفاتر (ASOAMS)</p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-800/50">
          <div className="p-8">
            <h2 className="text-xl font-bold text-slate-800 mb-6 text-center">ورود به پنل مدیریت</h2>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500 block mr-1">نام کاربری</label>
                <div className="relative">
                  <UserIcon className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    required
                    type="text"
                    autoComplete="username"
                    className="w-full pr-12 pl-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-100 outline-none transition-all"
                    placeholder="نام کاربری خود را وارد کنید"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500 block mr-1">رمز عبور</label>
                <div className="relative">
                  <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    className="w-full pr-12 pl-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-100 outline-none transition-all"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center space-x-reverse space-x-2 p-4 bg-rose-50 text-rose-600 rounded-2xl animate-bounce">
                  <AlertCircle size={18} />
                  <span className="text-xs font-bold">{error}</span>
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl shadow-lg transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-reverse space-x-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <span>ورود به سیستم</span>
                )}
              </button>
            </form>
          </div>
          
          <div className="bg-slate-50 p-6 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-400">در صورت فراموشی رمز عبور با مدیر سیستم تماس بگیرید.</p>
          </div>
        </div>
        
        <div className="mt-8 text-center">
          <p className="text-slate-500 text-xs">تمامی حقوق محفوظ است © {new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
