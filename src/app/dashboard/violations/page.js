'use client';
import { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Plus, Search, Loader2, BookAlert, Calendar, User, FileText, X, CheckCircle, Edit, Trash2, Download, Award } from 'lucide-react';
import api from '../../../lib/axios';
import ReportExportModal from '../../../components/ReportExportModal';

// Helper component for empty states in tables
const EmptyState = ({ icon: Icon, message }) => (
  <div className="text-center py-10 px-6">
    <Icon className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
    <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">{message}</p>
  </div>
);

export default function ViolationsLogPage() {
  const [violations, setViolations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('action') === 'add' || params.get('action') === 'add-achievement';
    }
    return false;
  });
  const [students, setStudents] = useState([]);
  const [rulesList, setRulesList] = useState([]);
  const [achievementsList, setAchievementsList] = useState([]);
  const [entryType, setEntryType] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('action') === 'add-achievement' ? 'achievement' : 'violation';
    }
    return 'violation';
  });
  const [formData, setFormData] = useState({ student_id: '', rule_id: '', achievement_id: '', date: new Date().toISOString().split('T')[0], description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userRole] = useState(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          return payload.role || '';
        } catch (e) {
          console.error("Token decoding error", e);
        }
      }
    }
    return '';
  });
  const [successMessage, setSuccessMessage] = useState('');
  
  // State untuk Fitur Edit & Hapus
  const [editId, setEditId] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // State untuk Live Search Dropdown Modal
  const [studentSearch, setStudentSearch] = useState('');
  const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);
  const [ruleSearch, setRuleSearch] = useState('');
  const [isRuleDropdownOpen, setIsRuleDropdownOpen] = useState(false);

  const showSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Handler untuk membuka modal tambah pelanggaran
  const handleAddClick = useCallback(() => {
    setEditId(null);
    setEntryType('violation');
    setFormData({ student_id: '', rule_id: '', achievement_id: '', date: new Date().toISOString().split('T')[0], description: '' });
    setStudentSearch('');
    setRuleSearch('');
    setIsModalOpen(true);
  }, []);

  // Handler untuk membuka modal tambah catatan prestasi
  const handleAddAchievementClick = useCallback(() => {
    setEditId(null);
    setEntryType('achievement');
    setFormData({ student_id: '', rule_id: '', achievement_id: '', date: new Date().toISOString().split('T')[0], description: '' });
    setStudentSearch('');
    setRuleSearch('');
    setIsModalOpen(true);
  }, []);

  useEffect(() => {
    const fetchViolations = async () => {
      setIsLoading(true);
      try {
        const response = await api.get('/violations');
        // Urutkan dari yang paling baru
        const sortedData = response.data.sort((a, b) => new Date(b.date) - new Date(a.date));
        setViolations(sortedData);
      } catch (error) {
        console.error("Gagal mengambil data pelanggaran:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchViolations();

    // Bersihkan parameter dari URL jika ada action=add atau action=add-achievement
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'add' || params.get('action') === 'add-achievement') {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, []);

  // Ambil data form (siswa, aturan pelanggaran & prestasi) saat modal mulai dibuka
  useEffect(() => {
    if (isModalOpen && students.length === 0) {
      const fetchFormData = async () => {
        try {
          const [studentsRes, rulesRes, achRes] = await Promise.all([
            api.get('/students'),
            api.get('/violation-rules'),
            api.get('/achievements').catch(() => ({ data: [] }))
          ]);
          setStudents(studentsRes.data || []);
          setRulesList((rulesRes.data || []).filter((r) => Number(r.points) >= 0));
          setAchievementsList(achRes.data || []);
        } catch (err) {
          console.error("Gagal mengambil data form", err);
        }
      };
      fetchFormData();
    }
  }, [isModalOpen, students.length]);

  // Handler untuk membuka modal edit
  const handleEditClick = (v) => {
    const isAch = v.record_type === 'achievement' || Boolean(v.achievement_id);
    setEditId(v._id);
    setEntryType(isAch ? 'achievement' : 'violation');
    setFormData({
      student_id: v.student_id?._id || '',
      rule_id: isAch ? '' : (v.rule_id?._id || ''),
      achievement_id: isAch ? (v.achievement_id?._id || v.rule_id?._id || '') : '',
      date: new Date(v.date).toISOString().split('T')[0],
      description: v.description || ''
    });
    setStudentSearch(v.student_id ? `${v.student_id.name} (NIS: ${v.student_id.nis})` : '');
    if (isAch) {
      const achName = v.achievement_id?.achievement_name || v.rule_id?.violation_name || '';
      const achPts = Math.abs(v.achievement_id?.points_reduction || v.rule_id?.points || 0);
      setRuleSearch(achName ? `${achName} (-${achPts} Poin)` : '');
    } else {
      setRuleSearch(v.rule_id ? `${v.rule_id.violation_name} (+${v.rule_id.points} Poin)` : '');
    }
    setIsModalOpen(true);
  };

  const handleSubmitViolation = async (e) => {
    e.preventDefault();
    const hasSelectedItem = entryType === 'achievement' ? Boolean(formData.achievement_id) : Boolean(formData.rule_id);
    if (!formData.student_id || !hasSelectedItem) {
      alert(entryType === 'achievement'
        ? 'Silakan pilih Siswa dan Jenis Prestasi dari daftar.'
        : 'Silakan pilih Siswa dan Jenis Pelanggaran dari daftar.');
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        student_id: formData.student_id,
        date: formData.date,
        description: formData.description,
        ...(entryType === 'achievement'
          ? { achievement_id: formData.achievement_id, rule_id: null }
          : { rule_id: formData.rule_id, achievement_id: null })
      };

      if (editId) {
        await api.put(`/violations/${editId}`, payload);
        showSuccess(entryType === 'achievement' ? 'Data prestasi berhasil diperbarui!' : 'Data pelanggaran berhasil diperbarui!');
      } else {
        await api.post('/violations', payload);
        showSuccess(entryType === 'achievement' ? 'Data prestasi berhasil dicatat!' : 'Data pelanggaran berhasil dicatat!');
      }
      
      setIsModalOpen(false);
      setEditId(null);
      
      const response = await api.get('/violations');
      setViolations(response.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (error) {
      console.error("Gagal menyimpan pelanggaran:", error);
      alert(error.response?.data?.message || 'Terjadi kesalahan sistem saat menyimpan pelanggaran');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (id) => {
    setDeleteId(id);
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    try {
      await api.delete(`/violations/${deleteId}`);
      showSuccess('Catatan pelanggaran berhasil dihapus!');
      setIsDeleteModalOpen(false);
      setDeleteId(null);
      const response = await api.get('/violations');
      setViolations(response.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (error) {
      console.error("Gagal menghapus:", error);
      alert(error.response?.data?.message || 'Gagal menghapus pelanggaran');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const isAchievementRecord = (v) =>
    v.record_type === 'achievement' || Boolean(v.achievement_id) || (v.rule_id?.points ?? 0) < 0;

  const totalViolationRecords = violations.filter((v) => !isAchievementRecord(v)).length;
  const totalAchievementRecords = violations.filter((v) => isAchievementRecord(v)).length;

  // Filter data berdasarkan jenis catatan (Semua / Pelanggaran / Prestasi) dan pencarian
  const filteredViolations = violations.filter((v) => {
    const isAch = isAchievementRecord(v);
    if (typeFilter === 'violation' && isAch) return false;
    if (typeFilter === 'achievement' && !isAch) return false;

    const query = searchTerm.toLowerCase();
    return (
      !query ||
      v.student_id?.name?.toLowerCase().includes(query) ||
      v.student_id?.nis?.toLowerCase().includes(query) ||
      v.rule_id?.violation_name?.toLowerCase().includes(query)
    );
  });

  // Filter data dropdown pada modal
  const filteredStudentsList = students.filter(s =>
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.nis.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const filteredRulesList = rulesList.filter(r =>
    r.violation_name.toLowerCase().includes(ruleSearch.toLowerCase())
  );

  const filteredAchievementsList = achievementsList.filter(a =>
    (a.achievement_name || '').toLowerCase().includes(ruleSearch.toLowerCase())
  );

  const canAddViolation = ['admin', 'guru_bk', 'bk'].includes(userRole);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="w-12 h-12 animate-spin text-emerald-600 dark:text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notifikasi Sukses */}
      {successMessage && (
        <div className="fixed top-4 right-4 z-100 bg-emerald-500 text-white px-4 py-3 rounded-xl shadow-lg flex items-center animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle className="w-5 h-5 mr-3" />
          <span className="text-sm font-medium pr-2">{successMessage}</span>
          <button onClick={() => setSuccessMessage('')} className="ml-auto pl-2 border-l border-emerald-400/50 hover:text-emerald-200 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-slate-500 dark:text-slate-400" />
            Log Pelanggaran &amp; Prestasi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Daftar riwayat pelanggaran dan pengurangan poin prestasi siswa.</p>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-wrap w-full lg:w-auto items-center gap-2.5">
          <div className="relative flex-1 min-w-48 sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input 
              type="text" 
              placeholder="Cari nama atau catatan..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-md focus:outline-none focus:border-slate-400 placeholder-slate-400 dark:placeholder-slate-500 transition-colors"
            />
          </div>
          {canAddViolation && (
            <>
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="shrink-0 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-600 px-3.5 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Rekap</span>
              </button>
              <button
                onClick={handleAddAchievementClick}
                className="shrink-0 bg-[#0f5c4d] hover:bg-[#0b473b] text-white px-3.5 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>Catat Prestasi</span>
              </button>
              <button 
                onClick={handleAddClick}
                className="shrink-0 bg-[#1b2a41] hover:bg-[#142033] text-white px-3.5 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer">
                <Plus className="w-4 h-4" />
                <span>Catat Pelanggaran</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter Tab: Semua / Pelanggaran / Prestasi */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTypeFilter('all')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            typeFilter === 'all'
              ? 'bg-[#1b2a41] text-white border-[#1b2a41]'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          Semua ({violations.length})
        </button>
        <button
          type="button"
          onClick={() => setTypeFilter('violation')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            typeFilter === 'violation'
              ? 'bg-[#1b2a41] text-white border-[#1b2a41]'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${typeFilter === 'violation' ? 'bg-red-400' : 'bg-red-600'}`} />
          Pelanggaran ({totalViolationRecords})
        </button>
        <button
          type="button"
          onClick={() => setTypeFilter('achievement')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            typeFilter === 'achievement'
              ? 'bg-[#0f5c4d] text-white border-[#0f5c4d]'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${typeFilter === 'achievement' ? 'bg-emerald-300' : 'bg-emerald-600'}`} />
          Prestasi ({totalAchievementRecords})
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          {filteredViolations.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 border-b border-[#E2E8F0] dark:border-slate-700">
                <tr>
                  <th className="text-left font-semibold px-5 py-3.5">Tanggal</th>
                  <th className="text-left font-semibold px-5 py-3.5">Siswa</th>
                  <th className="text-left font-semibold px-5 py-3.5">Pelanggaran / Prestasi</th>
                  <th className="text-center font-semibold px-5 py-3.5">Poin</th>
                  <th className="text-left font-semibold px-5 py-3.5">Pelapor</th>
                  {canAddViolation && <th className="text-center font-semibold px-5 py-3.5 w-28">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredViolations.map(v => (
                  <tr key={v._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-5 py-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        {formatDate(v.date)}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        {v.student_id?.name || 'Siswa Dihapus'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 ml-6">
                        NIS: {v.student_id?.nis || '-'}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-2 max-w-xs">
                        <FileText className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
                        <span className="text-slate-700 dark:text-slate-200 font-medium line-clamp-2">
                          {v.rule_id?.violation_name || 'Aturan Dihapus'}
                        </span>
                      </div>
                      {v.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 ml-6 line-clamp-1 italic">
                          &quot;{v.description}&quot;
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className={`inline-flex items-center justify-center border border-[#E2E8F0] dark:border-slate-700 font-semibold px-2 py-0.5 rounded-md text-xs min-w-10 ${
                        (v.rule_id?.points || 0) < 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {(v.rule_id?.points || 0) > 0 ? `+${v.rule_id.points}` : (v.rule_id?.points || 0)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-500 dark:text-slate-400">
                      {v.reported_by?.username || '-'}
                    </td>
                    {canAddViolation && (
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => handleEditClick(v)} className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-md transition-colors" title="Edit">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => confirmDelete(v._id)} className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700 rounded-md transition-colors" title="Hapus">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState icon={BookAlert} message={searchTerm ? "Tidak ada pelanggaran yang cocok dengan pencarian." : "Belum ada riwayat pelanggaran tercatat."} />
          )}
        </div>
      </div>

      {/* Modal Form Tambah Pelanggaran */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center px-4 py-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-transparent dark:border-slate-700 w-full max-w-lg flex flex-col max-h-full animate-in fade-in zoom-in-95 duration-200 relative">
            <div className="flex justify-between items-center px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700 shrink-0">
              <h3 className="font-bold text-slate-800 dark:text-slate-100">
                {editId
                  ? (entryType === 'achievement' ? 'Edit Catatan Prestasi' : 'Edit Catatan Pelanggaran')
                  : (entryType === 'achievement' ? 'Catat Prestasi Siswa' : 'Catat Pelanggaran Baru')}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitViolation} className="p-6 space-y-4 overflow-y-auto">
              {/* Live Search Pilihan Siswa */}
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Pilih Siswa</label>
                <input
                  type="text"
                  required={!formData.student_id}
                  placeholder="Ketik nama atau NIS siswa..."
                  value={studentSearch}
                  onChange={(e) => {
                    setStudentSearch(e.target.value);
                    setIsStudentDropdownOpen(true);
                    setFormData({ ...formData, student_id: '' });
                  }}
                  onFocus={() => setIsStudentDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsStudentDropdownOpen(false), 200)}
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-colors"
                />
                {isStudentDropdownOpen && (
                  <ul className="absolute z-10 w-full mt-1 max-h-48 overflow-y-auto bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg">
                    {filteredStudentsList.length > 0 ? filteredStudentsList.map(s => (
                      <li key={s._id} className="px-3 py-2.5 hover:bg-emerald-50 dark:hover:bg-slate-600 cursor-pointer text-slate-800 dark:text-slate-100 text-sm border-b border-slate-50 dark:border-slate-600 last:border-0"
                          onMouseDown={() => { setFormData({ ...formData, student_id: s._id }); setStudentSearch(`${s.name} (NIS: ${s.nis})`); setIsStudentDropdownOpen(false); }}>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">NIS: {s.nis}</div>
                      </li>
                    )) : <li className="px-3 py-2 text-slate-500 dark:text-slate-400 text-sm">Siswa tidak ditemukan</li>}
                  </ul>
                )}
              </div>
              
              {/* Indikator Jenis Catatan (sesuai tombol yang diklik) */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Jenis Catatan</label>
                {entryType === 'achievement' ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0f5c4d] text-white">
                    <Award className="w-3.5 h-3.5" />
                    Prestasi (- Poin)
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#1b2a41] text-white">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Pelanggaran (+ Poin)
                  </div>
                )}
              </div>

              {/* Live Search Pilihan Aturan / Prestasi */}
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {entryType === 'achievement' ? 'Jenis Prestasi' : 'Jenis Pelanggaran'}
                </label>
                <input
                  type="text"
                  required={entryType === 'achievement' ? !formData.achievement_id : !formData.rule_id}
                  placeholder={entryType === 'achievement' ? 'Ketik nama prestasi...' : 'Ketik jenis pelanggaran...'}
                  value={ruleSearch}
                  onChange={(e) => {
                    setRuleSearch(e.target.value);
                    setIsRuleDropdownOpen(true);
                    setFormData({ ...formData, rule_id: '', achievement_id: '' });
                  }}
                  onFocus={() => setIsRuleDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsRuleDropdownOpen(false), 200)}
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-colors"
                />
                {isRuleDropdownOpen && (
                  <ul className="absolute z-10 w-full mt-1 max-h-48 overflow-y-auto bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg">
                    {entryType === 'achievement' ? (
                      filteredAchievementsList.length > 0 ? filteredAchievementsList.map(a => (
                        <li key={a._id} className="px-3 py-2.5 hover:bg-emerald-50 dark:hover:bg-slate-600 cursor-pointer text-slate-800 dark:text-slate-100 text-sm border-b border-slate-50 dark:border-slate-600 last:border-0 flex justify-between items-center"
                            onMouseDown={() => { setFormData({ ...formData, achievement_id: a._id, rule_id: '' }); setRuleSearch(`${a.achievement_name} (-${a.points_reduction} Poin)`); setIsRuleDropdownOpen(false); }}>
                          <span className="line-clamp-2 pr-2">{a.achievement_name}</span>
                          <span className="font-semibold text-xs shrink-0 border border-[#E2E8F0] dark:border-slate-600 px-2 py-0.5 rounded-md text-emerald-700 dark:text-emerald-400">
                            -{a.points_reduction}
                          </span>
                        </li>
                      )) : <li className="px-3 py-2 text-slate-500 dark:text-slate-400 text-sm">Prestasi tidak ditemukan</li>
                    ) : (
                      filteredRulesList.length > 0 ? filteredRulesList.map(r => (
                        <li key={r._id} className="px-3 py-2.5 hover:bg-emerald-50 dark:hover:bg-slate-600 cursor-pointer text-slate-800 dark:text-slate-100 text-sm border-b border-slate-50 dark:border-slate-600 last:border-0 flex justify-between items-center"
                            onMouseDown={() => { setFormData({ ...formData, rule_id: r._id, achievement_id: '' }); setRuleSearch(`${r.violation_name} (+${r.points} Poin)`); setIsRuleDropdownOpen(false); }}>
                          <span className="line-clamp-2 pr-2">{r.violation_name}</span>
                          <span className="font-semibold text-xs shrink-0 border border-[#E2E8F0] dark:border-slate-600 px-2 py-0.5 rounded-md text-red-600 dark:text-red-400">
                            +{r.points}
                          </span>
                        </li>
                      )) : <li className="px-3 py-2 text-slate-500 dark:text-slate-400 text-sm">Aturan tidak ditemukan</li>
                    )}
                  </ul>
                )}
              </div>
              {/* Input Tanggal */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tanggal Kejadian</label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={e => setFormData({...formData, date: e.target.value})}
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-colors"
                />
              </div>
              {/* Input Keterangan Opsional */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Keterangan Tambahan (Opsional)</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  placeholder="Tulis detail kronologi atau catatan di sini..."
                  rows="3"
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-colors"
                ></textarea>
              </div>
              {/* Aksi Form */}
              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-5 py-2.5 text-white rounded-md font-medium text-sm disabled:opacity-50 transition-colors flex items-center cursor-pointer ${
                    entryType === 'achievement'
                      ? 'bg-[#0f5c4d] hover:bg-[#0b473b]'
                      : 'bg-[#1b2a41] hover:bg-[#142033]'
                  }`}
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {editId
                    ? 'Simpan Perubahan'
                    : (entryType === 'achievement' ? 'Simpan Prestasi' : 'Simpan Pelanggaran')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-60 flex items-center justify-center px-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-transparent dark:border-slate-700 w-full max-w-sm overflow-hidden text-center p-6 zoom-in-95 animate-in duration-200">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-950/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Hapus Pelanggaran</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Apakah Anda yakin ingin menghapus data pelanggaran ini? Aksi ini akan mengembalikan total poin siswa.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => { setIsDeleteModalOpen(false); setDeleteId(null); }} className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 font-medium text-sm transition-colors cursor-pointer">
                Batal
              </button>
              <button onClick={executeDelete} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium text-sm transition-colors cursor-pointer">
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Export Rekap Pelanggaran (Khusus Guru BK & Admin) */}
      <ReportExportModal
        isOpen={isExportModalOpen}
        mode="violation"
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
}
