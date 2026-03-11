import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { api, AttendanceRecord } from '../services/api';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { 
  Clock, 
  Calendar, 
  CheckCircle2, 
  LogOut, 
  FileText, 
  HeartPulse,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { AttendanceModal } from '../components/AttendanceModal';
import { LeaveModal } from '../components/LeaveModal';

export function Dashboard() {
  const { user } = useAuthStore();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalType, setModalType] = useState<'Datang' | 'Pulang' | null>(null);
  const [showIzinSakitModal, setShowIzinSakitModal] = useState(false);

  const todayStr = format(new Date(), 'EEEE, d MMMM yyyy', { locale: id });

  useEffect(() => {
    if (user) {
      fetchStatus();
    }
  }, [user]);

  const fetchStatus = async () => {
    setIsLoading(true);
    try {
      const res: any = await api.getTodayStatus(user);
      if (res.success) {
        setRecords(res.data);
      }
    } catch (err: any) {
      setError('Gagal memuat data absensi hari ini');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAttendance = async (
    type: 'Datang' | 'Pulang' | 'Izin' | 'Sakit' | 'Dinas',
    extraData?: { 
      location?: { lat: number; lng: number }, 
      distance?: number, 
      photo?: string,
      startDate?: string,
      endDate?: string,
      reason?: string,
      attachment?: string | null
    }
  ) => {
    if (!user) return;
    
    setActionLoading(type);
    setError(null);
    try {
      const res: any = await api.recordAttendance(user, type, extraData);
      if (res.success) {
        // Optimistic update
        setRecords(prev => [...prev, res.data]);
        setModalType(null);
        setShowIzinSakitModal(false);
      } else {
        setError(res.message || 'Gagal mencatat absensi');
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan');
    } finally {
      setActionLoading(null);
    }
  };

  const hasRecord = (type: string) => records.some(r => r.type === type);
  const hasAbsence = hasRecord('Izin') || hasRecord('Sakit') || hasRecord('Dinas');
  const hasDatang = hasRecord('Datang');
  const hasPulang = hasRecord('Pulang');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6 pb-20"
    >
      {/* User Info Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 mt-4 transition-colors">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Selamat datang,</p>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{user?.name}</h2>
          </div>
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <UserAvatar name={user?.name || ''} />
          </div>
        </div>

        <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 transition-colors">
          <Calendar className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Hari Ini</p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{todayStr}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl flex items-start gap-3 text-red-600 dark:text-red-400">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <ActionButton 
          icon={<CheckCircle2 className="w-8 h-8" />}
          label="Absen Datang"
          onClick={() => setModalType('Datang')}
          disabled={hasDatang || hasAbsence || !!actionLoading}
          loading={actionLoading === 'Datang'}
          color="emerald"
        />
        <ActionButton 
          icon={<LogOut className="w-8 h-8" />}
          label="Absen Pulang"
          onClick={() => setModalType('Pulang')}
          disabled={!hasDatang || hasPulang || hasAbsence || !!actionLoading}
          loading={actionLoading === 'Pulang'}
          color="blue"
        />
        <ActionButton 
          icon={<FileText className="w-8 h-8" />}
          label="Izin / Sakit"
          onClick={() => setShowIzinSakitModal(true)}
          disabled={hasDatang || hasAbsence || !!actionLoading}
          loading={actionLoading === 'Izin' || actionLoading === 'Sakit'}
          color="amber"
        />
        <LinkButton 
          to="/daily-recap"
          icon={<Calendar className="w-8 h-8" />}
          label="Rekap Harian"
          color="indigo"
        />
        <div className="col-span-2">
          <LinkButton 
            to="/recap"
            icon={<FileText className="w-8 h-8" />}
            label="Rekap Bulanan"
            color="indigo"
          />
        </div>
      </div>

      {/* Attendance Modal */}
      <AttendanceModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType || 'Datang'}
        onSubmit={(data) => handleAttendance(modalType!, data)}
        isLoading={!!actionLoading}
      />

      {/* Izin/Sakit Modal */}
      <LeaveModal
        isOpen={showIzinSakitModal}
        onClose={() => setShowIzinSakitModal(false)}
        onSubmit={(data) => {
          const { type, ...extraData } = data;
          handleAttendance(type, extraData);
        }}
        isLoading={!!actionLoading}
      />

    </motion.div>
  );
}

function UserAvatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return <span className="font-bold text-lg">{initials}</span>;
}

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled: boolean;
  loading: boolean;
  color: 'emerald' | 'blue' | 'amber' | 'rose';
}

function ActionButton({ icon, label, onClick, disabled, loading, color }: ActionButtonProps) {
  const colorStyles = {
    emerald: "bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white shadow-emerald-500/30 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500",
    blue: "bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white shadow-blue-500/30 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500",
    amber: "bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 text-white shadow-amber-500/30 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500",
    rose: "bg-rose-500 hover:bg-rose-600 dark:bg-rose-600 dark:hover:bg-rose-700 text-white shadow-rose-500/30 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex flex-col items-center justify-center gap-3 p-6 rounded-2xl transition-all shadow-lg active:scale-95",
        colorStyles[color],
        disabled && "shadow-none border border-slate-200 dark:border-slate-700 cursor-not-allowed"
      )}
    >
      {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : icon}
      <span className="font-semibold text-base">{label}</span>
    </button>
  );
}

interface LinkButtonProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  color: 'indigo';
}

function LinkButton({ to, icon, label, color }: LinkButtonProps) {
  const colorStyles = {
    indigo: "bg-indigo-500 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white shadow-indigo-500/30",
  };

  return (
    <Link
      to={to}
      className={cn(
        "flex flex-col items-center justify-center gap-3 p-6 rounded-2xl transition-all shadow-lg active:scale-95",
        colorStyles[color]
      )}
    >
      {icon}
      <span className="font-semibold text-base">{label}</span>
    </Link>
  );
}
