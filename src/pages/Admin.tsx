import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Upload, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { Navigate } from 'react-router-dom';

const SCRIPT_URL = import.meta.env.VITE_GAS_URL || '';

export function Admin() {
  const { user } = useAuthStore();
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Only allow if role is Admin or similar (you can adjust this logic)
  if (user?.jabatan?.toLowerCase() !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setMessage(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage({ type: 'error', text: 'Pilih file CSV terlebih dahulu' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const text = await file.text();
      // Simple CSV parser (assuming comma separated and no commas inside quotes for simplicity)
      // For production, consider using a proper CSV parsing library like papaparse
      const rows = text.split('\n').map(row => row.split(',').map(cell => cell.trim()));
      
      // Remove empty rows
      const validRows = rows.filter(row => row.length > 1 && row.some(cell => cell !== ''));

      if (!SCRIPT_URL) throw new Error('VITE_GAS_URL belum diatur di .env');

      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'uploadUsers',
          csvData: validRows
        })
      });

      const result = await response.json();

      if (result.status === 'success') {
        setMessage({ type: 'success', text: 'Data guru berhasil diupdate dari CSV' });
        setFile(null);
      } else {
        throw new Error(result.message || 'Gagal mengupload data');
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      setMessage({ type: 'error', text: error.message || 'Terjadi kesalahan saat membaca atau mengirim file' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6 pb-20"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 mt-4 transition-colors">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Panel Admin</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Upload file CSV untuk memperbarui data guru (sheet users). Pastikan format kolom sesuai dengan template.
        </p>

        {message && (
          <div className={`p-4 rounded-xl flex items-start gap-3 mb-6 ${
            message.type === 'success' 
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20' 
              : 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-500/20'
          }`}>
            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
            <p className="text-sm font-medium">{message.text}</p>
          </div>
        )}

        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
          <input 
            type="file" 
            accept=".csv" 
            onChange={handleFileChange}
            className="hidden" 
            id="csv-upload"
          />
          <label 
            htmlFor="csv-upload"
            className="cursor-pointer flex flex-col items-center gap-4"
          >
            <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-500 rounded-full flex items-center justify-center">
              <Upload className="w-8 h-8" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {file ? file.name : 'Pilih File CSV'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Format: Username, Password, Nama Lengkap, NIP, Jabatan, Url Avatar, Unit Kerja, Status Pegawai
              </p>
            </div>
          </label>
        </div>

        <button
          onClick={handleUpload}
          disabled={!file || isLoading}
          className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
          <span>Upload & Update Data</span>
        </button>
      </div>
    </motion.div>
  );
}
