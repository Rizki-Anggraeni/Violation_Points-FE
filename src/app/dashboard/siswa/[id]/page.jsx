'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Edit,
  ShieldAlert,
  ShieldCheck,
  Award,
  CalendarCheck2,
  Loader2,
  Trash2,
  X,
  ArrowLeft,
  Phone
} from 'lucide-react';
import api from '../../../../lib/axios';

const EmptyState = ({ icon: Icon, message }) => (
  <div className="text-center py-10 px-6">
    <Icon className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{message}</p>
  </div>
);

const isAchievementRecord = (v) =>
  v.record_type === 'achievement' || Boolean(v.achievement_id) || (v.rule_id?.points ?? 0) < 0;

export default function StudentDetailPage() {
  const [student, setStudent] = useState(null);
  const [records, setRecords] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [selectedDateFilter, setSelectedDateFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser] = useState(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          return { role: payload.role || '' };
        } catch (e) {
          console.error('Gagal memproses token', e);
        }
      }
    }
    return { role: '' };
  });

  // Modal Hapus Catatan
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Modal Edit Catatan (Pelanggaran / Prestasi)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editType, setEditType] = useState('violation');
  const [recordFormData, setRecordFormData] = useState({
    rule_id: '',
    achievement_id: '',
    description: '',
    date: ''
  });
  const [rules, setRules] = useState([]);
  const [achievements, setAchievements] = useState([]);

  // Modal Edit Biodata Siswa
  const [isStudentEditModalOpen, setIsStudentEditModalOpen] = useState(false);
  const [studentFormData, setStudentFormData] = useState({
    nis: '',
    name: '',
    class_id: '',
    parrent_phone: ''
  });
  const [classes, setClasses] = useState([]);

  const params = useParams();
  const { id } = params;

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [studentRes, rulesRes, achRes, classesRes, violationsRes, attendancesRes] = await Promise.all([
          api.get(`/students/${id}`),
          api.get('/violation-rules').catch(() => ({ data: [] })),
          api.get('/achievements').catch(() => ({ data: [] })),
          api.get('/classes').catch(() => ({ data: [] })),
          api.get('/violations').catch(() => ({ data: [] })),
          api.get('/attendances').catch(() => ({ data: [] }))
        ]);

        setStudent(studentRes.data);
        setRules((rulesRes.data || []).filter((r) => Number(r.points) >= 0));
        setAchievements(achRes.data || []);
        setClasses(classesRes.data || []);

        const studentRecords = (violationsRes.data || [])
          .filter((v) => (v.student_id?._id || v.student_id) === id)
          .sort((a, b) => new Date(b.date) - new Date(a.date));
        setRecords(studentRecords);

        const normalizedAttendances = [];
        (attendancesRes.data || []).forEach((item) => {
          if (item.records && Array.isArray(item.records)) {
            const studentRecord = item.records.find((r) => (r.student_id?._id || r.student_id) === id);
            if (studentRecord) {
              normalizedAttendances.push({
                _id: `${item._id}_${id}`,
                date: item.date,
                schedule_id: item.schedule_id,
                status: studentRecord.status
              });
            }
          } else if ((item.student_id?._id || item.student_id) === id) {
            normalizedAttendances.push(item);
          }
        });

        setAttendances(normalizedAttendances.sort((a, b) => new Date(b.date) - new Date(a.date)));
      } catch (error) {
        console.error('Gagal mengambil data detail siswa:', error);
        setStudent(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const refreshData = async () => {
    try {
      const [studentRes, violationsRes] = await Promise.all([
        api.get(`/students/${id}`),
        api.get('/violations')
      ]);
      setStudent(studentRes.data);
      const studentRecords = (violationsRes.data || [])
        .filter((v) => (v.student_id?._id || v.student_id) === id)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      setRecords(studentRecords);
    } catch (error) {
      console.error('Gagal refresh data:', error);
    }
  };

  const handleEditStudentClick = () => {
    setStudentFormData({
      nis: student.nis || '',
      name: student.name || '',
      class_id: student.class_id?._id || student.class_id || '',
      parrent_phone: student.parrent_phone || ''
    });
    setIsStudentEditModalOpen(true);
  };

  const handleEditStudentSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/students/${id}`, studentFormData);
      setIsStudentEditModalOpen(false);
      await refreshData();
    } catch (error) {
      console.error('Gagal mengedit data siswa', error);
      alert('Gagal menyimpan perubahan');
    }
  };

  const handleEditRecordClick = (record) => {
    const isAch = isAchievementRecord(record);
    setEditId(record._id);
    setEditType(isAch ? 'achievement' : 'violation');
    setRecordFormData({
      rule_id: isAch ? '' : (record.rule_id?._id || ''),
      achievement_id: isAch ? (record.achievement_id?._id || record.rule_id?._id || '') : '',
      description: record.description || '',
      date: record.date ? new Date(record.date).toISOString().substring(0, 10) : new Date().toISOString().substring(0, 10)
    });
    setIsEditModalOpen(true);
  };

  const handleEditRecordSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        student_id: id,
        date: recordFormData.date,
        description: recordFormData.description,
        ...(editType === 'achievement'
          ? { achievement_id: recordFormData.achievement_id, rule_id: null }
          : { rule_id: recordFormData.rule_id, achievement_id: null })
      };
      await api.put(`/violations/${editId}`, payload);
      setIsEditModalOpen(false);
      setEditId(null);
      await refreshData();
    } catch (error) {
      console.error('Gagal mengedit catatan', error);
      alert('Gagal menyimpan perubahan');
    }
  };

  const confirmDelete = (record) => {
    setDeleteTarget(record);
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/violations/${deleteTarget._id}`);
      await refreshData();
      setIsDeleteModalOpen(false);
      setDeleteTarget(null);
    } catch (error) {
      console.error('Gagal menghapus catatan', error);
      alert('Gagal menghapus catatan');
    }
  };

  const getWarningStatus = (points) => {
    if (points >= 76) return { text: 'Peringatan Keras', dot: 'bg-red-600', bar: 'bg-red-600', isDanger: true };
    if (points >= 51) return { text: 'Peringatan 2', dot: 'bg-red-500', bar: 'bg-red-500', isDanger: true };
    if (points >= 21) return { text: 'Peringatan 1', dot: 'bg-amber-500', bar: 'bg-amber-500', isDanger: false };
    return { text: 'Aman', dot: 'bg-emerald-600', bar: 'bg-[#0f5c4d]', isDanger: false };
  };

  const getAttendanceDot = (status) => {
    switch (status) {
      case 'Hadir':
        return 'bg-emerald-600';
      case 'Sakit':
        return 'bg-amber-500';
      case 'Izin':
        return 'bg-blue-600';
      case 'Alpa':
        return 'bg-red-600';
      default:
        return 'bg-slate-400';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const filteredAttendances = attendances.filter((a) => {
    if (!selectedDateFilter) return true;
    const aDate = new Date(a.date).toISOString().split('T')[0];
    return aDate === selectedDateFilter;
  });

  const canManageData = ['admin', 'bk', 'guru_bk'].includes(currentUser.role);
  const canEditProfile = ['admin', 'bk', 'guru_bk', 'wali_kelas'].includes(currentUser.role);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-md p-12 text-center max-w-md mx-auto mt-10">
        <User className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
        <h3 className="mt-3 text-base font-bold text-slate-800 dark:text-slate-100">Siswa Tidak Ditemukan</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Data siswa dengan ID ini tidak ditemukan dalam sistem.
        </p>
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1.5 mt-5 px-4 py-2 text-xs font-medium text-white bg-[#1b2a41] hover:bg-[#142033] rounded-md"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Data Siswa
        </Link>
      </div>
    );
  }

  // Pisahkan riwayat pelanggaran murni vs riwayat prestasi
  const studentViolations = records.filter((r) => !isAchievementRecord(r));
  const studentAchievements = records.filter((r) => isAchievementRecord(r));

  const totalViolationPointsAdded = studentViolations.reduce(
    (sum, v) => sum + Math.max(0, Number(v.rule_id?.points || 0)),
    0
  );
  const totalAchievementPointsReduced = studentAchievements.reduce(
    (sum, a) => sum + Math.abs(Number(a.achievement_id?.points_reduction || a.rule_id?.points || 0)),
    0
  );

  const totalPoints = student.total_points || 0;
  const progressWidth = Math.min(totalPoints, 100);
  const warningStatus = getWarningStatus(totalPoints);

  return (
    <div className="max-w-7xl mx-auto space-y-5 font-sans">
      {/* Tombol Kembali */}
      <div>
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Data Siswa
        </Link>
      </div>

      {/* 1. Bar Identitas Siswa */}
      <section className="bg-white dark:bg-slate-800 p-5 rounded-md border border-[#E2E8F0] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-md bg-slate-100 dark:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 flex items-center justify-center text-slate-500 dark:text-slate-300 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">{student.name}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              NIS: <span className="font-medium text-slate-700 dark:text-slate-300">{student.nis}</span> &middot; Kelas:{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {student.class_id?.name || 'Belum ada kelas'}
              </span>
              {student.parrent_phone && (
                <>
                  {' '}
                  &middot;{' '}
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {student.parrent_phone}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEditProfile && (
            <button
              onClick={handleEditStudentClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 rounded-md transition-colors cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5 text-slate-400" />
              Edit Biodata
            </button>
          )}
          {canManageData && (
            <>
              <Link
                href="/dashboard/violations?action=add-achievement"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors"
              >
                <Award className="w-3.5 h-3.5" />
                Catat Prestasi
              </Link>
              <Link
                href="/dashboard/violations?action=add"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1b2a41] hover:bg-[#142033] rounded-md transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Catat Pelanggaran
              </Link>
            </>
          )}
        </div>
      </section>

      {/* 2. Ringkasan 3 Kartu Bersih */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Poin Saat Ini */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-md border border-[#E2E8F0] dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Akumulasi Poin Aktif</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <span className={`w-2 h-2 rounded-full ${warningStatus.dot}`} />
              {warningStatus.text}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span
              className={`text-2xl font-bold ${
                warningStatus.isDanger ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {totalPoints}
            </span>
            <span className="text-xs text-slate-400">/ 100 Poin</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-sm overflow-hidden mt-3">
            <div className={`h-full ${warningStatus.bar}`} style={{ width: `${progressWidth}%` }} />
          </div>
        </div>

        {/* Ringkasan Pelanggaran */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-md border border-[#E2E8F0] dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Catatan Pelanggaran</span>
            <ShieldAlert className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-bold ${
                studentViolations.length > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {studentViolations.length}
            </span>
            <span className="text-xs text-slate-400">kasus</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Total penambahan: +{totalViolationPointsAdded} poin
          </p>
        </div>

        {/* Ringkasan Prestasi */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-md border border-[#E2E8F0] dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Catatan Prestasi</span>
            <Award className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {studentAchievements.length}
            </span>
            <span className="text-xs text-slate-400">prestasi</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Total pengurangan: -{totalAchievementPointsReduced} poin
          </p>
        </div>
      </section>

      {/* 3. Riwayat Pelanggaran & Riwayat Prestasi (TERPISAH) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Tabel Riwayat Pelanggaran */}
        <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-slate-400" />
              <div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Riwayat Pelanggaran</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Catatan pelanggaran tata tertib siswa.</p>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {studentViolations.length} data
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            {studentViolations.length > 0 ? (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-[#E2E8F0] dark:border-slate-700">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">Tanggal</th>
                    <th className="text-left font-semibold px-4 py-3">Jenis Pelanggaran</th>
                    <th className="text-center font-semibold px-4 py-3">Poin</th>
                    {canManageData && <th className="text-center font-semibold px-4 py-3">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {studentViolations.map((v) => (
                    <tr key={v._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(v.date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                          {v.rule_id?.violation_name || 'Aturan Dihapus'}
                        </div>
                        {v.description && (
                          <div className="text-xs text-slate-400 mt-0.5 italic">&quot;{v.description}&quot;</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-red-600 dark:text-red-400">
                          +{v.rule_id?.points || 0}
                        </span>
                      </td>
                      {canManageData && (
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => handleEditRecordClick(v)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors mr-1 cursor-pointer"
                            title="Edit Pelanggaran"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => confirmDelete(v)}
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                            title="Hapus Pelanggaran"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <EmptyState icon={ShieldCheck} message="Siswa ini tidak memiliki riwayat pelanggaran." />
            )}
          </div>
        </div>

        {/* Tabel Riwayat Prestasi */}
        <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Award className="w-4 h-4 text-slate-400" />
              <div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Riwayat Prestasi</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Penghargaan dan pengurangan poin siswa.</p>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {studentAchievements.length} data
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            {studentAchievements.length > 0 ? (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-[#E2E8F0] dark:border-slate-700">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">Tanggal</th>
                    <th className="text-left font-semibold px-4 py-3">Nama Prestasi</th>
                    <th className="text-center font-semibold px-4 py-3">Poin</th>
                    {canManageData && <th className="text-center font-semibold px-4 py-3">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {studentAchievements.map((a) => {
                    const achName = a.achievement_id?.achievement_name || a.rule_id?.violation_name || 'Prestasi';
                    const pts = Math.abs(Number(a.achievement_id?.points_reduction || a.rule_id?.points || 0));
                    return (
                      <tr key={a._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(a.date)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                            {achName}
                          </div>
                          {a.description && (
                            <div className="text-xs text-slate-400 mt-0.5 italic">&quot;{a.description}&quot;</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            -{pts}
                          </span>
                        </td>
                        {canManageData && (
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <button
                              onClick={() => handleEditRecordClick(a)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors mr-1 cursor-pointer"
                              title="Edit Prestasi"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => confirmDelete(a)}
                              className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                              title="Hapus Prestasi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <EmptyState icon={Award} message="Belum ada catatan prestasi untuk siswa ini." />
            )}
          </div>
        </div>
      </section>

      {/* 4. Riwayat Presensi */}
      <section className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarCheck2 className="w-4 h-4 text-slate-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Riwayat Presensi</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Catatan kehadiran harian per jam pelajaran.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:border-slate-400 outline-none bg-slate-50 dark:bg-slate-900"
              title="Filter berdasarkan tanggal spesifik"
            />
            {selectedDateFilter && (
              <button
                onClick={() => setSelectedDateFilter('')}
                className="p-1.5 text-slate-400 hover:text-red-600 border border-[#E2E8F0] dark:border-slate-700 rounded-md cursor-pointer"
                title="Hapus filter tanggal"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          {filteredAttendances.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-[#E2E8F0] dark:border-slate-700">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">Tanggal</th>
                  <th className="text-left font-semibold px-5 py-3">Pelajaran &amp; Jam</th>
                  <th className="text-center font-semibold px-5 py-3 w-32">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredAttendances.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-5 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
                      {formatDate(a.date)}
                      <span className="text-xs text-slate-400 ml-2">
                        ({['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date(a.date).getDay()]})
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                        {a.schedule_id?.subject_id?.name || a.schedule_id?.subject_name || a.schedule_id?.subject || 'Sesi Kelas'}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {a.schedule_id?.start_time ? `${a.schedule_id.start_time} - ${a.schedule_id.end_time}` : '-'}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                        <span className={`w-2 h-2 rounded-full ${getAttendanceDot(a.status)}`} />
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon={CalendarCheck2}
              message={
                selectedDateFilter
                  ? `Tidak ada riwayat presensi pada tanggal ${formatDate(selectedDateFilter)}.`
                  : 'Belum ada data presensi untuk siswa ini.'
              }
            />
          )}
        </div>
      </section>

      {/* Modal Edit Catatan (Pelanggaran atau Prestasi) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-50 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-xl border border-[#E2E8F0] dark:border-slate-700 w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
                {editType === 'achievement' ? 'Edit Catatan Prestasi' : 'Edit Catatan Pelanggaran'}
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditRecordSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={recordFormData.date}
                  onChange={(e) => setRecordFormData({ ...recordFormData, date: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                />
              </div>

              {editType === 'achievement' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Prestasi
                  </label>
                  <select
                    required
                    value={recordFormData.achievement_id}
                    onChange={(e) => setRecordFormData({ ...recordFormData, achievement_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                  >
                    <option value="">-- Pilih Prestasi --</option>
                    {achievements.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.achievement_name} (-{a.points_reduction} Poin)
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Pelanggaran
                  </label>
                  <select
                    required
                    value={recordFormData.rule_id}
                    onChange={(e) => setRecordFormData({ ...recordFormData, rule_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                  >
                    <option value="">-- Pilih Aturan --</option>
                    {rules.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.violation_name} (+{r.points} Poin)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan Tambahan
                </label>
                <textarea
                  rows="3"
                  value={recordFormData.description}
                  onChange={(e) => setRecordFormData({ ...recordFormData, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-200 text-sm font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-white rounded-md font-medium text-sm transition-colors cursor-pointer ${
                    editType === 'achievement'
                      ? 'bg-[#0f5c4d] hover:bg-[#0b473b]'
                      : 'bg-[#1b2a41] hover:bg-[#142033]'
                  }`}
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {isDeleteModalOpen && deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-50 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-xl border border-[#E2E8F0] dark:border-slate-700 w-full max-w-sm overflow-hidden text-center p-6">
            <Trash2 className="w-10 h-10 text-red-600 dark:text-red-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1.5">
              {isAchievementRecord(deleteTarget) ? 'Hapus Catatan Prestasi?' : 'Hapus Catatan Pelanggaran?'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {isAchievementRecord(deleteTarget)
                ? 'Yakin ingin menghapus catatan prestasi ini? Pengurangan poin siswa akan dikembalikan.'
                : 'Yakin ingin menghapus riwayat pelanggaran ini? Poin pelanggaran siswa akan otomatis dikurangi.'}
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteTarget(null);
                }}
                className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 font-medium text-sm transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={executeDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 font-medium text-sm transition-colors cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Data Siswa */}
      {isStudentEditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-50 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-xl border border-[#E2E8F0] dark:border-slate-700 w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Edit Data Siswa</h3>
              <button
                onClick={() => setIsStudentEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditStudentSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">NIS</label>
                <input
                  type="text"
                  required
                  value={studentFormData.nis}
                  onChange={(e) => setStudentFormData({ ...studentFormData, nis: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={studentFormData.name}
                  onChange={(e) => setStudentFormData({ ...studentFormData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Kelas</label>
                <select
                  required
                  value={studentFormData.class_id}
                  onChange={(e) => setStudentFormData({ ...studentFormData, class_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                >
                  <option value="">-- Pilih Kelas --</option>
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  No. HP Orang Tua (Opsional)
                </label>
                <input
                  type="text"
                  value={studentFormData.parrent_phone}
                  onChange={(e) => setStudentFormData({ ...studentFormData, parrent_phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:border-slate-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsStudentEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-200 text-sm font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0f5c4d] hover:bg-[#0b473b] text-white rounded-md font-medium text-sm transition-colors cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
