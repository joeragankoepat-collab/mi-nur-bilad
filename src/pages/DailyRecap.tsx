import React, { useState, useEffect } from 'react';
import { api, AttendanceRecord } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { format, subDays, addDays } from 'date-fns';
import { id } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Loader2, CalendarX, CheckCircle2, LogOut, FileText, HeartPulse } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export function DailyRecap() {
  const { user } = useAuthStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDailyRecap();
    }
  }, [currentDate, user]);

  const fetchDailyRecap = async () => {
    setIsLoading(true);
    try {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      const res: any = await api.getDailyRecap(user, dateStr);
      if (res.success) {
        setRecords(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch daily recap', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrevDay = () => setCurrentDate(prev => subDays(prev, 1));
  const handleNextDay = () => setCurrentDate(prev => addDays(prev, 1));

  const isToday = currentDate.toDateString() === new Date().toDateString();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6 pb-20"
    >
      {/* Date Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between transition-colors">
        <button 
          onClick={handlePrevDay}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
          {format(currentDate, 'EEEE, d MMMM yyyy', { locale: id })}
        </h2>
        <button 
          onClick={handleNextDay}
          disabled={isToday}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent dark:disabled:hover:bg-transparent"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Records List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden transition-colors">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Data Absensi Guru</h3>
        </div>
        
        <div className="p-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400 flex flex-col items-center gap-3">
              <CalendarX className="w-10 h-10 text-slate-300 dark:text-slate-600" />
              <p className="text-sm">Belum ada data absensi pada tanggal ini.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                      record.type === 'Datang' ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" :
                      record.type === 'Pulang' ? "bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400" :
                      record.type === 'Dinas' ? "bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400" :
                      "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400"
                    )}>
                      {record.type === 'Datang' && <CheckCircle2 className="w-5 h-5" />}
                      {record.type === 'Pulang' && <LogOut className="w-5 h-5" />}
                      {(record.type === 'Izin' || record.type === 'Sakit' || record.type === 'Dinas') && <FileText className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{record.name || record.username}</p>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                        {record.type} {record.type === 'Izin' || record.type === 'Sakit' || record.type === 'Dinas' ? (record.reason ? `- ${record.reason}` : '') : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300 shrink-0">{record.time.substring(0, 5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
