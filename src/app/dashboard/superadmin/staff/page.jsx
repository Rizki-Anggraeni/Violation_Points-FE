'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  UserPlus,
  Edit,
  Trash2,
  KeyRound,
  Power,
  ShieldCheck,
  Users,
  CheckCircle2,
  XCircle,
  Filter,
  X,
  AlertCircle,
  Inbox,
  Loader2,
  School,
  Phone
} from 'lucide-react';
import api from '../../../../lib/axios';

const ROLE_OPTIONS = [
  { value: 'guru_bk', label: 'Guru BK' },
  { value: 'wali_kelas', label: 'Wali Kelas' },
  { value: 'sekretaris', label: 'Sekretaris' }
];

const getRoleBadge = (role) => {
  if (role === 'guru_bk') {
    return {
      label: 'Guru BK',
      className: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    };
  }
  if (role === 'wali_kelas') {
    return {
      label: 'Wali Kelas',
      className: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
    };
  }
  if (role === 'sekretaris') {
    return {
      label: 'Sekretaris',
      className: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
    };
  }
  return {
    label: role || '-',
    className: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600'
  };
};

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

export default function SuperadminStaffPage() {
  const [accounts, setAccounts] = useState([]);
  const [classes, setClasses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState({ type: '', message: '' });

  // Modal Tambah / Edit
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [formData, setFormData] = useState({
    role: 'guru_bk',
    full_name: '',
    username: '',
    phone: '',
    password: '',
    class_id: '',
    is_active: true
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal Hapus & State Toggle
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 3500);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [staffRes, classRes] = await Promise.all([
        api.get('/superadmin/staff'),
        api.get('/superadmin/classes')
      ]);
      setAccounts(Array.isArray(staffRes.data) ? staffRes.data : []);
      setClasses(Array.isArray(classRes.data) ? classRes.data : []);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal memuat data staff.');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get('/superadmin/staff'),
      api.get('/superadmin/classes')
    ])
      .then(([staffRes, classRes]) => {
        if (!ignore) {
          setAccounts(Array.isArray(staffRes.data) ? staffRes.data : []);
          setClasses(Array.isArray(classRes.data) ? classRes.data : []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          showToast('error', err.response?.data?.message || 'Gagal memuat data staff.');
          setIsLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [showToast]);

  const activeClasses = classes.filter((cls) => !cls.is_archived);

  const openCreateModal = () => {
    setEditingAccount(null);
    setFormData({
      role: 'guru_bk',
      full_name: '',
      username: '',
      phone: '',
      password: '',
      class_id: '',
      is_active: true
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  const openEditModal = (account) => {
    setEditingAccount(account);
    setFormData({
      role: account.role || 'guru_bk',
      full_name: account.full_name || '',
      username: account.username || '',
      phone: account.phone || '',
      password: '',
      class_id: account.class_id?._id || '',
      is_active: account.is_active !== false
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  const needsClassAssignment = formData.role === 'wali_kelas' || formData.role === 'sekretaris';

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const trimmedUsername = formData.username.trim();
    if (!trimmedUsername) {
      setFormError('Username wajib diisi.');
      return;
    }

    if (!editingAccount && formData.password.length < 6) {
      setFormError('Password minimal harus 6 karakter.');
      return;
    }

    if (editingAccount && formData.password.length > 0 && formData.password.length < 6) {
      setFormError('Password baru minimal harus 6 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        role: formData.role,
        full_name: formData.full_name.trim(),
        username: trimmedUsername,
        phone: formData.phone.trim(),
        class_id: needsClassAssignment ? (formData.class_id || null) : null
      };

      if (editingAccount) {
        payload.is_active = formData.is_active;
        if (formData.password.length > 0) {
          payload.password = formData.password;
        }
        const res = await api.put(`/superadmin/staff/${editingAccount._id}`, payload);
        showToast('success', res.data?.message || 'Akun staff berhasil diperbarui.');
      } else {
        payload.password = formData.password;
        const res = await api.post('/superadmin/staff', payload);
        showToast('success', res.data?.message || 'Akun staff baru berhasil ditambahkan.');
      }

      setIsFormModalOpen(false);
      await fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Gagal menyimpan data akun staff.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (account) => {
    const nextActive = account.is_active === false;
    setTogglingId(account._id);
    try {
      const res = await api.patch(`/superadmin/staff/${account._id}/status`, {
        is_active: nextActive
      });
      showToast('success', res.data?.message || 'Status akun staff diperbarui.');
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
      const res = await api.delete(`/superadmin/staff/${deleteTarget._id}`);
      showToast('success', res.data?.message || 'Akun staff berhasil dihapus.');
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal menghapus akun staff.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Ringkasan Statistik
  const totalAccounts = accounts.length;
  const bkCount = accounts.filter((a) => a.role === 'guru_bk').length;
  const waliCount = accounts.filter((a) => a.role === 'wali_kelas').length;
  const sekretarisCount = accounts.filter((a) => a.role === 'sekretaris').length;
  const activeCount = accounts.filter((a) => a.is_active !== false).length;
  const inactiveCount = totalAccounts - activeCount;

  const filteredAccounts = accounts.filter((acc) => {
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      (acc.username || '').toLowerCase().includes(q) ||
      (acc.full_name || '').toLowerCase().includes(q) ||
      (acc.phone || '').toLowerCase().includes(q) ||
      (acc.class_id?.name || '').toLowerCase().includes(q);
    const matchRole = roleFilter === 'all' || acc.role === roleFilter;
    const isActive = acc.is_active !== false;
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && isActive) ||
      (statusFilter === 'inactive' && !isActive);
    return matchSearch && matchRole && matchStatus;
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
            Kelola Staff
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola akun Guru BK, Wali Kelas, dan Sekretaris — tambah akun baru, atur kelas, reset password, nonaktifkan, atau hapus akun.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm cursor-pointer"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Tambah Staff
        </button>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Staff</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{totalAccounts}</p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {bkCount} BK • {waliCount} Wali • {sekretarisCount} Sekr.
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Guru BK</p>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{bkCount}</p>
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
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col lg:flex-row gap-3 transition-colors">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari nama, username, atau kelas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 bg-slate-50 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 transition-all outline-none"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative min-w-[170px]">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 transition-all outline-none cursor-pointer"
            >
              <option value="all">Semua Role</option>
              <option value="guru_bk">Guru BK</option>
              <option value="wali_kelas">Wali Kelas</option>
              <option value="sekretaris">Sekretaris</option>
            </select>
          </div>
          <div className="relative min-w-[160px]">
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
      </div>

      {/* Tabel Akun Staff */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden transition-colors">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 dark:text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Memuat data akun staff...</span>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada akun staff yang sesuai
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Klik tombol &ldquo;Tambah Staff&rdquo; untuk membuat akun Guru BK, Wali Kelas, atau Sekretaris baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5 font-semibold">Nama & Username</th>
                  <th className="py-3.5 px-5 font-semibold">Role</th>
                  <th className="py-3.5 px-5 font-semibold">Kelas Penugasan</th>
                  <th className="py-3.5 px-5 font-semibold">Status</th>
                  <th className="py-3.5 px-5 font-semibold">Dibuat</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 text-sm">
                {filteredAccounts.map((account) => {
                  const isActive = account.is_active !== false;
                  const roleBadge = getRoleBadge(account.role);
                  return (
                    <tr
                      key={account._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">
                          {account.full_name || account.username}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          @{account.username}
                        </div>
                        {account.phone && (
                          <div className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{account.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${roleBadge.className}`}>
                          {roleBadge.label}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        {account.role === 'guru_bk' ? (
                          <span className="text-xs text-slate-400 dark:text-slate-500">Semua Kelas (BK)</span>
                        ) : account.class_id?.name ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                            <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{account.class_id.name}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-amber-600 dark:text-amber-400">Belum ditugaskan</span>
                        )}
                      </td>
                      <td className="py-4 px-5">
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
                      <td className="py-4 px-5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDate(account.createdAt)}
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(account)}
                            title="Edit & Reset Password"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggleStatus(account)}
                            disabled={togglingId === account._id}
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
                            onClick={() => setDeleteTarget(account)}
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

      {/* Modal Tambah / Edit Staff */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {editingAccount ? 'Edit Akun Staff & Reset Password' : 'Tambah Akun Staff Baru'}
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
                  Role Staff <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      role: nextRole,
                      class_id: nextRole === 'guru_bk' ? '' : prev.class_id
                    }));
                  }}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 cursor-pointer"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, full_name: e.target.value }))}
                  placeholder="Contoh: Budi Santoso, S.Pd"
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
                  value={formData.username}
                  onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
                  placeholder="Contoh: walikelas_xtjkt1"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    {formData.role === 'wali_kelas' ? 'Nomor WhatsApp Wali Kelas' : 'Nomor WhatsApp / HP (Opsional)'}
                  </span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
                {formData.role === 'wali_kelas' && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Nomor ini otomatis dihubungkan ke tombol &ldquo;Hubungi Wali Kelas&rdquo; di portal Wali Murid.
                  </p>
                )}
              </div>

              {needsClassAssignment && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Kelas Penugasan (Opsional)
                  </label>
                  <select
                    value={formData.class_id}
                    onChange={(e) => setFormData((prev) => ({ ...prev, class_id: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40 cursor-pointer"
                  >
                    <option value="">— Belum Ditugaskan ke Kelas —</option>
                    {activeClasses.map((cls) => (
                      <option key={cls._id} value={cls._id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    {editingAccount ? 'Reset Password (Opsional)' : 'Password *'}
                  </span>
                </label>
                <input
                  type="password"
                  required={!editingAccount}
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder={editingAccount ? 'Kosongkan jika tidak ingin mengubah password' : 'Minimal 6 karakter'}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/40"
                />
              </div>

              {editingAccount && (
                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Akun aktif (dapat login ke sistem)
                  </span>
                </label>
              )}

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
                  {editingAccount ? 'Simpan Perubahan' : 'Buat Akun'}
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
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Hapus Akun Staff?</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Akun <span className="font-semibold text-slate-700 dark:text-slate-200">{deleteTarget.full_name || deleteTarget.username}</span> (@{deleteTarget.username}) akan dihapus permanen. Anda juga bisa menonaktifkan akun jika hanya ingin menghentikan akses login.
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
