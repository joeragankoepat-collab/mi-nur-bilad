/// <reference types="vite/client" />
import { format } from 'date-fns';

const SCRIPT_URL = import.meta.env.VITE_GAS_URL || '';

const parseDate = (val: any): string => {
  if (!val) return '';
  if (typeof val === 'string') {
    if (val.includes('T')) {
      return format(new Date(val), 'yyyy-MM-dd');
    }
    return val.substring(0, 10);
  }
  try {
    return format(new Date(val), 'yyyy-MM-dd');
  } catch (e) {
    return '';
  }
};

const parseTime = (val: any): string => {
  if (!val) return '';
  if (typeof val === 'string') {
    if (val.includes('T')) {
      return format(new Date(val), 'HH:mm');
    }
    return val.substring(0, 5);
  }
  try {
    return format(new Date(val), 'HH:mm');
  } catch (e) {
    return '';
  }
};

export interface AttendanceRecord {
  date: string;
  time: string;
  type: 'Datang' | 'Pulang' | 'Izin' | 'Sakit' | 'Dinas';
  status: string;
  location?: { lat: number; lng: number };
  distance?: number;
  photo?: string;
  startDate?: string;
  endDate?: string;
  reason?: string;
  attachment?: string | null;
  username?: string;
  name?: string;
}

