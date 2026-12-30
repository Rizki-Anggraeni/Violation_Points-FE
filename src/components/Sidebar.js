'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Database,
  BarChart3,
  LogOut,
  ChevronDown,
  ChevronUp,
  X,
  CheckSquare,
  Key,
  Activity,
  ShieldCheck,
  UserCog,
  School,
  Users
} from 'lucide-react';
import ChangePassword from './ChangePassword';
import ReportExportModal from './ReportExportModal';

export default function Sidebar({ role, onLogout, isOpen, setIsOpen }) {
  const pathname = usePathname();
  const [openDropdowns, setOpenDropdowns] = useState({
    master: false,
    laporan: false
  });
  const [exportModalMode, setExportModalMode] = useState(null);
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
      <aside className={`fixed lg:static shrink-0 inset-y-0 left-0 w-64 bg-[#1b2a41] dark:bg-slate-950 border-r border-slate-800 flex flex-col z-50 transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo & Nama Instansi */}
        <div className="flex items-center gap-3 px-4 py-4 bg-[#142033] dark:bg-slate-900 border-b border-slate-700/70 relative">
          <button onClick={() => setIsOpen && setIsOpen(false)} className="absolute top-3.5 right-3 lg:hidden text-slate-400 hover:text-white">
            <X size={20} />
          </button>
          <Image src="/images/Logo-SMK.png" alt="Logo SMKN Pringsurat" width={40} height={40} className="w-10 h-10 object-contain shrink-0" priority />
          <div className="min-w-0">
            <span className="text-sm font-bold text-white block truncate">SMKN Pringsurat</span>
            <span className="text-[11px] text-slate-300 block truncate">Sistem Poin Pelanggaran</span>
          </div>
        </div>

        {/* Menu Navigasi */}
        <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
          <nav className="space-y-1 px-2.5" suppressHydrationWarning>
            {isSuperadmin ? (
              <>
                <div className="px-3 pb-2 pt-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Panel Superadmin</span>
                </div>

                {/* Kelola Staff */}
                <Link
                  href="/dashboard/superadmin/staff"
                  onClick={() => setIsOpen && setIsOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                    pathname.startsWith('/dashboard/superadmin/staff') || pathname.startsWith('/dashboard/superadmin/bk-accounts')
                      ? 'bg-white/15 text-white font-semibold border-l-4 border-sky-400 pl-2'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <UserCog className="w-4 h-4 mr-3 shrink-0" />
                  <span>Kelola Staff</span>
                </Link>

                {/* Akun Wali Murid */}
                <Link
                  href="/dashboard/superadmin/parents"
                  onClick={() => setIsOpen && setIsOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                    pathname.startsWith('/dashboard/superadmin/parents')
                      ? 'bg-white/15 text-white font-semibold border-l-4 border-sky-400 pl-2'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4 mr-3 shrink-0" />
                  <span>Akun Wali Murid</span>
                </Link>

                {/* Kelola Kelas */}
                <Link
                  href="/dashboard/superadmin/classes"
                  onClick={() => setIsOpen && setIsOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                    pathname.startsWith('/dashboard/superadmin/classes')
                      ? 'bg-white/15 text-white font-semibold border-l-4 border-sky-400 pl-2'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <School className="w-4 h-4 mr-3 shrink-0" />
                  <span>Kelola Kelas</span>
                </Link>
              </>
            ) : (
              <>
            <div className="px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Menu Utama
            </div>

            {/* Dashboard */}
            <Link
              href="/dashboard"
              onClick={() => setIsOpen && setIsOpen(false)}
              className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                pathname === '/dashboard' 
                  ? 'bg-white/15 text-white font-semibold border-l-4 border-sky-400 pl-2' 
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 mr-3 shrink-0" />
              <span>Dashboard</span>
            </Link>

            {/* Dropdown Data Master */}
            {isMasterVisible && (
              <div className="space-y-0.5">
                <button
                  onClick={() => toggleDropdown('master')}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-sm text-sm transition-colors text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <div className="flex items-center">
                    <Database className="w-4 h-4 mr-3 shrink-0" />
                    <span>Data Master</span>
                  </div>
                  {openDropdowns.master ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>
                
                {/* Isi Dropdown Data Master */}
                {openDropdowns.master && (
                  <div className="pl-7 pr-2 py-1 space-y-0.5 border-l border-slate-600/60 ml-5">
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/students" className={`block px-3 py-2 text-xs rounded-sm transition-colors ${pathname.startsWith('/dashboard/students') ? 'bg-white/15 text-white font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>Data Siswa</Link>
                    {canSeeTeachers && <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/teachers" className={`block px-3 py-2 text-xs rounded-sm transition-colors ${pathname.startsWith('/dashboard/teachers') ? 'bg-white/15 text-white font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>Data Wali Kelas</Link>}
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/classes" className={`block px-3 py-2 text-xs rounded-sm transition-colors ${pathname.startsWith('/dashboard/classes') ? 'bg-white/15 text-white font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>Data Kelas &amp; Jadwal</Link>
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/violation-rules" className={`block px-3 py-2 text-xs rounded-sm transition-colors ${pathname.startsWith('/dashboard/violation-rules') ? 'bg-white/15 text-white font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>Aturan Pelanggaran</Link>
                    <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/achievements" className={`block px-3 py-2 text-xs rounded-sm transition-colors ${pathname.startsWith('/dashboard/achievements') ? 'bg-white/15 text-white font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>Prestasi</Link>
                  </div>
                )}
              </div>
            )}

            {/* Menu Input Presensi */}
            {canInputAttendance && (
              <Link
                href="/dashboard/attendances"
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                  pathname.startsWith('/dashboard/attendances') 
                    ? 'bg-white/15 text-white font-semibold border-l-4 border-sky-400 pl-2' 
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <CheckSquare className="w-4 h-4 mr-3 shrink-0" />
                <span>Input Presensi</span>
              </Link>
            )}

            {/* Menu Khusus Guru BK & Admin: Deteksi Kerawanan Siswa (KNN) */}
            {isBKorAdmin && (
              <Link
                href="/dashboard/student-risk"
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                  pathname.startsWith('/dashboard/student-risk') 
                    ? 'bg-white/15 text-white font-semibold border-l-4 border-sky-400 pl-2' 
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Activity className="w-4 h-4 mr-3 shrink-0" />
                <span>Kerawanan Siswa (KNN)</span>
              </Link>
            )}

            {/* Dropdown Laporan */}
            <div className="space-y-0.5">
              <button
                onClick={() => toggleDropdown('laporan')}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-sm text-sm transition-colors text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <div className="flex items-center">
                  <BarChart3 className="w-4 h-4 mr-3 shrink-0" />
                  <span>Laporan</span>
                </div>
                {openDropdowns.laporan ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>
              
              {/* Isi Dropdown Laporan */}
              {openDropdowns.laporan && (
                <div className="pl-7 pr-2 py-1 space-y-0.5 border-l border-slate-600/60 ml-5">
                  <button
                    onClick={() => {
                      if (setIsOpen) setIsOpen(false);
                      setExportModalMode('attendance');
                    }}
                    className="w-full text-left block px-3 py-2 text-xs rounded-sm transition-colors text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    Rekap Presensi
                  </button>
                  {isBKorAdmin && (
                    <button
                      onClick={() => {
                        if (setIsOpen) setIsOpen(false);
                        setExportModalMode('violation');
                      }}
                      className="w-full text-left block px-3 py-2 text-xs rounded-sm transition-colors text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      Rekap Pelanggaran
                    </button>
                  )}
                  <Link onClick={() => setIsOpen && setIsOpen(false)} href="/dashboard/violations" className={`block px-3 py-2 text-xs rounded-sm transition-colors ${pathname.startsWith('/dashboard/violations') ? 'bg-white/15 text-white font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>Log Pelanggaran</Link>
                </div>
              )}
            </div>
              </>
            )}
          </nav>
        </div>

        {/* Tombol Aksi Bawah */}
        <div className="p-3 bg-[#142033] dark:bg-slate-900 border-t border-slate-700/70 mt-auto space-y-1.5">
          <button
            onClick={() => {
              if (setIsOpen) setIsOpen(false);
              setIsPasswordModalOpen(true);
            }}
            className="flex items-center w-full px-3 py-2 text-xs font-medium text-slate-300 rounded-sm hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Key className="w-4 h-4 mr-2.5" />
            Ganti Password
          </button>
          <button
            onClick={onLogout}
            className="flex items-center w-full px-3 py-2 text-xs font-medium text-red-300 rounded-sm hover:bg-red-500/20 hover:text-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 mr-2.5" />
            Keluar (Logout)
          </button>
        </div>
      </aside>

      {/* Modal Export Laporan (Rekap Presensi & Rekap Pelanggaran) */}
      <ReportExportModal
        isOpen={Boolean(exportModalMode)}
        mode={exportModalMode || 'attendance'}
        onClose={() => setExportModalMode(null)}
      />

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
