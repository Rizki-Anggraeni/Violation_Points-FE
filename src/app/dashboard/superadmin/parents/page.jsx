'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Users,
  UserCheck,
  Edit,
  Trash2,
  Power,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Filter,
  X,
  AlertCircle,
  Inbox,
  Loader2,
  GraduationCap,
  Plus,
  Check
} from 'lucide-react';
import api from '../../../../lib/axios';

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return '-';
  }
};

export default function SuperadminParentsPage() {
  const [parents, setParents] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState({ type: '', message: '' });

  // Modal Edit Siswa yang Ter-assign
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [assignError, setAssignError] = useState('');
  const [isSavingAssign, setIsSavingAssign] = useState(false);

  // Modal Edit Akun & Reset Password
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    username: '',
    password: '',
    is_active: true
  });
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Modal Hapus & Toggle
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 3500);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [parentsRes, studentsRes] = await Promise.all([
        api.get('/superadmin/parents'),
        api.get('/superadmin/students-options')
      ]);
      setParents(Array.isArray(parentsRes.data) ? parentsRes.data : []);
      setStudentOptions(Array.isArray(studentsRes.data) ? studentsRes.data : []);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal memuat data akun wali murid.');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/superadmin/parents'),
      api.get('/superadmin/students-options')
    ])
      .then(([parentsRes, studentsRes]) => {
        if (!ignore) {
          setParents(Array.isArray(parentsRes.data) ? parentsRes.data : []);
          setStudentOptions(Array.isArray(studentsRes.data) ? studentsRes.data : []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          showToast('error', err.response?.data?.message || 'Gagal memuat data akun wali murid.');
          setIsLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [showToast]);

  // Lookup cepat student by id untuk chip modal assign
  const studentById = useMemo(() => {
    const map = new Map();
    for (const s of studentOptions) {
      map.set(String(s._id), s);
    }
    return map;
  }, [studentOptions]);

  const openAssignModal = (parent) => {
    setAssignTarget(parent);
    const currentIds = Array.isArray(parent.student_id)
      ? parent.student_id.map((s) => String(s._id || s))
      : [];
    setSelectedStudentIds(currentIds);
    setStudentSearch('');
    setAssignError('');
  };

  const toggleStudentSelection = (studentId) => {
    const idStr = String(studentId);
    setSelectedStudentIds((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  };

  const handleSaveAssign = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    setAssignError('');
    setIsSavingAssign(true);
    try {
      const res = await api.put(`/superadmin/parents/${assignTarget._id}`, {
        student_id: selectedStudentIds
      });
      showToast('success', res.data?.message || 'Daftar siswa wali murid berhasil diperbarui.');
      setAssignTarget(null);
      await fetchData();
    } catch (err) {
      setAssignError(err.response?.data?.message || 'Gagal menyimpan penugasan siswa.');
    } finally {
      setIsSavingAssign(false);
    }
  };

  const openEditModal = (parent) => {
    setEditTarget(parent);
    setEditForm({
      full_name: parent.full_name || '',
      username: parent.username || '',
      password: '',
      is_active: parent.is_active !== false
    });
    setEditError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');

    const trimmedUsername = editForm.username.trim();
    if (!trimmedUsername) {
      setEditError('Username tidak boleh kosong.');
      return;
    }
    if (editForm.password.length > 0 && editForm.password.length < 6) {
      setEditError('Password baru minimal harus 6 karakter.');
      return;
    }

    setIsSavingEdit(true);
    try {
      const payload = {
        full_name: editForm.full_name.trim(),
        username: trimmedUsername,
        is_active: editForm.is_active
      };
      if (editForm.password.length > 0) {
        payload.password = editForm.password;
      }
      const res = await api.put(`/superadmin/parents/${editTarget._id}`, payload);
      showToast('success', res.data?.message || 'Akun wali murid berhasil diperbarui.');
      setEditTarget(null);
      await fetchData();
    } catch (err) {
      setEditError(err.response?.data?.message || 'Gagal memperbarui akun wali murid.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleToggleStatus = async (parent) => {
    const nextActive = parent.is_active === false;
    setTogglingId(parent._id);
    try {
      const res = await api.patch(`/superadmin/parents/${parent._id}/status`, {
        is_active: nextActive
      });
      showToast('success', res.data?.message || 'Status akun wali murid diperbarui.');
      await fetchData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal mengubah status akun.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/superadmin/parents/${deleteTarget._id}`);
      showToast('success', res.data?.message || 'Akun wali murid berhasil dihapus.');
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal menghapus akun wali murid.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Hasil pencarian siswa di modal Assign (dibatasi 25 item teratas agar render cepat)
  const filteredStudentChoices = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    const matches = studentOptions.filter((s) => {
      if (!q) return true;
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.nis || '').toLowerCase().includes(q) ||
        (s.class_name || '').toLowerCase().includes(q)
      );
    });
    return matches.slice(0, 25);
  }, [studentOptions, studentSearch]);

  // Statistik
  const totalParents = parents.length;
  const activeCount = parents.filter((p) => p.is_active !== false).length;
  const inactiveCount = totalParents - activeCount;
  const linkedStudentsTotal = parents.reduce(
    (sum, p) => sum + (Array.isArray(p.student_id) ? p.student_id.length : 0),
    0
  );

  const filteredParents = parents.filter((parent) => {
    const q = searchQuery.trim().toLowerCase();
    const studentsList = Array.isArray(parent.student_id) ? parent.student_id : [];
    const matchSearch =
      !q ||
      (parent.username || '').toLowerCase().includes(q) ||
      (parent.full_name || '').toLowerCase().includes(q) ||
      studentsList.some(
        (s) =>
          (s?.name || '').toLowerCase().includes(q) ||
          (s?.nis || '').toLowerCase().includes(q) ||
          (s?.class_id?.name || '').toLowerCase().includes(q)
      );

    const isActive = parent.is_active !== false;
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && isActive) ||
      (statusFilter === 'inactive' && !isActive);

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
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>Master Data Superadmin</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
          Kelola Akun Wali Murid
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Lihat seluruh akun wali murid, ubah siswa yang terhubung (assign) pada akun, reset password, atau nonaktifkan akun.
        </p>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Wali Murid</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{totalParents}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Siswa Terhubung</p>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{linkedStudentsTotal}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Akun Aktif</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{activeCount}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Akun Nonaktif</p>
            <p className="text-xl font-bold text-slate-700 dark:text-slate-200">{inactiveCount}</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row gap-3 transition-colors">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari username wali murid, nama siswa, atau NIS..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 bg-slate-50 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 transition-all outline-none"
          />
        </div>
        <div className="relative min-w-[170px]">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 transition-all outline-none cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Tabel Akun Wali Murid */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden transition-colors">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 dark:text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Memuat data akun wali murid...</span>
          </div>
        ) : filteredParents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada akun wali murid ditemukan
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Akun wali murid yang mendaftar akan otomatis muncul di daftar ini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5 font-semibold">Akun Wali Murid</th>
                  <th className="py-3.5 px-5 font-semibold">Siswa Terhubung (Assigned)</th>
                  <th className="py-3.5 px-5 font-semibold">Status</th>
                  <th className="py-3.5 px-5 font-semibold">Terdaftar</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 text-sm">
                {filteredParents.map((parent) => {
                  const isActive = parent.is_active !== false;
                  const studentsList = Array.isArray(parent.student_id) ? parent.student_id : [];

                  return (
                    <tr
                      key={parent._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors"
                    >
                      <td className="py-4 px-5 align-top">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">
                          {parent.full_name || parent.username}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          @{parent.username}
                        </div>
                      </td>
                      <td className="py-4 px-5 align-top">
                        {studentsList.length === 0 ? (
                          <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                            Belum ada siswa terhubung
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {studentsList.map((student) => (
                              <span
                                key={student._id || student}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                              >
                                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {student.name || 'Siswa'} ({student.nis || '-'})
                                  {student.class_id?.name ? ` • ${student.class_id.name}` : ''}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-5 align-top">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 align-top text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDate(parent.createdAt)}
                      </td>
                      <td className="py-4 px-5 align-top">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openAssignModal(parent)}
                            title="Edit Siswa Terhubung"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Edit Siswa
                          </button>
                          <button
                            onClick={() => openEditModal(parent)}
                            title="Edit Akun & Reset Password"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            Edit Akun
                          </button>
                          <button
                            onClick={() => handleToggleStatus(parent)}
                            disabled={togglingId === parent._id}
                            title={isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                              isActive
                                ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                                : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            onClick={() => setDeleteTarget(parent)}
                            title="Hapus Akun"
                            className="inline-flex items-center p-1.5 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Edit Siswa Ter-assign */}
      {assignTarget && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  Edit Siswa Terhubung
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Akun Wali Murid: <span className="font-semibold text-slate-700 dark:text-slate-200">{assignTarget.full_name || assignTarget.username}</span> (@{assignTarget.username})
                </p>
              </div>
              <button
                onClick={() => setAssignTarget(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssign} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {assignError && (
                  <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{assignError}</span>
                  </div>
                )}

                {/* Daftar Siswa yang Sedang Dipilih */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Siswa Terpilih ({selectedStudentIds.length})
                  </label>
                  {selectedStudentIds.length === 0 ? (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-300 dark:border-slate-600 text-xs text-slate-500 dark:text-slate-400 text-center">
                      Belum ada siswa dipilih. Cari dan tambahkan siswa di bawah ini.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selectedStudentIds.map((sid) => {
                        const student = studentById.get(String(sid));
                        return (
                          <span
                            key={sid}
                            className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                          >
                            <span>
                              {student ? `${student.name} (${student.nis}) • ${student.class_name}` : sid}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleStudentSelection(sid)}
                              className="p-0.5 rounded hover:bg-indigo-200/70 dark:hover:bg-indigo-800/70 cursor-pointer"
                              title="Lepas siswa ini"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pencarian Siswa untuk Ditambahkan */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Cari & Tambah Siswa (Nama, NIS, atau Kelas)
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Ketik nama siswa, NIS, atau nama kelas..."
                      className="w-full pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                    />
                  </div>

                  <div className="border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-700/70 max-h-64 overflow-y-auto">
                    {filteredStudentChoices.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        Siswa tidak ditemukan.
                      </div>
                    ) : (
                      filteredStudentChoices.map((student) => {
                        const idStr = String(student._id);
                        const isSelected = selectedStudentIds.includes(idStr);
                        const linkedToOther =
                          student.assigned_parent_id &&
                          String(student.assigned_parent_id) !== String(assignTarget._id);

                        return (
                          <div
                            key={idStr}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                                {student.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                NIS: {student.nis} • {student.class_name}
                              </div>
                              {linkedToOther && (
                                <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                                  Sudah terhubung ke akun: {student.assigned_parent_name}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={Boolean(linkedToOther) && !isSelected}
                              onClick={() => toggleStudentSelection(idStr)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                isSelected
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                  : 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  Terpilih
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  Pilih
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Menampilkan maksimal 25 hasil pencarian teratas dari {studentOptions.length} siswa.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingAssign}
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSavingAssign && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Simpan Penugasan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Akun & Reset Password */}
      {editTarget && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Edit Akun Wali Murid
              </h3>
              <button
                onClick={() => setEditTarget(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {editError && (
                <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Wali Murid
                </label>
                <input
                  type="text"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, full_name: e.target.value }))}
                  placeholder="Contoh: Bapak Hendra"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editForm.username}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, username: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Reset Password (Opsional)
                  </span>
                </label>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Kosongkan jika tidak ingin mengubah password"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.is_active}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Akun aktif (dapat login ke web & aplikasi mobile)
                </span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSavingEdit && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Hapus Akun Wali Murid?</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Akun <span className="font-semibold text-slate-700 dark:text-slate-200">{deleteTarget.full_name || deleteTarget.username}</span> (@{deleteTarget.username}) akan dihapus permanen.
              </p>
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
                disabled={isDeleting}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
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
