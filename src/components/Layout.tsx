import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Home, User, FileText } from 'lucide-react';
import { cn } from '../lib/utils';

export function Layout() {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors">
      <header className="bg-white dark:bg-slate-900 shadow-sm dark:shadow-slate-900/50 sticky top-0 z-10 border-b border-transparent dark:border-slate-800 transition-colors">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center overflow-hidden">
              <img src="https://freeimghost.com/images/2026/03/11/Gemini_Generated_Image_jn0imkjn0imkjn0i10fe0a3cdeda2e71.png" alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <h1 className="font-semibold text-slate-800 dark:text-slate-100">Absensi Guru</h1>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto p-4 flex flex-col pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-20 transition-colors">
        <div className="max-w-md mx-auto flex justify-around p-2 pb-safe">
          <Link 
            to="/" 
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-xl min-w-[4rem] transition-colors",
              location.pathname === '/' ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            )}
          >
            <Home className="w-6 h-6" />
            <span className="text-[10px] font-medium">Beranda</span>
          </Link>
          <Link 
            to="/recap" 
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-xl min-w-[4rem] transition-colors",
              (location.pathname === '/recap' || location.pathname === '/daily-recap') ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            )}
          >
            <FileText className="w-6 h-6" />
            <span className="text-[10px] font-medium">Rekap</span>
          </Link>
          <Link 
            to="/profile" 
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-xl min-w-[4rem] transition-colors",
              location.pathname === '/profile' ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            )}
          >
            <User className="w-6 h-6" />
            <span className="text-[10px] font-medium">Profil</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
