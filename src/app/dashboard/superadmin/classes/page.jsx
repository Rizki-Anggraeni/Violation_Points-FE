'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Archive,
  ArchiveRestore,
  School,
  ShieldCheck,
  CheckCircle2,
  Filter,
  X,
  AlertCircle,
  Inbox,
  Loader2,
  Users
} from 'lucide-react';
import api from '../../../../lib/axios';

export default function SuperadminClassesPage() {
  const [classes, setClasses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState({ type: '', message: '' });

  // Modal Tambah / Edit Kelas
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    academic_year: ''
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal Hapus & State Arsip
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [archivingId, setArchivingId] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 3500);
  }, []);

  const fetchClasses = useCallback(async () => {
    try {
      const res = await api.get('/superadmin/classes');
      setClasses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal memuat data kelas.');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let ignore = false;
    api.get('/superadmin/classes')
      .then((res) => {
        if (!ignore) {
          setClasses(Array.isArray(res.data) ? res.data : []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          showToast('error', err.response?.data?.message || 'Gagal memuat data kelas.');
          setIsLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [showToast]);

  const openCreateModal = () => {
    setEditingClass(null);
    setFormData({ name: '', academic_year: '' });
    setFormError('');
    setIsFormModalOpen(true);
  };

  const openEditModal = (cls) => {
    setEditingClass(cls);
    setFormData({
      name: cls.name || '',
      academic_year: cls.academic_year || ''
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      setFormError('Nama kelas wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        academic_year: formData.academic_year.trim()
      };

      if (editingClass) {
        const res = await api.put(`/superadmin/classes/${editingClass._id}`, payload);
        showToast('success', res.data?.message || 'Data kelas berhasil diperbarui.');
      } else {
        const res = await api.post('/superadmin/classes', payload);
        showToast('success', res.data?.message || 'Kelas baru berhasil dibuka.');
      }

      setIsFormModalOpen(false);
      await fetchClasses();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Gagal menyimpan data kelas.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleArchive = async (cls) => {
    const nextArchived = !cls.is_archived;
    setArchivingId(cls._id);
    try {
      const res = await api.patch(`/superadmin/classes/${cls._id}/archive`, {
        is_archived: nextArchived
      });
      showToast('success', res.data?.message || 'Status kelas berhasil diperbarui.');
      await fetchClasses();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal mengubah status arsip kelas.');
    } finally {
      setArchivingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/superadmin/classes/${deleteTarget._id}`);
      showToast('success', res.data?.message || 'Kelas berhasil dihapus.');
      setDeleteTarget(null);
      await fetchClasses();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal menghapus kelas.');
    } finally {
      setIsDeleting(false);
    }
  };

  const totalClasses = classes.length;
  const archivedCount = classes.filter((c) => c.is_archived).length;
  const activeCount = totalClasses - archivedCount;

  const filteredClasses = classes.filter((cls) => {
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      (cls.name || '').toLowerCase().includes(q) ||
      (cls.academic_year || '').toLowerCase().includes(q);
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && !cls.is_archived) ||
      (statusFilter === 'archived' && cls.is_archived);
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast.message && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-sm font-medium border animate-in fade-in slide-in-from-top-3 duration-200 ${
            toast.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/90 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
              : 'bg-emerald-50 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast({ type: '', message: '' })}
            className="ml-2 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Master Data Superadmin</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
            Kelola Data Kelas
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Buka kelas baru, ubah informasi kelas, arsipkan kelas lama, atau hapus kelas kosong.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4 mr-2" />
          Buka Kelas Baru
        </button>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <School className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Kelas</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalClasses}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Kelas Aktif</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{activeCount}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Archive className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Diarsipkan</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{archivedCount}</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row gap-4 transition-colors">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari nama kelas atau tahun ajaran..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 bg-slate-50 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 transition-all outline-none"
          />
        </div>
        <div className="relative min-w-[180px]">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 transition-all outline-none cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="archived">Diarsipkan</option>
          </select>
        </div>
      </div>

      {/* Tabel Data Kelas */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden transition-colors">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 dark:text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Memuat data kelas...</span>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada data kelas ditemukan
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Klik tombol &ldquo;Buka Kelas Baru&rdquo; untuk menambahkan kelas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5 font-semibold">Nama Kelas</th>
                  <th className="py-3.5 px-5 font-semibold">Tahun Ajaran</th>
                  <th className="py-3.5 px-5 font-semibold">Kapasitas Terisi</th>
                  <th className="py-3.5 px-5 font-semibold">Status</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 text-sm">
                {filteredClasses.map((cls) => (
                  <tr
                    key={cls._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors"
                  >
                    <td className="py-4 px-5 font-semibold text-slate-800 dark:text-slate-100">
                      {cls.name}
                    </td>
                    <td className="py-4 px-5 text-slate-500 dark:text-slate-400">
                      {cls.academic_year || '-'}
                    </td>
                    <td className="py-4 px-5">
                      <div className="inline-flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {cls.student_count || 0} siswa
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">•</span>
                        <span>{cls.staff_count || 0} staf</span>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      {cls.is_archived ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <Archive className="w-3 h-3" />
                          Diarsipkan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Aktif
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(cls)}
                          title="Edit Kelas"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleArchive(cls)}
                          disabled={archivingId === cls._id}
                          title={cls.is_archived ? 'Aktifkan Kembali' : 'Arsipkan Kelas'}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                            cls.is_archived
                              ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                              : 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                          }`}
                        >
                          {cls.is_archived ? (
                            <>
                              <ArchiveRestore className="w-3.5 h-3.5" />
                              Aktifkan
                            </>
                          ) : (
                            <>
                              <Archive className="w-3.5 h-3.5" />
                              Arsipkan
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(cls)}
                          title="Hapus Kelas"
                          className="inline-flex items-center p-1.5 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Kelas */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {editingClass ? 'Edit Data Kelas' : 'Buka Kelas Baru'}
              </h3>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Kelas <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: X TJKT (Teknik Jaringan Komputer) 3"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tahun Ajaran (Opsional)
                </label>
                <input
                  type="text"
                  value={formData.academic_year}
                  onChange={(e) => setFormData((prev) => ({ ...prev, academic_year: e.target.value }))}
                  placeholder="Contoh: 2026/2027"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingClass ? 'Simpan Perubahan' : 'Buka Kelas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Kelas */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Hapus Data Kelas?</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Anda akan menghapus kelas <span className="font-semibold text-slate-700 dark:text-slate-200">{deleteTarget.name}</span>.
              </p>
              {deleteTarget.student_count > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 text-left">
                  Kelas ini masih memiliki <strong>{deleteTarget.student_count} siswa</strong>. Penghapusan permanen akan ditolak oleh sistem — gunakan tombol <strong>Arsipkan</strong> agar data siswa tetap aman.
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting || deleteTarget.student_count > 0}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isDeleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
