'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { User, Lock, ArrowLeft, AlertCircle, CheckCircle2, BookUser, PlusCircle, Trash2 } from 'lucide-react';
import ThemeToggle from '../../../components/ThemeToggle';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nisList, setNisList] = useState(['']); // State array untuk menampung banyak NIS
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Password dan konfirmasi password tidak cocok.');
      return;
    }

    if (password.length < 6) {
      setError('Password minimal harus 6 karakter.');
      return;
    }
    // Validasi agar tidak ada input NIS yang kosong
    if (nisList.some(nis => nis.trim() === '')) {
      setError('Semua kolom NIS Murid harus diisi.');
      return;
    }

    setIsLoading(true);
    
    try {
      const payload = {
        username: username,
        password: password,
        role: 'orang_tua',
        student_nis: nisList.map(n => n.trim()).filter(n => n !== '')
      };

      const response = await axios.post('http://localhost:3000/api/auth/register', payload);

      setSuccess(response.data.message + ' Anda akan diarahkan ke halaman login.');

      setTimeout(() => {
        router.push('/login');
      }, 3000);

    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Gagal mendaftar. Terjadi kesalahan pada server.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Fungsi untuk mengubah nilai NIS pada index tertentu
  const handleNisChange = (index, value) => {
    const newNisList = [...nisList];
    newNisList[index] = value;
    setNisList(newNisList);
  };

  // Fungsi untuk menambah input NIS baru
  const addNisInput = () => {
    setNisList([...nisList, '']);
  };

  // Fungsi untuk menghapus input NIS pada index tertentu
  const removeNisInput = (index) => {
    setNisList(nisList.filter((_, i) => i !== index));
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
            Pendaftaran Akun Wali Murid untuk Pemantauan Siswa
          </p>
        </div>
      </div>

      {/* --- Kolom Kanan: Form Register --- */}
      <div className="w-full md:w-1/2 bg-white dark:bg-slate-900 flex flex-col justify-center px-8 sm:px-16 lg:px-24 py-12 z-10 overflow-y-auto transition-colors">
        
        <div className="w-full max-w-md mx-auto">
          {/* Logo & Nama Aplikasi */}
          <div className="flex items-center gap-3 mb-8">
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
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mb-1.5">
              Daftar Akun Wali Murid
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Isi data di bawah ini untuk menghubungkan akun dengan NIS siswa.
            </p>
          </div>

          {/* Pesan Error */}
          {error && (
            <div className="mb-5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-lg p-3 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Pesan Sukses */}
          {success && (
            <div className="mb-5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-sm rounded-lg p-3 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleRegister} className="space-y-4">
            
            {/* Input Username */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">Username</label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-slate-400 dark:text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Buat username"
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                  required
                />
              </div>
            </div>

            {/* Input Password & Konfirmasi (Bersebelahan) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">Password</label>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-slate-400 dark:text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter" className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500" required />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">Konfirmasi Password</label>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-slate-400 dark:text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Ulangi password" className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500" required />
                </div>
              </div>
            </div>

            {/* Input NIS Murid (Dinamis) */}
            <div className="space-y-2.5 pt-1">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">NIS Siswa</label>
              {nisList.map((nis, index) => (
                <div key={index} className="relative flex items-center">
                  <div className="absolute left-3.5 text-slate-400 dark:text-slate-500">
                    <BookUser className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={nis}
                    onChange={(e) => handleNisChange(index, e.target.value)}
                    placeholder={`NIS Anak ke-${index + 1}`}
                    className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                    required
                  />
                  {/* Tombol Hapus hanya muncul jika ada lebih dari 1 input */}
                  {nisList.length > 1 && (
                    <button type="button" onClick={() => removeNisInput(index)} className="absolute right-3 text-slate-400 hover:text-red-500 transition-colors cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              {/* Tombol Tambah Anak */}
              <button
                type="button"
                onClick={addNisInput}
                className="w-full py-2 px-4 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-400 font-medium rounded-lg border border-dashed border-slate-300 dark:border-slate-600 transition-colors flex justify-center items-center gap-2 text-sm cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Tambah NIS Anak
              </button>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 space-y-3">
              <button type="submit" disabled={isLoading || success} className="w-full py-2.5 px-5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors flex justify-center items-center disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer">
                {isLoading ? 'Memproses...' : 'Daftar Akun'}
              </button>
              
              <Link href="/login" className="w-full py-2.5 px-5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-lg transition-colors flex justify-center items-center gap-2">
                <ArrowLeft className="w-4 h-4" /> Kembali ke Halaman Masuk
              </Link>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
