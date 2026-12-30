'use client';

import { useState, useEffect } from 'react';
import { X, FileText, Table, Loader2, AlertCircle, CheckCircle2, Calendar, Filter } from 'lucide-react';
import api from '../lib/axios';
import { exportAttendanceReport, exportViolationReport } from '../lib/reportExport';

export default function ReportExportModal({ isOpen, onClose, mode = 'attendance' }) {
  const [classes, setClasses] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [exportingFormat, setExportingFormat] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let ignore = false;

    api.get('/classes')
      .then((res) => {
        if (!ignore) {
          setClasses(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        if (!ignore) setClasses([]);
      });

    return () => {
      ignore = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isViolation = mode === 'violation';
  const title = isViolation ? 'Export Rekap Pelanggaran' : 'Export Rekap Presensi';
  const subtitle = isViolation
    ? 'Unduh atau cetak rekap pelanggaran siswa beserta ringkasan poin untuk Guru BK.'
    : 'Unduh atau cetak rekap presensi siswa beserta ringkasan kehadiran.';

  const handleClose = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setExportingFormat('');
    onClose();
  };

  const handleExport = async (format) => {
    setErrorMsg('');
    setSuccessMsg('');

    if (startDate && endDate && startDate > endDate) {
      setErrorMsg('Tanggal mulai tidak boleh lebih besar dari tanggal akhir.');
      return;
    }

    const selectedClassObj = classes.find((c) => String(c._id) === String(selectedClassId));
    const className = selectedClassObj ? selectedClassObj.name : 'Semua Kelas';

    setExportingFormat(format);
    try {
      const result = isViolation
        ? await exportViolationReport({
            format,
            startDate,
            endDate,
            classId: selectedClassId,
            className,
            category: selectedCategory
          })
        : await exportAttendanceReport({
            format,
            startDate,
            endDate,
            classId: selectedClassId,
            className
          });

      setSuccessMsg(
        format === 'pdf'
          ? `Laporan PDF siap dicetak/disimpan (${result.count} data, ${result.studentCount} siswa).`
          : `File Excel berhasil diunduh (${result.count} data, ${result.studentCount} siswa).`
      );
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Gagal mengekspor laporan.');
    } finally {
      setExportingFormat('');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-100 flex items-center justify-center px-4">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          </div>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Filter Rentang Tanggal */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Dari Tanggal
                </span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Sampai Tanggal
                </span>
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Filter Kelas */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Filter Kelas (Opsional)
              </span>
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="">Semua Kelas</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Kategori (Khusus Pelanggaran) */}
          {isViolation && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Kategori Pelanggaran (Opsional)
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">Semua Kategori</option>
                <option value="Ringan">Ringan</option>
                <option value="Sedang">Sedang</option>
                <option value="Berat">Berat</option>
              </select>
            </div>
          )}

          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Kosongkan tanggal untuk mengekspor seluruh riwayat yang tersedia.
          </p>

          {/* Pilihan Format Export */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('pdf')}
              className="flex flex-col items-center justify-center p-4 border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors shadow-sm cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'pdf' ? (
                <Loader2 className="w-8 h-8 mb-2 animate-spin" />
              ) : (
                <FileText className="w-8 h-8 mb-2" />
              )}
              <span className="font-bold text-sm">PDF</span>
              <span className="text-[10px] font-medium text-red-500/80 dark:text-red-400/80">
                Cetak / Simpan PDF
              </span>
            </button>
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('excel')}
              className="flex flex-col items-center justify-center p-4 border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-sm cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'excel' ? (
                <Loader2 className="w-8 h-8 mb-2 animate-spin" />
              ) : (
                <Table className="w-8 h-8 mb-2" />
              )}
              <span className="font-bold text-sm">Excel</span>
              <span className="text-[10px] font-medium text-emerald-500/80 dark:text-emerald-400/80">
                Unduh File .xls
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
