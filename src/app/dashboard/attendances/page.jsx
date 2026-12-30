'use client';

import { useState, useEffect, useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, CheckCircle, CheckSquare, Info, Loader2, AlertCircle, Coffee } from 'lucide-react';
import api from '../../../lib/axios';

const isBreakSchedule = (schedule) => /istirahat/i.test(schedule?.subject || '');

const STATUS_OPTIONS = [
  { key: 'Hadir', alias: 'H', color: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800', active: 'bg-emerald-500 text-white border-emerald-500' },
  { key: 'Sakit', alias: 'S', color: 'bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800', active: 'bg-amber-500 text-white border-amber-500' },
  { key: 'Izin', alias: 'I', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800', active: 'bg-blue-500 text-white border-blue-500' },
  { key: 'Alpa', alias: 'A', color: 'bg-red-100 text-red-700 hover:bg-red-200 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800', active: 'bg-red-500 text-white border-red-500' },
];

const DAYS_OF_WEEK = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS_HEADER = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function PresensiPage() {
  // State Kalender
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // State Data & Presensi
  const [schedules, setSchedules] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [attendances, setAttendances] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const saveSectionRef = useRef(null);

  // Fetch Data Jadwal dan Siswa saat komponen dimuat
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [schRes, stuRes] = await Promise.all([
          api.get('/schedules'),
          api.get('/students')
        ]);
        const allSchedules = schRes.data || [];
        setSchedules(allSchedules);
        setStudents(stuRes.data);
        
        const currentDayName = DAYS_OF_WEEK[new Date().getDay()];
        const initialFilteredSchedules = allSchedules.filter(s => s.day === currentDayName);
        const firstLessonSchedule = initialFilteredSchedules.find(s => !isBreakSchedule(s)) || null;
        setSelectedSchedule(firstLessonSchedule);
      } catch (error) {
        console.error('Gagal memuat data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Fungsi Navigasi Kalender
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const isToday = (day) => {
    const today = new Date();
    return day === today.getDate() && currentMonth.getMonth() === today.getMonth() && currentMonth.getFullYear() === today.getFullYear();
  };

  const isSelected = (day) => {
    return day === selectedDate.getDate() && currentMonth.getMonth() === selectedDate.getMonth() && currentMonth.getFullYear() === selectedDate.getFullYear();
  };

  const handleDayClick = (day) => {
    const newDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    setSelectedDate(newDate);
    
    const dayName = DAYS_OF_WEEK[newDate.getDay()];
    const availableSchedules = schedules.filter(s => s.day === dayName);
    const firstLessonSchedule = availableSchedules.find(s => !isBreakSchedule(s)) || null;
    setSelectedSchedule(firstLessonSchedule);
  };

  // Filter jadwal berdasarkan hari yang dipilih
  const selectedDayName = DAYS_OF_WEEK[selectedDate.getDay()];
  const filteredSchedules = schedules.filter(schedule => schedule.day === selectedDayName);

  // Filter siswa berdasarkan kelas dari jadwal yang dipilih
  const filteredStudents = selectedSchedule 
    ? students.filter(s => (s.class_id?._id || s.class_id) === (selectedSchedule.class_id?._id || selectedSchedule.class_id))
    : [];

  // Fungsi Presensi
  const handleStatusChange = (studentId, status) => {
    setAttendances(prev => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAllHadir = () => {
    const allHadir = {};
    filteredStudents.forEach(student => {
      allHadir[student._id] = 'Hadir';
    });
    setAttendances(allHadir);
    requestAnimationFrame(() => {
      saveSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  };

  const formatDate = (date) => {
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  };

  // Menyimpan data ke Backend
  const handleSaveAttendance = async () => {
    if (!selectedSchedule || isBreakSchedule(selectedSchedule)) return;
    setIsSubmitting(true);
    
    try {
      const formattedDate = new Date(selectedDate.getTime() - (selectedDate.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
      
      const promises = filteredStudents.map(student => {
        const status = attendances[student._id] || 'Hadir'; // Default Hadir jika tidak dipilih
        return api.post('/attendances', {
          student_id: student._id,
          schedule_id: selectedSchedule._id,
          date: formattedDate,
          status: status
        });
      });

      const results = await Promise.allSettled(promises);
      
      const errors = results.filter(res => res.status === 'rejected');
      if (errors.length > 0) {
        const firstError = errors[0].reason;
        if (firstError.response && firstError.response.data && firstError.response.data.message) {
          alert(`Gagal menyimpan: ${firstError.response.data.message}`);
        } else {
          alert('Gagal menyimpan beberapa data presensi.');
        }
        return; // Hentikan agar tidak memunculkan alert sukses
      }
      
      alert('Presensi berhasil disimpan!');
    } catch (error) {
      console.error('Terjadi kesalahan fatal:', error);
      alert('Terjadi kesalahan sistem, silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Input Presensi Siswa</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Catat kehadiran harian siswa berdasarkan jadwal pelajaran.</p>
      </div>

      {/* Top Section (2 Kolom) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kiri: Widget Kalender */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-100 dark:border-slate-700/60 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center">
              <CalendarIcon className="w-5 h-5 mr-2 text-emerald-500" />
              Kalender
            </h3>
            <div className="flex items-center space-x-2">
              <button onClick={prevMonth} className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 w-24 text-center">
                {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </span>
              <button onClick={nextMonth} className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {DAYS_HEADER.map(day => (
              <div key={day} className="text-xs font-semibold text-slate-400 dark:text-slate-500 py-1">{day}</div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center">
            {blanks.map(blank => (
              <div key={`blank-${blank}`} className="p-2"></div>
            ))}
            {days.map(day => (
              <button
                key={day}
                onClick={() => handleDayClick(day)}
                className={`p-2 w-full aspect-square flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200
                  ${isSelected(day) 
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200 dark:shadow-none' 
                    : isToday(day) 
                      ? 'bg-slate-100 dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 font-bold' 
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }
                `}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        {/* Kanan: Tabel Mata Pelajaran */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/60 shadow-sm lg:col-span-2 flex flex-col overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/50">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Jadwal Mengajar Anda</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Pilih jadwal untuk membuka form presensi.</p>
          </div>
          <div className="flex-1 overflow-auto p-4">
            {isLoading ? (
               <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500 w-8 h-8" /></div>
            ) : filteredSchedules.length === 0 ? (
               <div className="text-center py-10 text-slate-400 dark:text-slate-500">
                 <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-50" />
                 <p className="text-sm">Tidak ada jadwal tersedia pada hari ini.</p>
               </div>
            ) : (
              <div className="space-y-3">
              {filteredSchedules.map((schedule) => {
                const isBreak = isBreakSchedule(schedule);
                const isActive = !isBreak && selectedSchedule?._id === schedule._id;

                if (isBreak) {
                  return (
                    <div
                      key={schedule._id}
                      title="Jam istirahat tidak memerlukan presensi"
                      className="flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40 cursor-not-allowed select-none opacity-80"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                          <Coffee className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                            {schedule.subject}
                          </span>
                          <span className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-0.5">
                            {schedule.start_time} - {schedule.end_time}
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        Tanpa Presensi
                      </span>
                    </div>
                  );
                }

                return (
                  <div 
                    key={schedule._id}
                    onClick={() => setSelectedSchedule(schedule)}
                    className={`flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all border ${
                      isActive 
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-sm' 
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-500 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className={`text-sm font-bold ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {schedule.subject}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                        {schedule.start_time} - {schedule.end_time}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className={`px-3 py-1 text-xs font-semibold rounded-md ${isActive ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        {schedule.class_id?.name || 'Kelas'}
                      </span>
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section (Tabel Presensi Utama) */}
      {selectedSchedule && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/60 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Header Tabel */}
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Data Siswa Kelas {selectedSchedule.class_id?.name} - {selectedSchedule.subject}
              </h3>
              <div className="flex items-center mt-2 space-x-3">
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <CalendarIcon className="w-3 h-3 mr-1.5" />
                  {formatDate(selectedDate)}
                </span>
                <span className="flex items-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Info className="w-3.5 h-3.5 mr-1 text-red-500" />
                  Status &apos;Alpa&apos; akan menambah poin pelanggaran siswa.
                </span>
              </div>
            </div>
            
            <button 
              onClick={handleMarkAllHadir}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors shadow-sm whitespace-nowrap"
            >
              <CheckSquare className="w-4 h-4 mr-2" />
              Pilih Semua Hadir
            </button>
          </div>

          {/* Tabel Content */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700/60">
                  <th className="px-6 py-4 font-semibold w-16">No</th>
                  <th className="px-6 py-4 font-semibold">Nama Siswa</th>
                  <th className="px-6 py-4 font-semibold text-center">Status Kehadiran</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-700 dark:text-slate-300 divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredStudents.map((student, index) => {
                  const initials = student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                  const currentStatus = attendances[student._id] || 'Hadir'; // Default tampilan Hadir

                  return (
                    <tr key={student._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400 font-medium">{index + 1}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold text-xs mr-3 shadow-sm border border-slate-200 dark:border-slate-600">
                            {initials}
                          </span>
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{student.name}</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-0.5">NIS: {student.nis}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center space-x-2">
                          {STATUS_OPTIONS.map((opt) => {
                            const isSelected = currentStatus === opt.key;
                            return (
                              <button
                                key={opt.key}
                                onClick={() => handleStatusChange(student._id, opt.key)}
                                title={opt.key}
                                className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm transition-all duration-200 border shadow-sm
                                  ${isSelected ? opt.active : `bg-white dark:bg-slate-700 ${opt.color} opacity-70 hover:opacity-100`}
                                `}
                              >
                                {opt.alias}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Action */}
          <div ref={saveSectionRef} className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700/60 flex justify-end">
            <button 
              onClick={handleSaveAttendance}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 disabled:opacity-70 disabled:cursor-not-allowed transition-colors shadow-md"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <CheckCircle className="w-5 h-5 mr-2" />}
              {isSubmitting ? 'Menyimpan...' : 'Simpan Presensi'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
