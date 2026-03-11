import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, MapPin, X, Loader2, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

interface AttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'Datang' | 'Pulang';
  onSubmit: (data: { location: { lat: number; lng: number }, distance: number, photo: string }) => void;
  isLoading: boolean;
}

// School location from env or default
const SCHOOL_LAT = parseFloat(import.meta.env.VITE_SCHOOL_LAT || '-6.114196248039071');
const SCHOOL_LNG = parseFloat(import.meta.env.VITE_SCHOOL_LNG || '106.2276108127061');
const SCHOOL_LOC = { lat: SCHOOL_LAT, lng: SCHOOL_LNG };
const MAX_DISTANCE = parseInt(import.meta.env.VITE_MAX_DISTANCE || '30', 10); // in meters

// Calculate distance using Haversine formula
function getDistanceFromLatLonInM(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // Radius of the earth in m
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in m
  return Math.round(d);
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export function AttendanceModal({ isOpen, onClose, type, onSubmit, isLoading }: AttendanceModalProps) {
  const { user } = useAuthStore();
  
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  
  const [photo, setPhoto] = useState<string | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (isOpen) {
      startCamera();
      getLocation();
    } else {
      stopCamera();
      // Reset state
      setLocation(null);
      setDistance(null);
      setPhoto(null);
      setLocError(null);
      setCamError(null);
    }
    return () => stopCamera();
  }, [isOpen]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      setCamError('Gagal mengakses kamera. Pastikan izin telah diberikan.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const getLocation = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError('Geolocation tidak didukung oleh browser ini.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLocation({ lat, lng });
        setDistance(getDistanceFromLatLonInM(lat, lng, SCHOOL_LOC.lat, SCHOOL_LOC.lng));
      },
      (error) => {
        setLocError('Gagal mendapatkan lokasi. Pastikan GPS aktif dan izin diberikan.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setPhoto(dataUrl);
        stopCamera();
      }
    }
  };

  const retakePhoto = () => {
    setPhoto(null);
    startCamera();
  };

  const handleSubmit = () => {
    if (location && distance !== null && photo) {
      onSubmit({ location, distance, photo });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden my-auto"
          >
            {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              Form Absen {type}
            </h3>
            <button 
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-6">
            {/* User Info */}
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Nama Pegawai</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{user?.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">NIP</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{user?.nip}</p>
                </div>
              </div>
            </div>

            {/* Location Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-indigo-500" />
                  Live GPS & Jarak
                </h4>
                {distance !== null && (
                  <span className={`text-xs font-bold px-2 py-1 rounded-md ${
                    distance <= MAX_DISTANCE 
                      ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" 
                      : "bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400"
                  }`}>
                    {distance} meter
                  </span>
                )}
              </div>
              
              <div className="bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden h-32 relative border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                {locError ? (
                  <p className="text-xs text-red-500 px-4 text-center">{locError}</p>
                ) : !location ? (
                  <div className="flex flex-col items-center gap-2 text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-xs">Mencari lokasi...</span>
                  </div>
                ) : (
                  <iframe 
                    width="100%" 
                    height="100%" 
                    frameBorder="0" 
                    scrolling="no" 
                    marginHeight={0} 
                    marginWidth={0} 
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.lng-0.005},${location.lat-0.005},${location.lng+0.005},${location.lat+0.005}&layer=mapnik&marker=${location.lat},${location.lng}`}
                    className="opacity-80"
                  ></iframe>
                )}
              </div>
              {distance !== null && distance > MAX_DISTANCE && (
                <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" /> 
                  Anda berada di luar area sekolah (Maks. {MAX_DISTANCE}m).
                </p>
              )}
            </div>

            {/* Camera Section */}
            <div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-2">
                <Camera className="w-4 h-4 text-indigo-500" />
                Live Selfie
              </h4>
              
              <div className="bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden relative border border-slate-200 dark:border-slate-700 aspect-[3/4] flex items-center justify-center">
                {camError ? (
                  <p className="text-xs text-red-500 px-4 text-center">{camError}</p>
                ) : photo ? (
                  <>
                    <img src={photo} alt="Selfie" className="w-full h-full object-cover" />
                    <button 
                      onClick={retakePhoto}
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/60 hover:bg-slate-900/80 text-white px-4 py-2 rounded-full backdrop-blur-md text-sm font-medium flex items-center gap-2 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" /> Ulangi Foto
                    </button>
                  </>
                ) : (
                  <>
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      muted 
                      className="w-full h-full object-cover transform scale-x-[-1]"
                    />
                    <button 
                      onClick={takePhoto}
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-full shadow-lg text-sm font-bold flex items-center gap-2 transition-transform active:scale-95"
                    >
                      <Camera className="w-5 h-5" /> Ambil Foto
                    </button>
                  </>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            </div>
          </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 px-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleSubmit}
                disabled={!location || !photo || isLoading || (distance !== null && distance > MAX_DISTANCE)}
                className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 dark:disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors shadow-sm shadow-indigo-500/30 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Kirim Absen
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
