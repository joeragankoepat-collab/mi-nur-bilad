import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Coffee, X, Calendar as CalendarIcon, Image as ImageIcon, Check, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { cn } from '../lib/utils';

export type LeaveType = 'Izin' | 'Sakit' | 'Dinas';

interface LeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    attachment: string | null;
  }) => void;
  isLoading: boolean;
}

export function LeaveModal({ isOpen, onClose, onSubmit, isLoading }: LeaveModalProps) {
  const { user } = useAuthStore();
  const [type, setType] = useState<LeaveType>('Izin');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachment(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    if (startDate && endDate && reason) {
      onSubmit({ type, startDate, endDate, reason, attachment });
    }
  };

  const isFormValid = startDate && endDate && reason;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-[#111827] rounded-3xl w-full max-w-md shadow-2xl border border-slate-800 overflow-hidden my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 pb-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                  <Coffee className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  Pengajuan Izin
                </h3>
              </div>
              <button 
                onClick={onClose}
                className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 transition-colors text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 pt-2 space-y-6">
              {/* User Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                  <p className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Identitas Guru</p>
                  <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                  <p className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">NIP (Verified)</p>
                  <p className="text-sm font-medium text-blue-400 truncate">{user?.nip}</p>
                </div>
              </div>

              {/* Segmented Control */}
              <div className="flex p-1 bg-slate-800/50 rounded-2xl border border-slate-700/50">
                {(['Izin', 'Sakit', 'Dinas'] as LeaveType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setType(t)}
                    className={cn(
                      "flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all",
                      type === t 
                        ? "bg-blue-600 text-white shadow-md" 
                        : "text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-[10px] font-bold text-blue-400 mb-2 uppercase tracking-wider">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    Tgl Mulai
                  </label>
                  <div className="relative">
                    <input 
                      type="date" 
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all appearance-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-[10px] font-bold text-blue-400 mb-2 uppercase tracking-wider">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    Tgl Selesai
                  </label>
                  <div className="relative">
                    <input 
                      type="date" 
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all appearance-none"
                    />
                  </div>
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-[10px] font-bold text-blue-400 mb-2 uppercase tracking-wider">
                  Keterangan / Alasan
                </label>
                <textarea 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Tuliskan detail pengajuan izin..."
                  className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl px-4 py-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none h-28"
                />
              </div>

              {/* Attachment */}
              <div>
                <label className="block text-[10px] font-bold text-blue-400 mb-2 uppercase tracking-wider">
                  Lampiran (Optional)
                </label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700/50 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-blue-500/50 hover:bg-slate-800/30 transition-all relative overflow-hidden"
                >
                  {attachment ? (
                    <img src={attachment} alt="Attachment" className="absolute inset-0 w-full h-full object-cover opacity-50" />
                  ) : null}
                  <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center text-slate-400 relative z-10">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-slate-500 relative z-10">
                    {attachment ? 'Klik untuk mengganti foto' : 'Klik untuk pilih foto dari galeri'}
                  </p>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden" 
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={!isFormValid || isLoading}
                className="w-full py-4 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    Kirim Pengajuan
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
