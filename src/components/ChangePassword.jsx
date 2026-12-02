import React, { useState } from 'react';
import { changePassword } from '../services/userService';

export default function ChangePassword() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (newPassword !== confirmPassword) {
      return setError('Password baru dan konfirmasi password tidak cocok');
    }

    setLoading(true);
    try {
      const res = await changePassword(oldPassword, newPassword);
      setMessage(res.message || 'Password berhasil diubah');
      
      // Kosongkan form setelah berhasil
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-2 w-full mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-slate-800 dark:text-slate-100 text-center">Ubah Password</h2>
      
      {message && <div className="p-3 mb-4 text-sm font-medium text-green-700 dark:text-green-300 bg-green-100 dark:bg-green-950/40 border border-green-200 dark:border-green-800 rounded-lg">{message}</div>}
      {error && <div className="p-3 mb-4 text-sm font-medium text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg">{error}</div>}
      
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-200">Password Lama</label>
          <input 
            type="password" 
            value={oldPassword} 
            onChange={(e) => setOldPassword(e.target.value)} 
            required 
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/80 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all" 
            placeholder="Masukkan password lama" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-200">Password Baru</label>
          <input 
            type="password" 
            value={newPassword} 
            onChange={(e) => setNewPassword(e.target.value)} 
            required 
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/80 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all" 
            placeholder="Masukkan password baru" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-200">Konfirmasi Password Baru</label>
          <input 
            type="password" 
            value={confirmPassword} 
            onChange={(e) => setConfirmPassword(e.target.value)} 
            required 
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/80 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all" 
            placeholder="Ulangi password baru" 
          />
        </div>
        
        <button 
          type="submit" 
          disabled={loading} 
          className="mt-4 p-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg disabled:opacity-70 transition-colors flex items-center justify-center cursor-pointer shadow-sm"
        >
          {loading ? 'Menyimpan...' : 'Simpan Password'}
        </button>
      </form>
    </div>
  );
}
