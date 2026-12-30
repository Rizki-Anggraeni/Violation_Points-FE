'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { User, Lock } from 'lucide-react';
import ThemeToggle from '../../../components/ThemeToggle';

const ADMIN_WHATSAPP_NUMBER = '6286871816801';
const REMEMBERED_USERNAME_KEY = 'remembered_username';
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Bersihkan token localStorage jika session cookie sudah habis/browser ditutup
    const hasTokenCookie = document.cookie.split(';').some((c) => c.trim().startsWith('token='));
    if (!hasTokenCookie) {
      localStorage.removeItem('token');
    }

    const savedUsername = localStorage.getItem(REMEMBERED_USERNAME_KEY);
    if (savedUsername) {
      const timer = setTimeout(() => {
        setUsername(savedUsername);
        setRememberMe(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const trimmedUsername = username.trim();
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
      const response = await axios.post(`${apiBase}/auth/login`, {
        username: trimmedUsername,
        password,
        rememberMe,
      });

      const { token, maxAgeSeconds } = response.data;

      // Simpan atau hapus username yang diingat sesuai pilihan Remember Me
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_USERNAME_KEY, trimmedUsername);
      } else {
        localStorage.removeItem(REMEMBERED_USERNAME_KEY);
      }

      // Simpan token JWT ke localStorage dan Cookie
      // Remember Me aktif -> persistent cookie (30 hari); tidak aktif -> session cookie (hilang saat browser ditutup)
      localStorage.setItem('token', token);
      if (rememberMe) {
        const cookieMaxAge = maxAgeSeconds || THIRTY_DAYS_SECONDS;
        document.cookie = `token=${token}; path=/; max-age=${cookieMaxAge}; SameSite=Lax`;
      } else {
        document.cookie = `token=${token}; path=/; SameSite=Lax`;
      }

      // Decode JWT untuk mendapatkan role
      const payloadBase64 = token.split('.')[1];
      const decodedPayload = JSON.parse(atob(payloadBase64));
      const userRole = decodedPayload.role;

      // Arahkan user sesuai dengan role-nya
      if (userRole === 'superadmin') {
        router.push('/dashboard/superadmin/staff');
      } else if (userRole === 'orang_tua') {
        router.push('/dashboard/wali-murid');
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Terjadi kesalahan pada server. Silakan coba lagi nanti.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex relative transition-colors">
      
      {/* Theme Toggle Button di Pojok Kanan Atas */}
      <div className="absolute top-6 right-6 z-30">
        <ThemeToggle />
      </div>

      {/* --- Kolom Kiri: Ilustrasi Sekolah (Tersembunyi di Mobile) --- */}
      <div className="hidden md:flex md:w-1/2 bg-slate-100 dark:bg-slate-900/70 flex-col items-center justify-center p-10 relative border-r border-slate-200 dark:border-slate-800">
        <div className="w-full max-w-md relative aspect-4/3 mb-6">
          <Image
            src="/images/sekolah.png"
            alt="Ilustrasi Sekolah"
            fill
            className="object-contain"
            priority
          />
        </div>
        <div className="text-center max-w-sm">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            SMK Negeri Pringsurat
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Sistem Informasi Pencatatan Poin Pelanggaran &amp; Presensi Siswa
          </p>
        </div>
      </div>

      {/* --- Kolom Kanan: Form Login --- */}
      <div className="w-full md:w-1/2 bg-white dark:bg-slate-900 flex flex-col justify-center px-8 sm:px-16 lg:px-24 py-12 lg:py-16 z-10 transition-colors">
        
        <div className="w-full max-w-md mx-auto">
          {/* Logo & Nama Aplikasi */}
          <div className="flex items-center gap-3 mb-10">
            <div className="relative w-10 h-10 shrink-0">
              <Image 
                src="/images/Logo-SMK.png" 
                alt="Logo SMK" 
                fill 
                className="object-contain"
              />
            </div>
            <div>
              <span className="font-bold text-base text-slate-800 dark:text-slate-100 block leading-tight">
                SMKN Pringsurat
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Sistem Poin Pelanggaran Siswa
              </span>
            </div>
          </div>

          {/* Typography */}
          <div className="mb-7">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mb-1.5">
              Masuk ke Sistem
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Masukkan username dan password akun Anda untuk melanjutkan.
            </p>
          </div>

          {/* Pesan Error */}
          {error && (
            <div className="mb-5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            
            {/* Input Email / NIS / Username */}
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                Username / NIS
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-slate-400 dark:text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username Anda"
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                  required
                />
              </div>
            </div>

            {/* Input Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                Password
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-slate-400 dark:text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                  required
                />
              </div>
            </div>

            {/* Row Pilihan */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setRememberMe(checked);
                    if (!checked) {
                      localStorage.removeItem(REMEMBERED_USERNAME_KEY);
                    }
                  }}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600/30 cursor-pointer"
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  Ingat saya
                </span>
              </label>
              <a
                href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  username.trim()
                    ? `Halo Admin SMKN Pringsurat, saya lupa password akun Sistem Poin Pelanggaran dengan username "${username.trim()}". Mohon bantuannya untuk reset password.`
                    : 'Halo Admin SMKN Pringsurat, saya lupa password akun Sistem Poin Pelanggaran. Mohon bantuannya untuk reset password.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Lupa password?
              </a>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-3">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-2.5 px-5 bg-[#1b2a41] hover:bg-[#142033] text-white text-sm font-semibold rounded-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center cursor-pointer"
              >
                {isLoading ? (
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  'Masuk'
                )}
              </button>
              <Link
                href="/register"
                className="flex-1 py-2.5 px-5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-sm transition-colors flex justify-center items-center"
              >
                Daftar Akun
              </Link>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
