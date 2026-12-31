'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Search, 
  Filter, 
  HelpCircle, 
  Phone, 
  Loader2, 
  X, 
  Info, 
  AlertCircle, 
  MessageSquare,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { getStudentRiskData } from '../../../lib/knn';

export default function StudentRiskPage() {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState({
    total_students: 0,
    total_rawan: 0,
    total_waspada: 0,
    total_aman: 0,
    percentage_rawan: 0,
    percentage_waspada: 0,
    percentage_aman: 0,
    k_used: 5
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [classFilter, setClassFilter] = useState('Semua');
  const [classesList, setClassesList] = useState([]);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [kValue, setKValue] = useState(5);
  const [showGuideBanner, setShowGuideBanner] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  useEffect(() => {
    let ignore = false;

    getStudentRiskData(kValue)
      .then((res) => {
        if (!ignore && res) {
          setData(res.data || []);
          setStats(res.stats || {});
          const uniqueClasses = Array.from(
            new Set(
              (res.data || [])
                .map(item => item.student?.class_name)
                .filter(Boolean)
            )
          ).sort();
          setClassesList(uniqueClasses);
        }
      })
      .catch((error) => {
        if (!ignore) {
          console.error('Gagal mengambil data risiko siswa:', error);
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [kValue]);

  // Filter pencarian & status
  const filteredData = data.filter((item) => {
    const sName = item.student?.name?.toLowerCase() || '';
    const sNis = item.student?.nis?.toLowerCase() || '';
    const sClass = item.student?.class_name || '';
    const sLabel = item.classification?.label || '';
    const query = searchQuery.toLowerCase();

    const matchesSearch = sName.includes(query) || sNis.includes(query);
    const matchesStatus = statusFilter === 'Semua' || sLabel === statusFilter;
    const matchesClass = classFilter === 'Semua' || sClass === classFilter;

    return matchesSearch && matchesStatus && matchesClass;
  });

  // Paginasi data hasil filter
  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfFirstItem = (safeCurrentPage - 1) * itemsPerPage;
  const indexOfLastItem = indexOfFirstItem + itemsPerPage;
  const paginatedData = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const openDetailModal = (item) => {
    setSelectedStudentDetail(item);
    setIsDetailModalOpen(true);
  };

  const getStatusBadge = (label) => {
    switch (label) {
      case 'Rawan':
        return {
          title: 'RAWAN',
          sub: 'Tindakan Segera',
          badge: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800',
          dot: 'bg-rose-500',
          barColor: 'bg-rose-500',
          percent: 90,
          desc: 'Berisiko tinggi mengulangi pelanggaran'
        };
      case 'Waspada':
        return {
          title: 'WASPADA',
          sub: 'Perlu Pemantauan',
          badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
          dot: 'bg-amber-500',
          barColor: 'bg-amber-500',
          percent: 55,
          desc: 'Mulai menunjukkan penurunan kedisiplinan'
        };
      case 'Aman':
      default:
        return {
          title: 'AMAN',
          sub: 'Tertib Disiplin',
          badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
          dot: 'bg-emerald-500',
          barColor: 'bg-emerald-500',
          percent: 15,
          desc: 'Kedisiplinan sangat baik'
        };
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Utama */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-5 sm:p-6 transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Pemetaan Kerawanan Siswa (KNN)
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm max-w-2xl">
              Klasifikasi risiko pengulangan pelanggaran berdasarkan data poin pelanggaran, ketidakhadiran tanpa keterangan (alpa), dan keterlambatan siswa.
            </p>
          </div>

          {/* Pengaturan Nilai K */}
          <div className="shrink-0">
            <label className="text-xs text-slate-500 dark:text-slate-400 block font-medium mb-1">
              Jumlah Tetangga Terdekat (K)
            </label>
            <select
              value={kValue}
              onChange={(e) => {
                setIsLoading(true);
                setKValue(Number(e.target.value));
              }}
              className="bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-medium text-xs rounded-lg px-3 py-2 border border-slate-300 dark:border-slate-600 outline-none cursor-pointer transition-colors"
            >
              <option value={3}>K = 3 (Cepat)</option>
              <option value={5}>K = 5 (Standar)</option>
              <option value={7}>K = 7 (Teliti)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Panduan Singkat */}
      {showGuideBanner && (
        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 rounded-lg flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <span className="font-semibold block text-sm text-slate-800 dark:text-slate-100 mb-0.5">Keterangan Kategori Status:</span>
              <ul className="list-disc list-inside space-y-0.5">
                <li><b className="text-rose-700 dark:text-rose-400">Rawan:</b> Berisiko tinggi mengulangi pelanggaran, perlu konseling BK dan komunikasi dengan orang tua.</li>
                <li><b className="text-amber-700 dark:text-amber-400">Waspada:</b> Mulai menunjukkan peningkatan pelanggaran atau ketidakhadiran, perlu pemantauan wali kelas.</li>
                <li><b className="text-emerald-700 dark:text-emerald-400">Aman:</b> Catatan kedisiplinan dalam batas tertib.</li>
              </ul>
            </div>
          </div>
          <button 
            onClick={() => setShowGuideBanner(false)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
            title="Tutup keterangan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ringkasan Status 3 Kotak */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* RAWAN */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'Rawan' ? 'Semua' : 'Rawan')}
          className={`p-4 rounded-sm border transition-colors cursor-pointer ${
            statusFilter === 'Rawan' 
              ? 'bg-slate-50 dark:bg-slate-800/80 border-slate-400 dark:border-slate-500' 
              : 'bg-white dark:bg-slate-800 border-[#E2E8F0] dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
              <div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">Kategori Rawan</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Perlu Penanganan Cepat</span>
              </div>
            </div>
            <span className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.total_rawan || 0}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-slate-700">
            {stats.percentage_rawan || 0}% siswa memerlukan tindak lanjut Guru BK.
          </p>
        </div>

        {/* WASPADA */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'Waspada' ? 'Semua' : 'Waspada')}
          className={`p-4 rounded-sm border transition-colors cursor-pointer ${
            statusFilter === 'Waspada' 
              ? 'bg-slate-50 dark:bg-slate-800/80 border-slate-400 dark:border-slate-500' 
              : 'bg-white dark:bg-slate-800 border-[#E2E8F0] dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
              <div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">Kategori Waspada</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Perlu Pemantauan</span>
              </div>
            </div>
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.total_waspada || 0}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-slate-700">
            {stats.percentage_waspada || 0}% siswa mulai menunjukkan tren pelanggaran.
          </p>
        </div>

        {/* AMAN */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'Aman' ? 'Semua' : 'Aman')}
          className={`p-4 rounded-sm border transition-colors cursor-pointer ${
            statusFilter === 'Aman' 
              ? 'bg-slate-50 dark:bg-slate-800/80 border-slate-400 dark:border-slate-500' 
              : 'bg-white dark:bg-slate-800 border-[#E2E8F0] dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
              <div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">Kategori Aman</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Disiplin Terjaga</span>
              </div>
            </div>
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.total_aman || 0}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-slate-700">
            {stats.percentage_aman || 0}% siswa memiliki catatan kedisiplinan baik.
          </p>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 transition-colors">
        {/* Input Cari Nama */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Ketik nama siswa atau nomor NIS..."
            className="w-full pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 bg-slate-50 dark:bg-slate-700/80 border border-[#E2E8F0] dark:border-slate-600 rounded-md focus:bg-white dark:focus:bg-slate-900 focus:border-slate-400 outline-none transition-colors"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-auto px-3 py-2 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 rounded-md focus:bg-white dark:focus:bg-slate-800 focus:border-slate-400 outline-none cursor-pointer"
            >
              <option value="Semua">Semua Kategori</option>
              <option value="Rawan">Hanya Siswa Rawan</option>
              <option value="Waspada">Hanya Siswa Waspada</option>
              <option value="Aman">Hanya Siswa Aman</option>
            </select>
          </div>

          {/* Kelas Filter */}
          <div className="w-full sm:w-auto">
            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-auto px-3 py-2 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 rounded-md focus:bg-white dark:focus:bg-slate-800 focus:border-slate-400 outline-none cursor-pointer"
            >
              <option value="Semua">Semua Kelas</option>
              {classesList.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Data Siswa Ramah Pengguna */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden transition-colors">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">Daftar Siswa & Tingkat Kerawanan</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Siswa dengan tanda <b>Rawan</b> diprioritaskan di baris paling atas untuk memudahkan penanganan Guru BK.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md">
            Menampilkan {filteredData.length} siswa
          </span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-2" />
            <span className="text-sm font-medium">Sedang memproses analisis kerawanan siswa...</span>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
            <HelpCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="font-semibold text-slate-700 dark:text-slate-200">Tidak ada siswa yang sesuai dengan filter</p>
            <p className="text-xs text-slate-400 mt-1">Coba ubah kata kunci pencarian atau setelan filter di atas.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <th className="px-6 py-3.5">Nama & Kelas</th>
                  <th className="px-4 py-3.5 text-center">Poin Pelanggaran</th>
                  <th className="px-4 py-3.5 text-center">Alpa</th>
                  <th className="px-4 py-3.5 text-center">Terlambat</th>
                  <th className="px-6 py-3.5">Tingkat Risiko Pelanggaran</th>
                  <th className="px-6 py-3.5">Tindakan Disarankan</th>
                  <th className="px-6 py-3.5 text-center">Aksi Bantuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
                {paginatedData.map((item, idx) => {
                  const badge = getStatusBadge(item.classification?.label);
                  const isRawan = item.classification?.label === 'Rawan';
                  return (
                    <tr key={item.student._id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                      {/* Nama & Kelas */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{item.student.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Kelas: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.student.class_name}</span> | NIS: {item.student.nis}
                        </div>
                      </td>

                      {/* Poin Pelanggaran */}
                      <td className="px-4 py-4 text-center whitespace-nowrap">
                        <span className={`text-xs font-semibold ${
                          item.metrics.points >= 50 ? 'text-red-600 dark:text-red-400' :
                          'text-slate-700 dark:text-slate-200'
                        }`}>
                          {item.metrics.points} Poin
                        </span>
                      </td>

                      {/* Alpa */}
                      <td className="px-4 py-4 text-center">
                        {item.metrics.alpa > 0 ? (
                          <span className="font-semibold text-red-600 dark:text-red-400 text-xs">
                            {item.metrics.alpa} hari
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">0</span>
                        )}
                      </td>

                      {/* Terlambat */}
                      <td className="px-4 py-4 text-center">
                        {item.metrics.late > 0 ? (
                          <span className="font-medium text-slate-700 dark:text-slate-200 text-xs">
                            {item.metrics.late} kali
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">0</span>
                        )}
                      </td>

                      {/* Tingkat Risiko */}
                      <td className="px-6 py-4">
                        <div className="space-y-1.5 min-w-3.75">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                              <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
                              {badge.title}
                            </span>
                            <span className="text-[11px] font-medium text-slate-400">
                              {item.classification?.confidence} yakin
                            </span>
                          </div>
                          {/* Visual Risk Bar */}
                          <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-sm overflow-hidden">
                            <div 
                              className={`h-full transition-all ${badge.barColor}`} 
                              style={{ width: `${badge.percent}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400 block">
                            {badge.desc}
                          </span>
                        </div>
                      </td>

                      {/* Tindakan Disarankan */}
                      <td className="px-6 py-4 max-w-xs">
                        <p className={`text-xs leading-relaxed ${
                          isRawan ? 'text-rose-900 dark:text-rose-300 font-medium' : 'text-slate-600 dark:text-slate-300'
                        }`}>
                          {item.classification?.recommendation}
                        </p>
                      </td>

                      {/* Tombol Aksi */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openDetailModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors border border-[#E2E8F0] dark:border-slate-600 cursor-pointer"
                            title="Buka penjelasan kasus siswa ini"
                          >
                            <Info className="w-3.5 h-3.5 text-slate-400" />
                            Detail
                          </button>

                          {item.student.parrent_phone ? (
                            <a
                              href={`https://wa.me/${item.student.parrent_phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#0f5c4d] hover:bg-[#0b473b] rounded-md transition-colors"
                              title="Kirim pesan WhatsApp ke Orang Tua"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              WhatsApp Ortu
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-300 dark:text-slate-500 italic">No HP tidak ada</span>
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

        {/* Footer Paginasi */}
        {!isLoading && filteredData.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-3.5 bg-white dark:bg-slate-800 border-t border-[#E2E8F0] dark:border-slate-700">
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Menampilkan <span className="font-semibold text-slate-800 dark:text-slate-200">{indexOfFirstItem + 1}</span>–
                <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(indexOfLastItem, filteredData.length)}</span> dari{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredData.length}</span> siswa
              </span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-600 rounded-md outline-none cursor-pointer"
              >
                <option value={10}>10 / hal</option>
                <option value={15}>15 / hal</option>
                <option value={25}>25 / hal</option>
                <option value={50}>50 / hal</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={safeCurrentPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Sebelumnya
              </button>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 px-2">
                Hal {safeCurrentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={safeCurrentPage === totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Berikutnya
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Penjelasan Kasus */}
      {isDetailModalOpen && selectedStudentDetail && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-800 z-10">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Detail Kerawanan Siswa</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Ringkasan perhitungan metode KNN berdasarkan data poin dan presensi</p>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              {/* Profil Siswa */}
              <div className="bg-slate-50 dark:bg-slate-700/60 p-4 rounded-xl border border-slate-200 dark:border-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">{selectedStudentDetail.student.name}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Kelas: <b>{selectedStudentDetail.student.class_name}</b> | NIS: <b>{selectedStudentDetail.student.nis}</b>
                  </p>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border border-[#E2E8F0] dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                    <span className={`w-2 h-2 rounded-full ${getStatusBadge(selectedStudentDetail.classification.label).dot}`} />
                    Status: {selectedStudentDetail.classification.label}
                  </span>
                </div>
              </div>

              {/* Mengapa Siswa Ini Masuk Kategori Ini? */}
              <div className="bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-4 rounded-xl">
                <h5 className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  Mengapa Siswa Dinilai {selectedStudentDetail.classification.label}?
                </h5>
                <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  {selectedStudentDetail.classification.friendly?.whyReason || 
                   `Siswa memiliki akumulasi ${selectedStudentDetail.metrics.points} poin pelanggaran, serta tercatat ${selectedStudentDetail.metrics.alpa} kali alpa dan ${selectedStudentDetail.metrics.late} kali terlambat.`}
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
                      {selectedStudentDetail.metrics.points}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Batas SP: 100 Poin</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-xl">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Alpa / Bolos</span>
                    <span className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
                      {selectedStudentDetail.metrics.alpa}x
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Tanpa Keterangan</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 rounded-xl">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Keterlambatan</span>
                    <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                      {selectedStudentDetail.metrics.late}x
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
                  {selectedStudentDetail.classification.recommendation}
                </p>
              </div>

              {/* Tombol Hubungi Ortu Jika Ada Nomor */}
              {selectedStudentDetail.student.parrent_phone && (
                <div className="flex items-center justify-between p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl">
                  <div className="text-xs text-emerald-900 dark:text-emerald-200">
                    <span className="font-bold block">Nomor HP Orang Tua Tersedia:</span>
                    <span>{selectedStudentDetail.student.parrent_phone}</span>
                  </div>
                  <a
                    href={`https://wa.me/${selectedStudentDetail.student.parrent_phone.replace(/[^0-9]/g, '')}`}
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

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Sistem Bimbingan Konseling SMKN Pringsurat
              </span>
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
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
