'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Database,
  BarChart3,
  LogOut,
  ChevronDown,
  ChevronUp,
  X,
  CheckSquare,
  FileText,
  Table,
  Key,
  Activity,
  ShieldCheck,
  UserCog,
  School,
  Users
} from 'lucide-react';
import ChangePassword from './ChangePassword';

export default function Sidebar({ role, onLogout, isOpen, setIsOpen }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openDropdowns, setOpenDropdowns] = useState({
    master: false,
    laporan: false
  });
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const toggleDropdown = (key) => {
    setOpenDropdowns((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Pengecekan role: superadmin memiliki panel khusus terpisah dari operasional BK/harian
  const isSuperadmin = role === 'superadmin';
  const isMasterVisible = !isSuperadmin && (role === 'admin' || role === 'bk' || role === 'guru_bk' || role === 'guru' || role === 'wali_kelas');
  const canSeeTeachers = !isSuperadmin && (role === 'admin' || role === 'bk' || role === 'guru_bk');
  const isBKorAdmin = !isSuperadmin && (role === 'admin' || role === 'bk' || role === 'guru_bk');
  const canInputAttendance = !isSuperadmin && (role === 'admin' || role === 'guru' || role === 'wali_kelas' || role === 'sekretaris');

  return (
    <>
      <aside className={`fixed lg:static shrink-0 inset-y-0 left-0 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-50 shadow-sm transform transition-all duration-300 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo & Nama Instansi */}
        <div className="flex flex-col items-center justify-center py-6 border-b border-slate-100 dark:border-slate-800 relative">
          <button onClick={() => setIsOpen && setIsOpen(false)} className="absolute top-4 right-4 lg:hidden text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X size={20} />
          </button>
          <Image src="/images/Logo-SMK.png" alt="Logo SMKN Pringsurat" width={56} height={56} className="w-14 h-14 object-contain mb-2 drop-shadow-sm" priority />
          <span className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">SMKN Pringsurat</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Sistem Poin Pelanggaran</span>
        </div>

        {/* Menu Navigasi */}
        <div className="flex-1 overflow-y-auto py-6 custom-scrollbar">
          <nav className="space-y-2 px-4" suppressHydrationWarning>
            {isSuperadmin ? (
              <>
                <div className="px-3 pb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Panel Superadmin</span>
                </div>

                {/* Kelola Staff */}
                <Link
                  href="/dashboard/superadmin/staff"
                  onClick={() => setIsOpen && setIsOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    pathname.startsWith('/dashboard/superadmin/staff') || pathname.startsWith('/dashboard/superadmin/bk-accounts')
                      ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <UserCog className={`w-5 h-5 mr-3 transition-colors ${pathname.startsWith('/dashboard/superadmin/staff') || pathname.startsWith('/dashboard/superadmin/bk-accounts') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400'}`} />
                  <span className="text-sm font-medium">Kelola Staff</span>
                </Link>

                {/* Akun Wali Murid */}
                <Link
                  href="/dashboard/superadmin/parents"
                  onClick={() => setIsOpen && setIsOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    pathname.startsWith('/dashboard/superadmin/parents')
                      ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className={`w-5 h-5 mr-3 transition-colors ${pathname.startsWith('/dashboard/superadmin/parents') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400'}`} />
                  <span className="text-sm font-medium">Akun Wali Murid</span>
                </Link>

                {/* Kelola Kelas */}
                <Link
                  href="/dashboard/superadmin/classes"
                  onClick={() => setIsOpen && setIsOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    pathname.startsWith('/dashboard/superadmin/classes')
                      ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <School className={`w-5 h-5 mr-3 transition-colors ${pathname.startsWith('/dashboard/superadmin/classes') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400'}`} />
                  <span className="text-sm font-medium">Kelola Kelas</span>
                </Link>
              </>
            ) : (
              <>
            {/* Dashboard */}
            <Link
              href="/dashboard"
              onClick={() => setIsOpen && setIsOpen(false)}
              className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                pathname === '/dashboard' 
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' 
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className={`w-5 h-5 mr-3 transition-colors ${pathname === '/dashboard' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400'}`} />
              <span className="text-sm font-medium">Dashboard</span>
            </Link>

            {/* Dropdown Data Master */}
            {isMasterVisible && (
              <div className="space-y-1">
                <button
                  onClick={() => toggleDropdown('master')}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200 group text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center">
                    <Database className="w-5 h-5 mr-3 text-slate-400 dark:text-slate-500 transition-colors group-hover:text-blue-500 dark:group-hover:text-blue-400" />
                    <span className="text-sm font-medium">Data Master</span>
                  </div>
                  {openDropdowns.master ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>
                
                {/* Isi Dropdown Data Master */}
                {openDropdowns.master && (
                  <div className="relative pl-11 pr-3 py-1 space-y-1 mt-1">
                    {/* Garis vertikal indikator */}
                    <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700"></div>
                    
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/students" className={`block px-3 py-2 text-sm rounded-md transition-colors relative ${pathname.startsWith('/dashboard/students') ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'}`}>Data Siswa</Link>
                    {canSeeTeachers && <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/teachers" className={`block px-3 py-2 text-sm rounded-md transition-colors relative ${pathname.startsWith('/dashboard/teachers') ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'}`}>Data Wali Kelas</Link>}
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/classes" className={`block px-3 py-2 text-sm rounded-md transition-colors relative ${pathname.startsWith('/dashboard/classes') ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'}`}>Data Kelas & Jadwal</Link>
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/violation-rules" className={`block px-3 py-2 text-sm rounded-md transition-colors relative ${pathname.startsWith('/dashboard/violation-rules') ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'}`}>Aturan Pelanggaran</Link>
                  </div>
                )}
              </div>
            )}

            {/* Menu Input Presensi */}
            {canInputAttendance && (
              <Link
                href="/dashboard/attendances"
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  pathname.startsWith('/dashboard/attendances') 
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' 
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CheckSquare className={`w-5 h-5 mr-3 transition-colors ${pathname.startsWith('/dashboard/attendances') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400'}`} />
                <span className="text-sm font-medium">Input Presensi</span>
              </Link>
            )}

            {/* Menu Khusus Guru BK & Admin: Deteksi Kerawanan Siswa (KNN) */}
            {isBKorAdmin && (
              <Link
                href="/dashboard/student-risk"
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  pathname.startsWith('/dashboard/student-risk') 
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-semibold' 
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Activity className={`w-5 h-5 mr-3 transition-colors ${pathname.startsWith('/dashboard/student-risk') ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-indigo-500 dark:group-hover:text-indigo-400'}`} />
                <div className="flex items-center justify-between w-full">
                  <span className="text-sm font-medium">Deteksi Kerawanan</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-md">KNN</span>
                </div>
              </Link>
            )}

            {/* Dropdown Laporan */}
            <div className="space-y-1">
              <button
                onClick={() => toggleDropdown('laporan')}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200 group text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              >
                <div className="flex items-center">
                  <BarChart3 className="w-5 h-5 mr-3 text-slate-400 dark:text-slate-500 transition-colors group-hover:text-blue-500 dark:group-hover:text-blue-400" />
                  <span className="text-sm font-medium">Laporan</span>
                </div>
                {openDropdowns.laporan ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>
              
              {/* Isi Dropdown Laporan */}
              {openDropdowns.laporan && (
                <div className="relative pl-11 pr-3 py-1 space-y-1 mt-1">
                  {/* Garis vertikal indikator */}
                  <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700"></div>

                  <button onClick={() => { 
                    if (setIsOpen) setIsOpen(false); 
                    if (role === 'guru_bk') {
                      setIsExportModalOpen(true);
                    } else {
                      router.push('/dashboard/attendances');
                      setTimeout(() => setIsExportModalOpen(true), 150);
                    }
                  }} className="w-full text-left block px-3 py-2 text-sm rounded-md transition-colors relative text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800">Rekap Presensi</button>
                  <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/violations" className={`block px-3 py-2 text-sm rounded-md transition-colors relative ${pathname.startsWith('/dashboard/violations') ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'}`}>Log Pelanggaran</Link>
                </div>
              )}
            </div>
              </>
            )}
          </nav>
        </div>

        {/* Tombol Aksi Bawah */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 mt-auto space-y-2">
          <button
            onClick={() => {
              if (setIsOpen) setIsOpen(false);
              setIsPasswordModalOpen(true);
            }}
            className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <Key className="w-5 h-5 mr-2" />
            Ganti Password
          </button>
          <button
            onClick={onLogout}
            className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <LogOut className="w-5 h-5 mr-2" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Modal Export Rekap Presensi */}
      {isExportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-100 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-bold text-slate-800 dark:text-slate-100">Export Rekap Presensi</h3>
              <button onClick={() => setIsExportModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300 text-center">Pilih format file untuk mengunduh data rekap presensi.</p>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <button onClick={() => alert('Fitur Export PDF akan segera disambungkan ke Backend!')} className="flex flex-col items-center justify-center p-4 border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors shadow-sm">
                  <FileText className="w-8 h-8 mb-2" />
                  <span className="font-bold text-sm">PDF</span>
                  <span className="text-[10px] font-medium text-red-500/80 dark:text-red-400/80">Dokumen</span>
                </button>
                <button onClick={() => alert('Fitur Export Excel akan segera disambungkan ke Backend!')} className="flex flex-col items-center justify-center p-4 border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-sm">
                  <Table className="w-8 h-8 mb-2" />
                  <span className="font-bold text-sm">Excel</span>
                  <span className="text-[10px] font-medium text-emerald-500/80 dark:text-emerald-400/80">Spreadsheet</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ganti Password */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-100 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 relative">
            <button 
              onClick={() => setIsPasswordModalOpen(false)} 
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 z-10"
            >
              <X size={20} />
            </button>
            <div className="p-2 pt-6">
              <ChangePassword />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
