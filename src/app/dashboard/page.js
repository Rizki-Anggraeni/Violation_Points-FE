'use client';

import { useState, useEffect } from 'react';
import { 
  Users, 
  AlertTriangle, 
  TrendingUp, 
  ShieldAlert, 
  BarChart3, 
  Eye, 
  Plus, 
  MoreVertical, 
  BookOpen,
  Award,
  ArrowRight,
  CheckCircle,
  Phone,
  X,
  Info,
  AlertCircle,
  MessageSquare
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '../../lib/axios';
import { getStudentRiskData } from '../../lib/knn';

// Helper untuk mendapatkan tanggal awal pekan (Senin)
const getStartOfWeek = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(new Date(d.setDate(diff)).setHours(0, 0, 0, 0));
};

// Helper untuk memformat tanggal ke YYYY-MM-DD untuk input date
const formatDateForInput = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export default function DashboardPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [role] = useState(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          return payload.role || '';
        } catch (e) {
          console.error('Gagal memproses token');
        }
      }
    }
    return '';
  });
  const [students, setStudents] = useState([]);
  const [violations, setViolations] = useState([]);
  const [knnData, setKnnData] = useState([]);
  const [knnStats, setKnnStats] = useState(null);
  const [selectedKnnDetail, setSelectedKnnDetail] = useState(null);
  const [isKnnModalOpen, setIsKnnModalOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (role === 'superadmin') {
      router.push('/dashboard/superadmin/staff');
      return;
    }
    if (role === 'orang_tua') {
      router.push('/dashboard/wali-murid');
      return;
    }

    let ignore = false;
    const fetchDashboardData = async () => {
      try {
        const [stuRes, vioRes] = await Promise.all([
            api.get('/students'),
            api.get('/violations')
        ]);
        if (!ignore) {
          setStudents(stuRes.data || []);
          setViolations(vioRes.data || []);
        }

        // Fetch data deteksi kerawanan KNN khusus Guru BK dan Admin
        if (role === 'admin' || role === 'guru_bk' || role === 'bk') {
          try {
            const knnRes = await getStudentRiskData(5);
            if (!ignore && knnRes?.success) {
              setKnnData(knnRes.data || []);
              setKnnStats(knnRes.stats || null);
            }
          } catch (knnErr) {
            console.error('Gagal mengambil data risiko KNN:', knnErr);
          }
        }
      } catch (e) {
        if (!ignore) {
          console.error('Gagal memuat data dashboard', e);
        }
      } finally {
        if (!ignore) {
          setIsMounted(true);
        }
      }
    };
    
    fetchDashboardData();

    return () => {
      ignore = true;
    };
  }, [role, router]);

  if (!isMounted) return null;

  if (role === 'wali_kelas' || role === 'sekretaris') {
    return <WaliKelasDashboard role={role} />;
  }

  if (role === 'orang_tua') {
    return null;
  }

  // Kalkulasi Data Admin/Guru BK (hanya hitung pelanggaran murni, bukan prestasi)
  const totalSiswa = students.length;
  const now = new Date();
  const pureViolations = violations.filter(v => v.record_type !== 'achievement' && (v.rule_id?.points ?? 0) >= 0);
  const currentMonthViolations = pureViolations.filter(v => new Date(v.date).getMonth() === now.getMonth() && new Date(v.date).getFullYear() === now.getFullYear());
  
  const pelanggaranBulanIni = currentMonthViolations.length;
  const kasusBerat = currentMonthViolations.filter(v => v.rule_id?.category === 'Berat').length;
  const siswaPeringatan = students.filter(s => s.total_points >= 50).length;

  const monthlyPoints = Array(12).fill(0);
  pureViolations.forEach(v => {
      const d = new Date(v.date);
      if (d.getFullYear() === now.getFullYear()) {
          monthlyPoints[d.getMonth()] += (v.rule_id?.points || 0);
      }
  });
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const calculatedBarData = monthNames.map((name, i) => ({ name, poin: monthlyPoints[i] }));

  const categoryCount = { Ringan: 0, Sedang: 0, Berat: 0 };
  pureViolations.forEach(v => {
      if (v.rule_id?.category && categoryCount[v.rule_id.category] !== undefined) {
          categoryCount[v.rule_id.category]++;
      }
  });
  const calculatedPieData = [
    { name: 'Berat', value: categoryCount.Berat, fill: '#ef4444' },
    { name: 'Sedang', value: categoryCount.Sedang, fill: '#f59e0b' },
    { name: 'Ringan', value: categoryCount.Ringan, fill: '#3b82f6' },
  ];
  
  const filteredCalculatedPieData = calculatedPieData.filter(item => item.value > 0);

  const calculatedRecent = [...violations].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  const topRawanList = knnData
    .filter(item => item.classification?.label === 'Rawan' || item.classification?.label === 'Waspada')
    .slice(0, 5);

  const openKnnModal = (item) => {
    setSelectedKnnDetail(item);
    setIsKnnModalOpen(true);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Grid Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Siswa" value={totalSiswa} icon={Users} />
        <StatCard title="Pelanggaran (Bulan Ini)" value={pelanggaranBulanIni} icon={TrendingUp} />
        <StatCard title="Kasus Berat" value={kasusBerat} icon={AlertTriangle} highlight="danger" />
        <StatCard title="Siswa Peringatan" value={siswaPeringatan} icon={ShieldAlert} />
      </div>

      {/* SECTION KHUSUS GURU BK & ADMIN: Deteksi Tingkat Kerawanan Siswa (BK) */}
      {(role === 'admin' || role === 'guru_bk' || role === 'bk') && (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
          {/* Header */}
          <div className="p-5 sm:px-6 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                Pemetaan Kerawanan Siswa (Metode KNN)
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl">
                Rekap siswa yang berpotensi mengulangi pelanggaran berdasarkan akumulasi poin, alpa, dan keterlambatan.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/dashboard/student-risk"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0f5c4d] hover:bg-[#0b473b] text-white font-medium text-xs sm:text-sm rounded-md transition-colors"
              >
                Lihat Semua Data
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Quick Stats Bar */}
          {knnStats && (
            <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] dark:divide-slate-700 border-b border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
              <div className="p-4 text-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block uppercase tracking-wider">Kategori Rawan</span>
                <span className="text-2xl font-bold text-red-600 dark:text-red-400">{knnStats.total_rawan}</span>
                <span className="text-[11px] text-slate-400 dark:text-slate-400 block mt-0.5">{knnStats.percentage_rawan}% butuh tindakan segera</span>
              </div>
              <div className="p-4 text-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block uppercase tracking-wider">Kategori Waspada</span>
                <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{knnStats.total_waspada}</span>
                <span className="text-[11px] text-slate-400 dark:text-slate-400 block mt-0.5">{knnStats.percentage_waspada}% perlu dipantau</span>
              </div>
              <div className="p-4 text-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block uppercase tracking-wider">Kategori Aman</span>
                <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{knnStats.total_aman}</span>
                <span className="text-[11px] text-slate-400 dark:text-slate-400 block mt-0.5">{knnStats.percentage_aman}% tertib disiplin</span>
              </div>
            </div>
          )}

          {/* Top Siswa Rawan / Prioritas Intervensi */}
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Siswa Prioritas Penanganan BK (Risiko Paling Tinggi)
              </h4>
              <span className="text-xs text-slate-400">
                Ditampilkan 5 siswa teratas
              </span>
            </div>

            {topRawanList.length === 0 ? (
              <div className="p-8 text-center bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  Kedisiplinan Siswa Terpantau Baik
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Tidak ada siswa dalam kategori Rawan saat ini. Seluruh siswa terpantau dalam batas aman dan waspada.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <th className="px-4 py-3">Nama & Kelas</th>
                      <th className="px-4 py-3 text-center">Poin Pelanggaran</th>
                      <th className="px-4 py-3 text-center">Alpa</th>
                      <th className="px-4 py-3 text-center">Terlambat</th>
                      <th className="px-4 py-3">Tingkat Risiko Pelanggaran</th>
                      <th className="px-4 py-3">Tindakan Disarankan</th>
                      <th className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {topRawanList.map((item, idx) => {
                      const isRawan = item.classification?.label === 'Rawan';
                      return (
                        <tr key={item.student._id || idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">
                            <div>{item.student.name}</div>
                            <div className="text-[11px] text-slate-400 dark:text-slate-400 font-normal">
                              Kelas: {item.student.class_name} | NIS: {item.student.nis}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className={`text-xs font-semibold ${
                              item.metrics.points >= 50 
                                ? 'text-red-600 dark:text-red-400' 
                                : 'text-slate-700 dark:text-slate-200'
                            }`}>
                              {item.metrics.points} Poin
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">
                            {item.metrics.alpa > 0 ? <span className="text-red-600 dark:text-red-400 font-semibold">{item.metrics.alpa} hari</span> : '0'}
                          </td>
                          <td className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">
                            {item.metrics.late > 0 ? `${item.metrics.late}x` : '0'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                                  <span className={`w-2 h-2 rounded-full ${isRawan ? 'bg-red-600' : 'bg-amber-500'}`} />
                                  {item.classification?.label}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  ({item.classification?.confidence})
                                </span>
                              </div>
                              <div className="w-28 bg-slate-100 dark:bg-slate-700 h-1.5 rounded-sm overflow-hidden">
                                <div
                                  className={`h-full ${isRawan ? 'bg-red-600' : 'bg-amber-500'}`}
                                  style={{ width: isRawan ? '90%' : '55%' }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 max-w-xs text-xs text-slate-600 dark:text-slate-300">
                            <p className="line-clamp-2 leading-relaxed">
                              {item.classification?.recommendation}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => openKnnModal(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors border border-[#E2E8F0] dark:border-slate-600 cursor-pointer"
                              >
                                <Info className="w-3.5 h-3.5 text-slate-400" />
                                Detail
                              </button>
                              {item.student.parrent_phone && (
                                <a
                                  href={`https://wa.me/${item.student.parrent_phone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors border border-emerald-200 dark:border-emerald-800"
                                  title="WhatsApp Orang Tua"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                </a>
                              )}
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
        </div>
      )}

      {/* Area Grafik */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm lg:col-span-2 transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Statistik Pelanggaran per Bulan</h3>
          <div className="h-72 w-full">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={calculatedBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#64748b20" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip 
                    cursor={{ fill: '#64748b15' }} 
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: 'none', 
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      backgroundColor: '#1e293b',
                      color: '#f8fafc'
                    }} 
                  />
                  <Bar dataKey="poin" fill="#0f5c4d" radius={[3, 3, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Proporsi Kategori</h3>
          <div className="h-72 w-full flex items-center justify-center">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart>
                  <Pie 
                    data={filteredCalculatedPieData} 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={60} 
                    outerRadius={80} 
                    paddingAngle={5} 
                    dataKey="value"
                    label={({ percent }) => percent > 0 ? `${(percent * 100).toFixed(1)}%` : ''}
                  >
                    {filteredCalculatedPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: 'none', 
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      backgroundColor: '#1e293b',
                      color: '#f8fafc'
                    }} 
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle" 
                    payload={calculatedPieData.map(item => ({
                      id: item.name,
                      type: 'circle',
                      value: item.name,
                      color: item.fill
                    }))}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Tabel Catatan Terakhir */}
      <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden transition-colors">
        <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Catatan Pelanggaran &amp; Prestasi Terakhir</h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard/violations?action=add-achievement"
              className="inline-flex items-center justify-center px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white bg-[#0f5c4d] rounded-md hover:bg-[#0b473b] transition-colors"
            >
              <Award className="w-4 h-4 mr-1.5" />
              Catat Prestasi
            </Link>
            <Link 
              href="/dashboard/violations?action=add"
              className="inline-flex items-center justify-center px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white bg-[#1b2a41] rounded-md hover:bg-[#142033] transition-colors"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Catat Pelanggaran
            </Link>
            <Link href="/dashboard/violations" className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:underline pl-1">Lihat Semua</Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider border-b border-[#E2E8F0] dark:border-slate-700">
                <th className="px-6 py-3 font-semibold">Nama Siswa</th>
                <th className="px-6 py-3 font-semibold">Pelanggaran / Prestasi</th>
                <th className="px-6 py-3 font-semibold">Poin</th>
                <th className="px-6 py-3 font-semibold">Tanggal</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700 dark:text-slate-300 divide-y divide-slate-100 dark:divide-slate-700/60">
              {calculatedRecent.map((item) => {
                const pts = item.rule_id?.points || 0;
                const isAch = item.record_type === 'achievement' || pts < 0;
                return (
                  <tr key={item._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="px-6 py-3.5 font-medium text-slate-800 dark:text-slate-100">{item.student_id?.name || 'Siswa Dihapus'}</td>
                    <td className="px-6 py-3.5">{item.rule_id?.violation_name || 'Aturan Dihapus'}</td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border border-[#E2E8F0] dark:border-slate-700 ${
                        isAch ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {pts > 0 ? `+${pts}` : pts}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400">{formatDate(item.date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Penjelasan Kasus */}
      {isKnnModalOpen && selectedKnnDetail && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-800 z-10">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Detail Kerawanan Siswa</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Ringkasan perhitungan metode KNN berdasarkan data poin dan presensi</p>
              </div>
              <button
                onClick={() => setIsKnnModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Profil Siswa */}
              <div className="bg-slate-50 dark:bg-slate-700/60 p-4 rounded-xl border border-slate-200 dark:border-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">{selectedKnnDetail.student.name}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Kelas: <b>{selectedKnnDetail.student.class_name}</b> | NIS: <b>{selectedKnnDetail.student.nis}</b>
                  </p>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border border-[#E2E8F0] dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                    <span className={`w-2 h-2 rounded-full ${
                      selectedKnnDetail.classification.label === 'Rawan' ? 'bg-red-600' :
                      selectedKnnDetail.classification.label === 'Waspada' ? 'bg-amber-500' :
                      'bg-emerald-600'
                    }`} />
                    Status: {selectedKnnDetail.classification.label}
                  </span>
                </div>
              </div>

              {/* Mengapa Siswa Masuk Kategori Ini? */}
              <div className="bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-4 rounded-xl">
                <h5 className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  Mengapa Siswa Dinilai {selectedKnnDetail.classification.label}?
                </h5>
                <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  {selectedKnnDetail.classification.friendly?.whyReason || 
                   `Siswa memiliki akumulasi ${selectedKnnDetail.metrics.points} poin pelanggaran, serta tercatat ${selectedKnnDetail.metrics.alpa} kali alpa dan ${selectedKnnDetail.metrics.late} kali terlambat.`}
                </p>
              </div>

              {/* 3 Angka Catatan Perilaku Siswa */}
              <div>
                <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Catatan Perilaku Siswa di Sekolah
                </h5>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-xl">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Poin Pelanggaran</span>
                    <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
                      {selectedKnnDetail.metrics.points}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Batas SP: 100 Poin</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-xl">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Alpa / Bolos</span>
                    <span className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
                      {selectedKnnDetail.metrics.alpa}x
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Tanpa Keterangan</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-xl">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Keterlambatan</span>
                    <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                      {selectedKnnDetail.metrics.late}x
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Datang Terlambat</span>
                  </div>
                </div>
              </div>

              {/* Rencana Tindakan untuk Guru BK */}
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 p-4 rounded-lg">
                <h5 className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  Rencana Tindakan Guru BK
                </h5>
                <p className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
                  {selectedKnnDetail.classification.recommendation}
                </p>
              </div>

              {/* Tombol Hubungi Ortu Jika Ada Nomor */}
              {selectedKnnDetail.student.parrent_phone && (
                <div className="flex items-center justify-between p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl">
                  <div className="text-xs text-emerald-900 dark:text-emerald-200">
                    <span className="font-bold block">Nomor HP Orang Tua:</span>
                    <span>{selectedKnnDetail.student.parrent_phone}</span>
                  </div>
                  <a
                    href={`https://wa.me/${selectedKnnDetail.student.parrent_phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Kirim Pesan WhatsApp
                  </a>
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Sistem Bimbingan Konseling SMKN Pringsurat
              </span>
              <button
                type="button"
                onClick={() => setIsKnnModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, highlight }) {
  const valueColor =
    highlight === 'danger'
      ? 'text-red-600 dark:text-red-400'
      : 'text-slate-800 dark:text-slate-100';

  return (
    <div className="bg-white dark:bg-slate-800 p-4 rounded-sm border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between transition-colors">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <h4 className={`text-2xl font-bold mt-1 ${valueColor}`}>{value}</h4>
      </div>
      <Icon className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
    </div>
  );
}

function WaliKelasDashboard({ role }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [students, setStudents] = useState([]);
  const [violations, setViolations] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [schedules, setSchedules] = useState([]);

  useEffect(() => {
    const fetchWkData = async () => {
        try {
            const [stuRes, vioRes, attRes, schRes] = await Promise.all([
                api.get('/students'),
                api.get('/violations'),
                api.get('/attendances'),
                api.get('/schedules')
            ]);
            setStudents(stuRes.data || []);
            setViolations(vioRes.data || []);
            setAttendances(attRes.data || []);
            setSchedules(schRes.data || []);
        } catch(e) { console.error('Gagal memuat data wali kelas', e) }
    }
    fetchWkData();
  }, []);

  // Kalkulasi
  const totalSiswa = students.length;
  const now = new Date();
  const currentMonthViolations = violations.filter(v => new Date(v.date).getMonth() === now.getMonth() && new Date(v.date).getFullYear() === now.getFullYear());
  
  const poinBulanIni = currentMonthViolations.reduce((acc, v) => acc + (v.rule_id?.points || 0), 0);
  const kasusBerat = currentMonthViolations.filter(v => v.rule_id?.category === 'Berat').length;
  const siswaPantauan = students.filter(s => s.total_points >= 20).length;

  const attCount = { Hadir: 0, Sakit: 0, Izin: 0, Alpa: 0 };

  // Kalkulasi data kehadiran per hari untuk satu pekan
  const startOfWeek = getStartOfWeek(selectedDate);
  const weekDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const attendanceDataByWeek = weekDays.map((dayName, index) => {
    const currentDay = new Date(startOfWeek);
    currentDay.setDate(startOfWeek.getDate() + index);

    if (currentDay > today) {
      return { name: dayName.substring(0, 3), Kehadiran: 0 };
    }

    const dayAttendances = attendances.filter(a => {
      const attDate = new Date(a.date);
      attDate.setHours(0, 0, 0, 0);
      return attDate.getTime() === currentDay.getTime();
    });

    dayAttendances.forEach(a => {
      if (attCount[a.status] !== undefined) attCount[a.status]++;
    });

    const hadirCount = dayAttendances.filter(a => a.status === 'Hadir').length;
    const totalRecords = dayAttendances.length;
    const percentage = totalRecords > 0 ? Math.round((hadirCount / totalRecords) * 100) : 0;
    return { name: dayName.substring(0, 3), Kehadiran: percentage };
  });

  const attendancePieData = [
      { name: 'Hadir', value: attCount.Hadir, fill: '#10b981' },
      { name: 'Sakit', value: attCount.Sakit, fill: '#f59e0b' },
      { name: 'Izin', value: attCount.Izin, fill: '#3b82f6' },
      { name: 'Alpa', value: attCount.Alpa, fill: '#ef4444' },
  ];
  
  const filteredAttendancePieData = attendancePieData.filter(item => item.value > 0);

  const wkViolations = [...violations].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  let classNameInfo = 'Kelas Anda';
  if (students.length > 0) {
    const student = students[0];
    const cls = student.class_id || student.class;
    if (cls) {
      classNameInfo = typeof cls === 'string' ? cls : (cls.class_name || cls.className || cls.name || classNameInfo);
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm transition-colors">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Dashboard {role === 'wali_kelas' ? 'Wali Kelas' : 'Sekretaris'}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Pantau statistik dan kehadiran siswa di kelas Anda.</p>
        </div>
        <Link href="/dashboard/classes" className="inline-flex items-center justify-center px-4 py-2 bg-[#0f5c4d] hover:bg-[#0b473b] text-white text-sm font-medium rounded-md transition-colors w-full sm:w-auto">
          <BookOpen className="w-4 h-4 mr-2" />
          Lihat Jadwal Kelas
        </Link>
      </div>

      {/* Row 1: Grid Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Siswa Kelas" value={totalSiswa} icon={Users} />
        <StatCard title="Poin Bulan Ini" value={poinBulanIni} icon={BarChart3} />
        <StatCard title="Kasus Berat" value={kasusBerat} icon={ShieldAlert} highlight="danger" />
        <StatCard title="Siswa dlm Pantauan" value={siswaPantauan} icon={Eye} />
      </div>

      {/* Row 2: Grafik Berdampingan Modern */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm lg:col-span-2 transition-colors">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Persentase Kehadiran Pekan Ini</h3>
            <input 
              type="date"
              value={formatDateForInput(selectedDate)} 
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
              className="px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-slate-700 dark:text-slate-200"
            />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={attendanceDataByWeek} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#64748b20" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip 
                  cursor={{ fill: '#64748b15' }} 
                  contentStyle={{ 
                    borderRadius: '8px', 
                    border: 'none', 
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc'
                  }} 
                  formatter={(value) => [`${value}%`, 'Kehadiran']} 
                />
                <Bar dataKey="Kehadiran" name="Persentase Hadir" fill="#10b981" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Status Presensi Minggu Ini</h3>
          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <PieChart>
                  <Pie 
                    data={filteredAttendancePieData} 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={60} 
                    outerRadius={80} 
                    paddingAngle={5} 
                    dataKey="value"
                    label={({ percent }) => percent > 0 ? `${(percent * 100).toFixed(1)}%` : ''}
                  >
                  {filteredAttendancePieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '8px', 
                    border: 'none', 
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc'
                  }} 
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36} 
                  iconType="circle" 
                  payload={attendancePieData.map(item => ({
                    id: item.name,
                    type: 'circle',
                    value: item.name,
                    color: item.fill
                  }))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Tabel Pelanggaran Terakhir */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden transition-colors">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
            Pelanggaran Terakhir ({classNameInfo})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-150">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700">
                <th className="px-6 py-4 font-medium w-16">No</th>
                <th className="px-6 py-4 font-medium">Nama Siswa</th>
                <th className="px-6 py-4 font-medium">Judul Pelanggaran</th>
                <th className="px-6 py-4 font-medium text-center">Poin</th>
                <th className="px-6 py-4 font-medium">Tanggal</th>
                <th className="px-6 py-4 font-medium text-center w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700 dark:text-slate-300 divide-y divide-slate-50 dark:divide-slate-700/60">
              {wkViolations.map((item, index) => {
                const studentName = item.student_id?.name || 'Siswa Dihapus';
                const initials = studentName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                let dotColor = 'bg-slate-400';
                if (item.rule_id?.category === 'Sedang' || item.category === 'Sedang') dotColor = 'bg-amber-500';
                if (item.rule_id?.category === 'Berat' || item.category === 'Berat') dotColor = 'bg-red-600';

                return (
                  <tr key={item._id || index} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{index + 1}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <span className="w-8 h-8 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-200 font-bold text-xs mr-3">
                          {initials}
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-100">{item.student_id?.name || 'Siswa Dihapus'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{item.rule_id?.violation_name || '-'}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                        +{item.rule_id?.points || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{formatDate(item.date)}</td>
                    <td className="px-6 py-4 text-center">
                      <button className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
