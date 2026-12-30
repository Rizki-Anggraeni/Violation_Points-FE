'use client';

import React, { useState, useEffect } from 'react';
import {
  Award,
  Search,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import api from '../../../lib/axios';

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser] = useState(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          return { role: payload.role || '' };
        } catch (e) {
          console.error('Gagal decode token pengguna', e);
        }
      }
    }
    return { role: '' };
  });

  // Paginasi
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  // Modal Tambah / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    violation_name: '',
    points: 5
  });

  // Modal Hapus
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState({ show: false, type: 'success', message: '' });

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast({ show: false, type: 'success', message: '' });
    }, 3500);
  };

  const normalizeAchievements = (rawList) => {
    return (rawList || [])
      .filter((item) => Number(item.points) < 0)
      .sort((a, b) => Math.abs(a.points) - Math.abs(b.points));
  };

  const fetchAchievements = async () => {
    try {
      const response = await api.get('/violation-rules', { params: { type: 'achievement' } });
      setAchievements(normalizeAchievements(response.data));
    } catch (error) {
      console.error('Error fetching achievements:', error);
      showToast('error', 'Gagal memuat daftar prestasi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    api.get('/violation-rules', { params: { type: 'achievement' } })
      .then((response) => {
        if (!ignore) {
          setAchievements(normalizeAchievements(response.data));
          setIsLoading(false);
        }
      })
      .catch((error) => {
        if (!ignore) {
          console.error('Error fetching achievements:', error);
          showToast('error', 'Gagal memuat daftar prestasi.');
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  const canManage = ['admin', 'guru_bk', 'bk'].includes(currentUser.role);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const filteredItems = achievements.filter((item) =>
    item.violation_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);

  const handleOpenAddModal = () => {
    setEditId(null);
    setFormData({
      violation_name: '',
      points: 5
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setEditId(item._id);
    setFormData({
      violation_name: item.violation_name,
      points: Math.abs(Number(item.points))
    });
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.violation_name.trim()) {
      showToast('error', 'Nama prestasi wajib diisi.');
      return;
    }

    const reductionValue = Math.abs(Number(formData.points));
    if (!reductionValue || reductionValue < 1) {
      showToast('error', 'Pengurangan poin minimal 1.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        violation_name: formData.violation_name.trim(),
        points: -reductionValue,
        category: 'Prestasi'
      };

      if (editId) {
        await api.put(`/violation-rules/${editId}`, payload);
        showToast('success', 'Data prestasi berhasil diperbarui.');
      } else {
        await api.post('/violation-rules', payload);
        showToast('success', 'Data prestasi baru berhasil ditambahkan.');
      }

      setIsModalOpen(false);
      setEditId(null);
      fetchAchievements();
    } catch (error) {
      console.error('Gagal menyimpan prestasi:', error);
      const msg = error.response?.data?.message || 'Gagal menyimpan data prestasi.';
      showToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDeleteModal = (item) => {
    setSelectedItem(item);
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    if (!selectedItem) return;

    try {
      setIsDeleting(true);
      await api.delete(`/violation-rules/${selectedItem._id}`);
      showToast('success', 'Data prestasi berhasil dihapus.');
      setIsDeleteModalOpen(false);
      setSelectedItem(null);
      fetchAchievements();
    } catch (error) {
      console.error('Gagal menghapus prestasi:', error);
      const msg = error.response?.data?.message || 'Gagal menghapus data prestasi.';
      showToast('error', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto space-y-5">
      {/* Toast Notifikasi */}
      {toast.show && (
        <div
          className={`fixed top-5 right-5 z-100 px-4 py-3 rounded-md shadow-md flex items-center gap-3 ${
            toast.type === 'success' ? 'bg-[#0f5c4d] text-white' : 'bg-red-600 text-white'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span className="text-sm font-medium pr-2">{toast.message}</span>
          <button
            onClick={() => setToast({ show: false, type: 'success', message: '' })}
            className="ml-auto pl-2 border-l border-white/20 hover:opacity-75 transition-opacity cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Aksi */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-md border border-[#E2E8F0] dark:border-slate-700">
        <div className="flex items-center gap-3">
          <Award className="w-6 h-6 text-slate-500 dark:text-slate-400 shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Prestasi &amp; Pengurangan Poin</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              Daftar prestasi akademik maupun non-akademik yang mengurangi total poin pelanggaran siswa.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Input Pencarian */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="Cari nama prestasi..."
              value={searchQuery}
              onChange={handleSearch}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-md text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-slate-400 transition-colors"
            />
          </div>

          {/* Tombol Tambah Prestasi */}
          {canManage && (
            <button
              onClick={handleOpenAddModal}
              className="w-full sm:w-auto bg-[#0f5c4d] hover:bg-[#0b473b] text-white px-4 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tambah Prestasi
            </button>
          )}
        </div>
      </div>

      {/* Tabel Data Prestasi */}
      <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-140">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-[#E2E8F0] dark:border-slate-700">
                <th className="px-6 py-3.5 font-semibold w-16 text-center">No</th>
                <th className="px-6 py-3.5 font-semibold">Nama Prestasi / Penghargaan</th>
                <th className="px-6 py-3.5 font-semibold w-36">Jenis</th>
                <th className="px-6 py-3.5 font-semibold text-center w-36">Pengurangan Poin</th>
                {canManage && <th className="px-6 py-3.5 font-semibold text-center w-28">Aksi</th>}
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700 dark:text-slate-300 divide-y divide-slate-100 dark:divide-slate-700/60">
              {isLoading ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
                      <p className="text-slate-500 dark:text-slate-400 text-sm">Memuat data prestasi...</p>
                    </div>
                  </td>
                </tr>
              ) : currentItems.length > 0 ? (
                currentItems.map((item, index) => (
                  <tr key={item._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-3.5 text-center font-medium text-slate-400 dark:text-slate-500">
                      {indexOfFirstItem + index + 1}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-800 dark:text-slate-100">
                      {item.violation_name}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                        <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        Prestasi
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {item.points} Poin
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                            title="Edit Prestasi"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenDeleteModal(item)}
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                            title="Hapus Prestasi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={canManage ? 5 : 4} className="px-6 py-12 text-center">
                    <Award className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
                    <p className="text-slate-600 dark:text-slate-300 font-medium">Tidak ada data prestasi yang ditemukan.</p>
                    <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">Tambahkan jenis prestasi baru atau ubah kata kunci pencarian.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Paginasi */}
        {!isLoading && filteredItems.length > 0 && (
          <div className="flex items-center justify-between px-6 py-3.5 bg-white dark:bg-slate-800 border-t border-[#E2E8F0] dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan <span className="font-semibold text-slate-800 dark:text-slate-200">{indexOfFirstItem + 1}</span>–
              <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(indexOfLastItem, filteredItems.length)}</span> dari{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredItems.length}</span> prestasi
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 border border-[#E2E8F0] dark:border-slate-700 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 px-2">
                Hal {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1.5 border border-[#E2E8F0] dark:border-slate-700 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Prestasi */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-50 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-xl w-full max-w-md overflow-hidden border border-[#E2E8F0] dark:border-slate-700">
            <div className="flex justify-between items-center px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
                  {editId ? 'Edit Data Prestasi' : 'Tambah Prestasi Baru'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Prestasi <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  value={formData.violation_name}
                  onChange={(e) => setFormData({ ...formData, violation_name: e.target.value })}
                  placeholder="Contoh: Juara 1 LKS Tingkat Provinsi"
                  className="w-full px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-700 placeholder-slate-400 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Jumlah Pengurangan Poin <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={formData.points}
                  onChange={(e) => setFormData({ ...formData, points: e.target.value })}
                  placeholder="Misal: 5, 10, 25"
                  className="w-full px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-700 placeholder-slate-400 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                />
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Masukkan angka positif (misal 10). Sistem otomatis menyimpan sebagai pengurangan (-10 poin).
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-md transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors disabled:opacity-60 flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editId ? 'Simpan Perubahan' : 'Simpan Prestasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {isDeleteModalOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-50 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-xl w-full max-w-sm overflow-hidden text-center p-6 border border-[#E2E8F0] dark:border-slate-700">
            <Trash2 className="w-10 h-10 text-red-600 dark:text-red-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1.5">Hapus Data Prestasi?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
              Apakah Anda yakin ingin menghapus prestasi berikut:
            </p>
            <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium mb-5">
              &ldquo;{selectedItem.violation_name}&rdquo; ({selectedItem.points} Poin)
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedItem(null);
                }}
                className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 font-medium text-sm transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={executeDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 font-medium text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
