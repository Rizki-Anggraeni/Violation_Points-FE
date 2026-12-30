'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '../../components/Sidebar';
import ThemeToggle from '../../components/ThemeToggle';
import {
  AlertTriangle,
  Menu,
  X,
  LogOut
} from 'lucide-react';

export default function DashboardClientLayout({ children, initialRole = '', initialDisplayName = '' }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notification, setNotification] = useState('');
  const router = useRouter();
  const role = initialRole;
  const isSuperadmin = role === 'superadmin';
  const displayName = initialDisplayName || (isSuperadmin ? 'Superadmin Sistem' : 'Guru Agung Rizki');
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'SA';

  useEffect(() => {
    // Cek apakah ada pesan error dari middleware di URL
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('error') === 'unauthorized') {
      const timer = setTimeout(() => {
        setNotification('Akses ditolak. Anda tidak memiliki wewenang untuk membuka halaman tersebut.');
      }, 0);
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
      const dismissTimer = setTimeout(() => setNotification(''), 4000);
      return () => {
        clearTimeout(timer);
        clearTimeout(dismissTimer);
      };
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    router.push('/login');
  };

  return (
    <div className="h-screen overflow-hidden bg-[#eef1f5] dark:bg-slate-900 flex transition-colors duration-200">
      {/* Toast Notifikasi Penolakan Akses */}
      {notification && (
        <div className="fixed top-4 right-4 z-100 bg-red-600 text-white px-4 py-3 rounded shadow-md flex items-center">
          <AlertTriangle className="w-5 h-5 mr-3" />
          <span className="text-sm font-medium pr-2">{notification}</span>
          <button onClick={() => setNotification('')} className="ml-auto pl-2 border-l border-red-400/50 hover:text-red-200 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar role={role} onLogout={handleLogout} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 shrink-0 bg-white dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 flex items-center px-4 lg:px-6 z-10 transition-colors duration-200">
          <div className="flex items-center">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none mr-3 cursor-pointer">
              <Menu size={22} />
            </button>
            <span className="hidden sm:inline text-sm font-semibold text-slate-700 dark:text-slate-200">
              {isSuperadmin ? 'Manajemen Data Master' : 'Sistem Pencatatan Poin Pelanggaran'}
            </span>
          </div>

          {/* Actions Kanan: Toggle Dark Mode & Profile Info */}
          <div className="flex items-center justify-end ml-auto space-x-3 relative">
            {/* Toggle Dark Mode di Navbar Sebelah Kanan */}
            <ThemeToggle />

            {/* Profile Info Button */}
            <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center space-x-2.5 focus:outline-none cursor-pointer pl-2 border-l border-slate-200 dark:border-slate-700">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">{displayName}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 uppercase">{role ? role.replace(/_/g, ' ') : 'PENGGUNA'}</p>
              </div>
              <span className={`w-9 h-9 rounded flex items-center justify-center text-xs font-bold border ${
                isSuperadmin
                  ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                  : 'bg-[#1b2a41] dark:bg-slate-700 text-white border-slate-700 dark:border-slate-600'
              }`}>
                {initials}
              </span>
            </button>

            {/* Dropdown Profile Menu */}
            {isProfileOpen && (
              <div className="absolute top-full right-0 mt-1.5 w-48 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded shadow-md py-1.5 z-50">
                <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-700 sm:hidden">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{displayName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 uppercase">{role ? role.replace(/_/g, ' ') : 'PENGGUNA'}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 mr-2" /> Keluar (Logout)
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 lg:p-6 bg-[#eef1f5] dark:bg-slate-900 transition-colors duration-200">
          {children}
        </div>
      </main>
    </div>
  );
}

