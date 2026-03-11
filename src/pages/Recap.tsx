import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { api, AttendanceRecord } from '../services/api';
import { format, subMonths, addMonths } from 'date-fns';
import { id } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Loader2, CalendarX, CheckCircle2, LogOut, FileText, HeartPulse, Download } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export function Recap() {
  const { user } = useAuthStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchRecap();
    }
  }, [user, currentDate]);

  const fetchRecap = async () => {
    setIsLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      const res: any = await api.getMonthlyRecap(user, year, month);
      if (res.success) {
        setRecords(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch recap', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrevMonth = () => setCurrentDate(prev => subMonths(prev, 1));
  const handleNextMonth = () => setCurrentDate(prev => addMonths(prev, 1));

  // Group records by date
  const groupedRecords = records.reduce((acc, curr) => {
    if (!acc[curr.date]) acc[curr.date] = [];
    acc[curr.date].push(curr);
    return acc;
  }, {} as Record<string, AttendanceRecord[]>);

  const sortedDates = Object.keys(groupedRecords).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  // Calculate summary
  const summary = records.reduce(
    (acc, curr) => {
      if (curr.type === 'Datang') acc.datang++;
      if (curr.type === 'Pulang') acc.pulang++;
      if (curr.type === 'Izin') acc.izin++;
      if (curr.type === 'Sakit') acc.sakit++;
      if (curr.type === 'Dinas') acc.dinas++;
      return acc;
    },
    { datang: 0, pulang: 0, izin: 0, sakit: 0, dinas: 0 }
  );

  const handleDownloadCSV = () => {
    if (records.length === 0) return;

    const headers = ['Tanggal', 'Waktu', 'Tipe', 'Status', 'Jarak (m)', 'Keterangan'];
    const rows = records.map(record => [
      record.date,
      record.time,
      record.type,
      record.status,
      record.distance !== undefined ? record.distance.toString() : '-',
      record.reason || '-'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Rekap_Absensi_${user?.name?.replace(/\s+/g, '_')}_${format(currentDate, 'MMMM_yyyy', { locale: id })}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      {/* Month Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between transition-colors">
        <button 
          onClick={handlePrevMonth}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="font-semibold text-slate-800 dark:text-slate-100">
          {format(currentDate, 'MMMM yyyy', { locale: id })}
        </h2>
        <button 
          onClick={handleNextMonth}
          disabled={currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear()}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent dark:disabled:hover:bg-transparent"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 rounded-2xl p-4 text-center transition-colors">
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{summary.datang}</p>
          <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mt-1">Datang</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-4 text-center transition-colors">
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{summary.pulang}</p>
          <p className="text-[10px] font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider mt-1">Pulang</p>
        </div>
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20 rounded-2xl p-4 text-center transition-colors">
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{summary.izin}</p>
          <p className="text-[10px] font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider mt-1">Izin</p>
        </div>
        <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 rounded-2xl p-4 text-center transition-colors">
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{summary.sakit}</p>
          <p className="text-[10px] font-medium text-rose-600 dark:text-rose-400 uppercase tracking-wider mt-1">Sakit</p>
        </div>
        <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-2xl p-4 text-center transition-colors col-span-2 sm:col-span-1 md:col-span-1">
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{summary.dinas}</p>
          <p className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mt-1">Dinas</p>
        </div>
      </div>

      {/* Records List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden transition-colors">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Riwayat Kehadiran</h3>
          <button
            onClick={handleDownloadCSV}
            disabled={records.length === 0 || isLoading}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>
        
        <div className="p-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
            </div>
          ) : sortedDates.length === 0 ? (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400 flex flex-col items-center gap-3">
              <CalendarX className="w-10 h-10 text-slate-300 dark:text-slate-600" />
              <p className="text-sm">Belum ada data absensi di bulan ini.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {sortedDates.map(date => {
                const dayRecords = groupedRecords[date];
                const dateObj = new Date(date);
                
                return (
                  <div key={date} className="relative pl-4 border-l-2 border-slate-100 dark:border-slate-800">
                    <div className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-indigo-400 ring-4 ring-white dark:ring-slate-900" />
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                      {format(dateObj, 'EEEE, d MMMM yyyy', { locale: id })}
                    </p>
                    <div className="space-y-2">
                      {dayRecords.map((record, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center",
                              record.type === 'Datang' ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" :
                              record.type === 'Pulang' ? "bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400" :
                              "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400"
                            )}>
                              {record.type === 'Datang' && <CheckCircle2 className="w-4 h-4" />}
                              {record.type === 'Pulang' && <LogOut className="w-4 h-4" />}
                              {(record.type === 'Izin' || record.type === 'Sakit') && <FileText className="w-4 h-4" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Absen {record.type}</p>
                            </div>
                          </div>
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{record.time.substring(0, 5)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
