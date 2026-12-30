'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme, mounted } = useTheme();

  // Sebelum mounted di client, render placeholder berukuran sama untuk mencegah layout shift
  if (!mounted) {
    return (
      <div 
        className={`w-9 h-9 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 ${className}`} 
        aria-hidden="true" 
      />
    );
  }

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ganti ke Mode Terang (Light Mode)' : 'Ganti ke Mode Gelap (Dark Mode)'}
      title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
      className={`p-2 rounded border transition-colors outline-none flex items-center justify-center cursor-pointer ${
        isDark
          ? 'bg-slate-800 hover:bg-slate-700 text-amber-400 border-slate-600'
          : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400" />
      ) : (
        <Moon className="w-4 h-4 text-slate-700" />
      )}
      <span className="sr-only">Toggle Dark Mode</span>
    </button>
  );
}