export const api = {
  login: async (username: string, password: string) => {
    if (!SCRIPT_URL) throw new Error('VITE_GAS_URL belum diatur di .env');
    
    try {
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'login', username, password }),
      });
      const result = await response.json();
      if (result.status === 'success') {
        return { success: true, data: {
          username: result.data.username,
          name: result.data.namaLengkap,
          nip: result.data.nip,
          jabatan: result.data.jabatan,
          urlAvatar: result.data.urlAvatar,
          unitKerja: result.data.unitKerja,
          statusPegawai: result.data.statusPegawai
        }};
      } else {
        throw new Error(result.message || 'Login gagal');
      }
    } catch (error: any) {
      console.error('API Error:', error);
      throw new Error(error.message || 'Gagal terhubung ke server');
    }
  },

  recordAttendance: async (
    user: any, 
    type: 'Datang' | 'Pulang' | 'Izin' | 'Sakit' | 'Dinas',
    extraData?: any
  ) => {
    if (!SCRIPT_URL) throw new Error('VITE_GAS_URL belum diatur di .env');

    try {
      let payload: any = {};
      
      if (type === 'Datang' || type === 'Pulang') {
        let koordinat = '';
        if (extraData?.location) {
          koordinat = `${extraData.location.lat},${extraData.location.lng}`;
        }
        
        payload = {
          action: 'absen',
          nip: user.nip,
          nama: user.name,
          type: type,
          koordinat: koordinat,
          jarak: extraData?.distance || 0,
          fotoBase64: extraData?.photo || '',
          fotoName: `${type}_${user.name}.jpg`
        };
      } else {
        // Izin / Sakit / Dinas
        payload = {
          action: 'izin',
          nip: user.nip,
          nama: user.name,
          jenisIzin: type,
          tglMulai: extraData?.startDate || '',
          tglSelesai: extraData?.endDate || '',
          alasan: extraData?.reason || '',
          buktiBase64: extraData?.attachment || '',
          buktiName: `${type}_${user.name}.jpg`
        };
      }

      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      
      if (result.status === 'success') {
        const now = new Date();
        const recordData: AttendanceRecord = {
          date: format(now, 'yyyy-MM-dd'),
          time: format(now, 'HH:mm'),
          type: type,
          status: type === 'Datang' || type === 'Pulang' ? 'Berhasil' : 'Disetujui',
          distance: extraData?.distance,
          photo: extraData?.photo,
          reason: extraData?.reason,
          attachment: extraData?.attachment
        };
        return { success: true, data: recordData };
      } else {
        throw new Error(result.message || 'Gagal mencatat absensi');
      }
    } catch (error: any) {
      console.error('API Error:', error);
      throw new Error(error.message || 'Gagal mencatat absensi');
    }
  },

  getTodayStatus: async (user: any) => {
    if (!SCRIPT_URL) return { success: true, data: [] };
    
    try {
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'getRekap', nip: user.nip }),
      });
      const result = await response.json();
      
      if (result.status === 'success') {
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        
        const absensi = result.data.absensi || [];
        const todayRecords = absensi.filter((r: any) => {
          const recordDateStr = parseDate(r.Tanggal);
          return recordDateStr === todayStr;
        }).map((r: any) => ({
          date: parseDate(r.Tanggal),
          time: parseTime(r.Waktu),
          type: r.Type,
          status: 'Berhasil',
          distance: r.Jarak,
          photo: r['Link Foto']
        }));
        
        return { success: true, data: todayRecords };
      }
      return { success: true, data: [] };
    } catch (error) {
      console.error('API Error:', error);
      return { success: true, data: [] };
    }
  },

  getMonthlyRecap: async (user: any, year: number, month: number) => {
    if (!SCRIPT_URL) return { success: true, data: [] };
    
    try {
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'getRekap', nip: user.nip }),
      });
      const result = await response.json();
      
      if (result.status === 'success') {
        const absensi = result.data.absensi || [];
        const izin = result.data.izin || [];
        
        const allRecords: AttendanceRecord[] = [];
        
        absensi.forEach((r: any) => {
          const recordDateStr = parseDate(r.Tanggal);
          const [y, m] = recordDateStr.split('-');
          if (parseInt(y) === year && parseInt(m) === month) {
            allRecords.push({
              date: recordDateStr,
              time: parseTime(r.Waktu),
              type: r.Type,
              status: 'Berhasil',
              distance: r.Jarak,
              photo: r['Link Foto']
            });
          }
        });
        
        izin.forEach((r: any) => {
          const recordDateStr = parseDate(r['Tgl Mulai']);
          const [y, m] = recordDateStr.split('-');
          if (parseInt(y) === year && parseInt(m) === month) {
            allRecords.push({
              date: recordDateStr,
              time: '00:00', // Izin doesn't have specific time
              type: r['Jenis Izin'],
              status: 'Disetujui',
              reason: r.Alasan,
              attachment: r['Link Bukti']
            });
          }
        });
        
        return { success: true, data: allRecords };
      }
      return { success: true, data: [] };
    } catch (error) {
      console.error('API Error:', error);
      return { success: true, data: [] };
    }
  },

  getDailyRecap: async (user: any, dateStr: string) => {
    if (!SCRIPT_URL) return { success: true, data: [] };
    
    try {
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'getDailyRekapAll', dateStr: dateStr }),
      });
      const result = await response.json();
      
      if (result.status === 'success') {
        const absensi = result.data.absensi || [];
        const izin = result.data.izin || [];
        
        const allRecords: AttendanceRecord[] = [];
        
        absensi.forEach((r: any) => {
          allRecords.push({
            date: parseDate(r.Tanggal),
            time: parseTime(r.Waktu),
            type: r.Type,
            status: 'Berhasil',
            distance: r.Jarak,
            photo: r['Link Foto'],
            name: r.Nama || r.nama,
            username: r.NIP || r.nip
          });
        });
        
        izin.forEach((r: any) => {
          allRecords.push({
            date: parseDate(r['Tgl Mulai']),
            time: '00:00',
            type: r['Jenis Izin'],
            status: 'Disetujui',
            reason: r.Alasan,
            attachment: r['Link Bukti'],
            name: r.Nama || r.nama,
            username: r.NIP || r.nip
          });
        });
        
        return { success: true, data: allRecords };
      }
      return { success: true, data: [] };
    } catch (error) {
      console.error('API Error:', error);
      return { success: true, data: [] };
    }
  }
};
