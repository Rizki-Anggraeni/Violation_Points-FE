'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Calendar,
  ShieldAlert,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User,
  Loader2
} from 'lucide-react';
import api from '../../../lib/axios';

const formatWhatsAppNumber = (rawPhone) => {
  if (!rawPhone) return '';
  const digits = String(rawPhone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
};

export default function DashboardWaliMurid() {
  const [activeTab, setActiveTab] = useState('pelanggaran');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // State untuk API Data
  const [studentsList, setStudentsList] = useState([]);
  const [activeStudentId, setActiveStudentId] = useState(null);
  const [attendances, setAttendances] = useState([]);
  const [violations, setViolations] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [stuRes, attRes, vioRes, schRes] = await Promise.all([
          api.get('/students').catch(() => ({ data: [] })),
          api.get('/attendances').catch(() => ({ data: [] })),
          api.get('/violations').catch(() => ({ data: [] })),
          api.get('/schedules').catch(() => ({ data: [] }))
        ]);

        let students = [];
        if (stuRes.data && Array.isArray(stuRes.data) && stuRes.data.length > 0) {
          students = stuRes.data;
        } else if (stuRes.data && !Array.isArray(stuRes.data) && stuRes.data._id) {
          students = [stuRes.data];
        }

        setStudentsList(students);
        if (students.length > 0) {
          setActiveStudentId(students[0]._id);
        }

        if (attRes.data && Array.isArray(attRes.data)) {
          setAttendances(attRes.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
        }
        if (vioRes.data && Array.isArray(vioRes.data)) {
          setViolations(vioRes.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
        }
        if (schRes.data && Array.isArray(schRes.data)) {
          setSchedules(schRes.data);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-7 h-7 text-slate-500 animate-spin" />
      </div>
    );
  }

  const studentData = studentsList.find((s) => s._id === activeStudentId) || null;

  if (!studentData) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-center max-w-md w-full">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1.5">Data Siswa Tidak Ditemukan</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Akun Anda belum dihubungkan dengan data siswa yang valid. Silakan hubungi admin sekolah.
          </p>
        </div>
      </div>
    );
  }

  const studentAttendances = attendances.filter((a) => (a.student_id?._id || a.student_id) === activeStudentId);
  const studentViolations = violations.filter((v) => (v.student_id?._id || v.student_id) === activeStudentId);
  const studentSchedules = schedules.filter(
    (s) => (s.class_id?._id || s.class_id) === (studentData.class_id?._id || studentData.class_id)
  );

  const student = {
    name: studentData.name,
    nis: studentData.nis,
    className: studentData.class_id?.name || '-',
    homeroomTeacher: studentData.homeroom_teacher?.name || 'Wali Kelas',
    homeroomPhone: formatWhatsAppNumber(studentData.homeroom_teacher?.phone),
    homeroomPhoneDisplay: studentData.homeroom_teacher?.phone || '',
    violationPoints: studentData.total_points || 0,
    maxPoints: 100
  };

  // Presensi Hari Ini / Tanggal Terpilih
  const todayStr = new Date(selectedDate.getTime() - selectedDate.getTimezoneOffset() * 60000)
    .toISOString()
    .split('T')[0];
  const todayAttendances = studentAttendances.filter(
    (a) => new Date(a.date).toISOString().split('T')[0] === todayStr
  );
  const latestTodayAttendance = todayAttendances.length > 0 ? todayAttendances[0] : null;

  const todayAttendance = latestTodayAttendance
    ? {
        status: latestTodayAttendance.status,
        time:
          new Date(latestTodayAttendance.createdAt || latestTodayAttendance.date).toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
          }) + ' WIB',
        message: `Pelajaran ${latestTodayAttendance.schedule_id?.subject || '-'}`
      }
    : {
        status: 'Belum Ada',
        time: '-',
        message: 'Belum ada catatan presensi'
      };

  const recentViolations = studentViolations.slice(0, 5);

  // Riwayat Kehadiran 5 Hari Terakhir (Unik per Hari)
  const uniqueDates = [];
  const weeklyAttendance = [];
  studentAttendances.forEach((a) => {
    const dateStr = new Date(a.date).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short'
    });
    if (!uniqueDates.includes(dateStr) && weeklyAttendance.length < 5) {
      uniqueDates.push(dateStr);
      weeklyAttendance.push({
        day: new Date(a.date).toLocaleDateString('id-ID', { weekday: 'long' }),
        date: new Date(a.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        status: a.status
      });
    }
  });

  // Kalkulasi poin & status
  const remainingPoints = Math.max(0, student.maxPoints - student.violationPoints);

  const getStatusInfo = (points) => {
    if (points >= 80) return { text: 'Sangat Baik', dot: 'bg-emerald-600', bar: 'bg-[#0f5c4d]', isDanger: false };
    if (points >= 50) return { text: 'Perlu Perhatian', dot: 'bg-amber-500', bar: 'bg-amber-500', isDanger: false };
    return { text: 'Panggilan Orang Tua', dot: 'bg-red-600', bar: 'bg-red-600', isDanger: true };
  };

  const statusInfo = getStatusInfo(remainingPoints);

  const getAttendanceDot = (status) => {
    if (status === 'Hadir') return 'bg-emerald-600';
    if (status === 'Alpa') return 'bg-red-600';
    if (status === 'Sakit') return 'bg-amber-500';
    if (status === 'Izin') return 'bg-blue-600';
    return 'bg-slate-400';
  };

  const handleWhatsAppContact = () => {
    if (!student.homeroomPhone) {
      alert('Nomor WhatsApp Wali Kelas belum diatur oleh Superadmin. Silakan hubungi admin sekolah.');
      return;
    }
    const message = encodeURIComponent(
      `Halo Pak/Bu ${student.homeroomTeacher}, saya orang tua dari ${student.name} (${student.className}) ingin berdiskusi mengenai perkembangan anak saya di sekolah...`
    );
    window.open(`https://wa.me/${student.homeroomPhone}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  // --- LOGIKA KALENDER & JADWAL ---
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const MONTHS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const DAYS_HEADER = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (day) => {
    return (
      day === selectedDate.getDate() &&
      currentMonth.getMonth() === selectedDate.getMonth() &&
      currentMonth.getFullYear() === selectedDate.getFullYear()
    );
  };

  const handleDayClick = (day) => {
    setSelectedDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
  };

  const getScheduleStatus = (schedule) => {
    if (/istirahat/i.test(schedule.subject || '')) {
      return 'Istirahat';
    }
    const isTodaySchedule = selectedDate.toDateString() === new Date().toDateString();
    const selectedDateStr = new Date(selectedDate.getTime() - selectedDate.getTimezoneOffset() * 60000)
      .toISOString()
      .split('T')[0];

    const att = studentAttendances.find(
      (a) =>
        (a.schedule_id?._id || a.schedule_id) === schedule._id &&
        new Date(a.date).toISOString().split('T')[0] === selectedDateStr
    );

    if (att) return att.status;

    if (isTodaySchedule) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const [startH, startM] = (schedule.start_time || '00:00').split(':').map(Number);
      if (currentMinutes < startH * 60 + startM) {
        return 'Belum Mulai';
      }
    }
    return 'Belum Ada Info';
  };

  const getSchedule = (date) => {
    const daysList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const dayName = daysList[date.getDay()];

    return studentSchedules
      .filter((s) => s.day === dayName)
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''))
      .map((sch, idx) => ({
        id: sch._id || idx,
        period: idx + 1,
        time: `${sch.start_time} - ${sch.end_time}`,
        subject: sch.subject,
        status: getScheduleStatus(sch)
      }));
  };

  const currentSchedules = getSchedule(selectedDate);

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Bar Identitas Siswa & Kontak Wali Kelas */}
        <section className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-md bg-slate-100 dark:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 flex items-center justify-center text-slate-500 dark:text-slate-300 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              {studentsList.length > 1 ? (
                <div className="relative inline-block text-left">
                  <button
                    onClick={() => setIsStudentDropdownOpen(!isStudentDropdownOpen)}
                    className="inline-flex items-center gap-2 text-lg font-bold text-slate-800 dark:text-slate-100 hover:text-[#0f5c4d] dark:hover:text-teal-400 cursor-pointer"
                  >
                    <span>{student.name}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        isStudentDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isStudentDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setIsStudentDropdownOpen(false)} />
                      <div className="absolute left-0 mt-1.5 w-64 bg-white dark:bg-slate-800 rounded-md shadow-lg border border-[#E2E8F0] dark:border-slate-700 z-20 overflow-hidden py-1">
                        {studentsList.map((s) => (
                          <button
                            key={s._id}
                            onClick={() => {
                              setActiveStudentId(s._id);
                              setIsStudentDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between cursor-pointer ${
                              activeStudentId === s._id
                                ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white font-semibold'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                            }`}
                          >
                            <div>
                              <span className="block">{s.name}</span>
                              <span className="text-xs text-slate-400">NIS: {s.nis}</span>
                            </div>
                            {activeStudentId === s._id && <CheckCircle2 className="w-4 h-4 text-[#0f5c4d] shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{student.name}</h2>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                NIS: <span className="font-medium text-slate-700 dark:text-slate-300">{student.nis}</span> &middot; Kelas{' '}
                <span className="font-medium text-slate-700 dark:text-slate-300">{student.className}</span>
                {student.homeroomTeacher !== 'Wali Kelas' && (
                  <>
                    {' '}
                    &middot; Wali Kelas:{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-300">{student.homeroomTeacher}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={handleWhatsAppContact}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0f5c4d] hover:bg-[#0b473b] text-white text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              Hubungi Wali Kelas{student.homeroomPhoneDisplay ? ` (${student.homeroomPhoneDisplay})` : ''}
            </span>
          </button>
        </section>

        {/* Ringkasan 3 Kartu Bersih */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Sisa Poin */}
          <div className="bg-white dark:bg-slate-800 p-4 rounded-md border border-[#E2E8F0] dark:border-slate-700">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Sisa Poin Kedisiplinan</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
                {statusInfo.text}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span
                className={`text-2xl font-bold ${
                  statusInfo.isDanger ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {remainingPoints}
              </span>
              <span className="text-xs text-slate-400">/ {student.maxPoints}</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-sm overflow-hidden mt-3">
              <div className={`h-full ${statusInfo.bar}`} style={{ width: `${remainingPoints}%` }} />
            </div>
          </div>

          {/* Total Poin Pelanggaran */}
          <div className="bg-white dark:bg-slate-800 p-4 rounded-md border border-[#E2E8F0] dark:border-slate-700 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Poin Pelanggaran</span>
              <ShieldAlert className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            </div>
            <div className="mt-2">
              <span
                className={`text-2xl font-bold ${
                  student.violationPoints > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {student.violationPoints}
              </span>
              <span className="text-xs text-slate-400 ml-1">Poin</span>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
              {studentViolations.length} catatan tersimpan
            </p>
          </div>

          {/* Kehadiran Hari Ini */}
          <div className="bg-white dark:bg-slate-800 p-4 rounded-md border border-[#E2E8F0] dark:border-slate-700 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kehadiran {isToday(selectedDate.getDate()) ? 'Hari Ini' : 'Tanggal Terpilih'}
              </span>
              <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${getAttendanceDot(todayAttendance.status)}`} />
              <span className="text-lg font-bold text-slate-800 dark:text-slate-100">{todayAttendance.status}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">
              {todayAttendance.message} ({todayAttendance.time})
            </p>
          </div>
        </section>

        {/* Kalender & Jadwal Pelajaran */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Kolom Kiri: Kalender */}
          <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                Pilih Tanggal Presensi
              </h3>
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={prevMonth}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 w-24 text-center">
                  {MONTHS[currentMonth.getMonth()].substring(0, 3)} {currentMonth.getFullYear()}
                </span>
                <button
                  onClick={nextMonth}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {DAYS_HEADER.map((day) => (
                <div key={day} className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 py-1">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {blanks.map((blank) => (
                <div key={`blank-${blank}`} className="p-1" />
              ))}
              {calendarDays.map((day) => (
                <button
                  key={day}
                  onClick={() => handleDayClick(day)}
                  className={`h-9 w-full flex items-center justify-center rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected(day)
                      ? 'bg-[#0f5c4d] text-white'
                      : isToday(day)
                      ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-500'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          {/* Kolom Kanan: List Jadwal Pelajaran */}
          <div className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Jadwal &amp; Status Presensi</h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}
              </span>
            </div>
            <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-700/60 overflow-y-auto max-h-72 custom-scrollbar">
              {currentSchedules.length > 0 ? (
                currentSchedules.map((sch) => (
                  <div
                    key={sch.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-md bg-slate-100 dark:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 flex flex-col items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                        <span className="text-[9px] uppercase font-medium">Jam</span>
                        <span className="text-xs font-bold leading-none">{sch.period}</span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
                          {sch.subject}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{sch.time}</p>
                      </div>
                    </div>
                    <div className="shrink-0">
                      {sch.status === 'Hadir' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                          <span className="w-2 h-2 rounded-full bg-emerald-600" /> Hadir
                        </span>
                      )}
                      {sch.status === 'Alpa' && (
                        <span
                          title="Berpotensi menambah poin pelanggaran"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-help"
                        >
                          <span className="w-2 h-2 rounded-full bg-red-600" /> Alpa
                        </span>
                      )}
                      {sch.status === 'Sakit' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                          <span className="w-2 h-2 rounded-full bg-amber-500" /> Sakit
                        </span>
                      )}
                      {sch.status === 'Izin' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                          <span className="w-2 h-2 rounded-full bg-blue-600" /> Izin
                        </span>
                      )}
                      {sch.status === 'Istirahat' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <span className="w-2 h-2 rounded-full bg-slate-400" /> Istirahat
                        </span>
                      )}
                      {sch.status === 'Belum Mulai' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" /> Belum Mulai
                        </span>
                      )}
                      {sch.status === 'Belum Ada Info' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" /> Belum Ada Info
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-10 text-center">
                  <Calendar className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Tidak Ada Jadwal</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    Hari libur atau jadwal belum diatur.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Riwayat Aktivitas */}
        <section className="bg-white dark:bg-slate-800 rounded-md border border-[#E2E8F0] dark:border-slate-700 overflow-hidden">
          <div className="flex border-b border-[#E2E8F0] dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
            <button
              onClick={() => setActiveTab('pelanggaran')}
              className={`px-5 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer border-b-2 ${
                activeTab === 'pelanggaran'
                  ? 'text-[#0f5c4d] dark:text-teal-400 border-[#0f5c4d] dark:border-teal-400 bg-white dark:bg-slate-800'
                  : 'text-slate-500 border-transparent hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              Riwayat Pelanggaran &amp; Prestasi
            </button>
            <button
              onClick={() => setActiveTab('kehadiran')}
              className={`px-5 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer border-b-2 ${
                activeTab === 'kehadiran'
                  ? 'text-[#0f5c4d] dark:text-teal-400 border-[#0f5c4d] dark:border-teal-400 bg-white dark:bg-slate-800'
                  : 'text-slate-500 border-transparent hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Kehadiran 5 Hari Terakhir
            </button>
          </div>

          <div>
            {activeTab === 'pelanggaran' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {recentViolations.length > 0 ? (
                  recentViolations.map((v, idx) => {
                    const pts = v.rule_id?.points || 0;
                    const isAchievement = pts < 0;
                    return (
                      <div
                        key={v._id || idx}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                      >
                        <div className="min-w-0">
                          <h4 className="font-medium text-slate-800 dark:text-slate-100 text-sm">
                            {v.rule_id?.violation_name || 'Catatan Poin'}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {new Date(v.date).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric'
                            })}
                            {v.description ? ` — ${v.description}` : ''}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold shrink-0 ${
                            isAchievement
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {pts > 0 ? `+${pts}` : pts} Poin
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                    <CheckCircle2 className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-sm font-medium">Tidak ada catatan pelanggaran.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'kehadiran' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {weeklyAttendance.length > 0 ? (
                  weeklyAttendance.map((record, index) => (
                    <div
                      key={index}
                      className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-100 text-sm">{record.day}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{record.date}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                        <span className={`w-2 h-2 rounded-full ${getAttendanceDot(record.status)}`} />
                        {record.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                    Belum ada data kehadiran.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
    </div>
  );
}
