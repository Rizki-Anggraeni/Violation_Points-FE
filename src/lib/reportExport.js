import api from './axios';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatDateId = (dateInput) => {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const toDateOnlyString = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isWithinDateRange = (dateInput, startDate, endDate) => {
  if (!startDate && !endDate) return true;
  const dateKey = toDateOnlyString(dateInput);
  if (!dateKey) return false;
  if (startDate && dateKey < startDate) return false;
  if (endDate && dateKey > endDate) return false;
  return true;
};

const formatPeriodLabel = (startDate, endDate) => {
  if (startDate && endDate) {
    return `${formatDateId(startDate)} s.d. ${formatDateId(endDate)}`;
  }
  if (startDate) return `Mulai ${formatDateId(startDate)}`;
  if (endDate) return `Sampai ${formatDateId(endDate)}`;
  return 'Seluruh Periode';
};

const triggerExcelDownload = (htmlContent, filename) => {
  const excelDoc = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="UTF-8" />
        <style>
          body { font-family: Arial, sans-serif; font-size: 11pt; }
          h2, h3 { margin: 8px 0 4px; }
          p { margin: 2px 0; }
          table { border-collapse: collapse; width: 100%; margin-top: 8px; margin-bottom: 18px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
          th { background-color: #1e293b; color: #ffffff; font-weight: bold; }
          .num { text-align: center; }
        </style>
      </head>
      <body>${htmlContent}</body>
    </html>
  `;

  const blob = new Blob(['\ufeff', excelDoc], {
    type: 'application/vnd.ms-excel;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const openPrintPdfWindow = (title, bodyHtml) => {
  const printWindow = window.open('', '_blank', 'width=1024,height=768');
  if (!printWindow) {
    throw new Error('Popup diblokir browser. Izinkan popup untuk mencetak/menyimpan PDF.');
  }

  const printedAt = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          * { box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            color: #0f172a;
            font-size: 11px;
            line-height: 1.45;
            margin: 0;
            padding: 16px;
          }
          .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
            margin-bottom: 14px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 16px;
            letter-spacing: 0.4px;
            text-transform: uppercase;
          }
          .header .sub {
            margin: 3px 0 0;
            font-size: 12px;
            font-weight: 600;
            color: #334155;
          }
          .meta {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 8px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 8px 12px;
            margin-bottom: 14px;
            font-size: 11px;
          }
          .stats {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 16px;
          }
          .stat-box {
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px 10px;
            text-align: center;
            background: #ffffff;
          }
          .stat-box .label {
            font-size: 10px;
            color: #64748b;
            text-transform: uppercase;
            font-weight: 600;
          }
          .stat-box .value {
            font-size: 16px;
            font-weight: 700;
            margin-top: 2px;
          }
          h2 {
            font-size: 13px;
            margin: 14px 0 6px;
            color: #0f172a;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
            font-size: 10.5px;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 5px 7px;
            text-align: left;
            vertical-align: top;
          }
          th {
            background: #1e293b;
            color: #ffffff;
            font-weight: 600;
          }
          tr:nth-child(even) td {
            background: #f8fafc;
          }
          .num { text-align: center; }
          .badge {
            display: inline-block;
            padding: 1px 6px;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 600;
          }
          .badge-green { background: #dcfce7; color: #166534; }
          .badge-amber { background: #fef3c7; color: #92400e; }
          .badge-blue { background: #dbeafe; color: #1e40af; }
          .badge-red { background: #fee2e2; color: #991b1b; }
          .footer-sign {
            margin-top: 26px;
            display: flex;
            justify-content: flex-end;
            page-break-inside: avoid;
          }
          .sign-box {
            text-align: center;
            width: 220px;
          }
          .sign-space { height: 56px; }
          .print-bar {
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-bottom: 12px;
          }
          .print-btn {
            background: #2563eb;
            color: #ffffff;
            border: none;
            padding: 7px 14px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
          }
          @media print {
            body { padding: 0; }
            .print-bar { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="print-bar">
          <button class="print-btn" onclick="window.print()">Cetak / Simpan PDF</button>
        </div>
        ${bodyHtml}
        <div class="footer-sign">
          <div class="sign-box">
            <div>Pringsurat, ${escapeHtml(printedAt.split(',')[0] || printedAt)}</div>
            <div>Guru BK / Penanggung Jawab</div>
            <div class="sign-space"></div>
            <div><strong>( _______________________ )</strong></div>
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
};

const buildStudentLookup = (students) => {
  const map = new Map();
  for (const s of students) {
    map.set(String(s._id), {
      nis: s.nis || '-',
      name: s.name || '-',
      classId: s.class_id?._id ? String(s.class_id._id) : (s.class_id ? String(s.class_id) : ''),
      className: s.class_id?.name || 'Belum Ada Kelas',
      totalPoints: s.total_points || 0
    });
  }
  return map;
};

/**
 * Export Laporan Rekap Presensi (PDF / Excel)
 */
export async function exportAttendanceReport({
  format = 'excel',
  startDate = '',
  endDate = '',
  classId = '',
  className = 'Semua Kelas'
}) {
  const [attRes, stuRes] = await Promise.all([
    api.get('/attendances'),
    api.get('/students')
  ]);

  const rawAttendances = Array.isArray(attRes.data) ? attRes.data : [];
  const students = Array.isArray(stuRes.data) ? stuRes.data : [];
  const studentMap = buildStudentLookup(students);

  const filtered = rawAttendances
    .filter((att) => {
      if (/istirahat/i.test(att.schedule_id?.subject || '')) return false;
      if (!isWithinDateRange(att.date, startDate, endDate)) return false;
      const sid = att.student_id?._id ? String(att.student_id._id) : String(att.student_id || '');
      const stu = studentMap.get(sid);
      if (classId && (!stu || stu.classId !== String(classId))) return false;
      return true;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filtered.length === 0) {
    throw new Error('Tidak ada data presensi yang sesuai dengan filter yang dipilih.');
  }

  // Hitung ringkasan global & per siswa
  const totals = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
  const perStudent = new Map();

  for (const att of filtered) {
    const sid = att.student_id?._id ? String(att.student_id._id) : String(att.student_id || '');
    const stu = studentMap.get(sid);
    const name = att.student_id?.name || stu?.name || '-';
    const nis = att.student_id?.nis || stu?.nis || '-';
    const cls = stu?.className || '-';
    const status = String(att.status || '').toLowerCase();

    if (!perStudent.has(sid)) {
      perStudent.set(sid, {
        nis,
        name,
        className: cls,
        hadir: 0,
        sakit: 0,
        izin: 0,
        alpa: 0,
        total: 0
      });
    }
    const row = perStudent.get(sid);
    row.total += 1;

    if (status === 'hadir') {
      totals.hadir += 1;
      row.hadir += 1;
    } else if (status === 'sakit') {
      totals.sakit += 1;
      row.sakit += 1;
    } else if (status === 'izin') {
      totals.izin += 1;
      row.izin += 1;
    } else {
      totals.alpa += 1;
      row.alpa += 1;
    }
  }

  const summaryRows = Array.from(perStudent.values()).sort((a, b) =>
    a.className.localeCompare(b.className) || a.name.localeCompare(b.name)
  );

  const periodLabel = formatPeriodLabel(startDate, endDate);
  const dateStamp = toDateOnlyString(new Date());

  const summaryTableRows = summaryRows
    .map((r, idx) => {
      const pct = r.total > 0 ? ((r.hadir / r.total) * 100).toFixed(1) : '0.0';
      return `
        <tr>
          <td class="num">${idx + 1}</td>
          <td>${escapeHtml(r.nis)}</td>
          <td>${escapeHtml(r.name)}</td>
          <td>${escapeHtml(r.className)}</td>
          <td class="num">${r.hadir}</td>
          <td class="num">${r.sakit}</td>
          <td class="num">${r.izin}</td>
          <td class="num">${r.alpa}</td>
          <td class="num">${r.total}</td>
          <td class="num">${pct}%</td>
        </tr>
      `;
    })
    .join('');

  const detailTableRows = filtered
    .map((att, idx) => {
      const sid = att.student_id?._id ? String(att.student_id._id) : String(att.student_id || '');
      const stu = studentMap.get(sid);
      const status = att.status || '-';
      const statusLower = status.toLowerCase();
      const badgeClass =
        statusLower === 'hadir'
          ? 'badge-green'
          : statusLower === 'sakit'
            ? 'badge-amber'
            : statusLower === 'izin'
              ? 'badge-blue'
              : 'badge-red';

      return `
        <tr>
          <td class="num">${idx + 1}</td>
          <td>${escapeHtml(formatDateId(att.date))}</td>
          <td>${escapeHtml(att.student_id?.nis || stu?.nis || '-')}</td>
          <td>${escapeHtml(att.student_id?.name || stu?.name || '-')}</td>
          <td>${escapeHtml(stu?.className || '-')}</td>
          <td>${escapeHtml(att.schedule_id?.subject || '-')}</td>
          <td class="num"><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td>
          <td>${escapeHtml(att.submitted_by?.username || '-')}</td>
        </tr>
      `;
    })
    .join('');

  const reportBody = `
    <div class="header">
      <h1>SMK Negeri Pringsurat</h1>
      <div class="sub">Laporan Rekap Presensi Siswa</div>
    </div>
    <div class="meta">
      <div><strong>Periode:</strong> ${escapeHtml(periodLabel)}</div>
      <div><strong>Kelas:</strong> ${escapeHtml(className)}</div>
      <div><strong>Total Catatan:</strong> ${filtered.length} presensi (${summaryRows.length} siswa)</div>
    </div>
    <div class="stats">
      <div class="stat-box"><div class="label">Hadir</div><div class="value" style="color:#16a34a">${totals.hadir}</div></div>
      <div class="stat-box"><div class="label">Sakit</div><div class="value" style="color:#d97706">${totals.sakit}</div></div>
      <div class="stat-box"><div class="label">Izin</div><div class="value" style="color:#2563eb">${totals.izin}</div></div>
      <div class="stat-box"><div class="label">Alpa</div><div class="value" style="color:#dc2626">${totals.alpa}</div></div>
    </div>
    <h2>1. Ringkasan Presensi Per Siswa</h2>
    <table>
      <thead>
        <tr>
          <th class="num">No</th>
          <th>NIS</th>
          <th>Nama Siswa</th>
          <th>Kelas</th>
          <th class="num">Hadir</th>
          <th class="num">Sakit</th>
          <th class="num">Izin</th>
          <th class="num">Alpa</th>
          <th class="num">Total</th>
          <th class="num">Kehadiran</th>
        </tr>
      </thead>
      <tbody>${summaryTableRows}</tbody>
    </table>
    <h2>2. Detail Log Presensi</h2>
    <table>
      <thead>
        <tr>
          <th class="num">No</th>
          <th>Tanggal</th>
          <th>NIS</th>
          <th>Nama Siswa</th>
          <th>Kelas</th>
          <th>Mata Pelajaran</th>
          <th class="num">Status</th>
          <th>Dicatat Oleh</th>
        </tr>
      </thead>
      <tbody>${detailTableRows}</tbody>
    </table>
  `;

  if (format === 'pdf') {
    openPrintPdfWindow(`Rekap Presensi SMKN Pringsurat - ${dateStamp}`, reportBody);
  } else {
    triggerExcelDownload(reportBody, `Rekap_Presensi_SMKN_Pringsurat_${dateStamp}.xls`);
  }

  return { count: filtered.length, studentCount: summaryRows.length };
}

/**
 * Export Laporan Rekap Pelanggaran (Khusus Guru BK & Admin - PDF / Excel)
 */
export async function exportViolationReport({
  format = 'excel',
  startDate = '',
  endDate = '',
  classId = '',
  className = 'Semua Kelas',
  category = ''
}) {
  const [vioRes, stuRes] = await Promise.all([
    api.get('/violations'),
    api.get('/students')
  ]);

  const rawViolations = Array.isArray(vioRes.data) ? vioRes.data : [];
  const students = Array.isArray(stuRes.data) ? stuRes.data : [];
  const studentMap = buildStudentLookup(students);

  const filtered = rawViolations
    .filter((v) => {
      if (!isWithinDateRange(v.date || v.createdAt, startDate, endDate)) return false;
      const sid = v.student_id?._id ? String(v.student_id._id) : String(v.student_id || '');
      const stu = studentMap.get(sid);
      if (classId && (!stu || stu.classId !== String(classId))) return false;
      if (category) {
        const vCat = String(v.rule_id?.category || '').toLowerCase();
        if (vCat !== category.toLowerCase()) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

  if (filtered.length === 0) {
    throw new Error('Tidak ada data pelanggaran yang sesuai dengan filter yang dipilih.');
  }

  let totalPointsAll = 0;
  const categoryTotals = { ringan: 0, sedang: 0, berat: 0 };
  const perStudent = new Map();

  for (const v of filtered) {
    const sid = v.student_id?._id ? String(v.student_id._id) : String(v.student_id || '');
    const stu = studentMap.get(sid);
    const name = v.student_id?.name || stu?.name || '-';
    const nis = v.student_id?.nis || stu?.nis || '-';
    const cls = stu?.className || '-';
    const pts = Number(v.rule_id?.points) || 0;
    const cat = String(v.rule_id?.category || '').toLowerCase();

    totalPointsAll += pts;
    if (cat === 'ringan') categoryTotals.ringan += 1;
    else if (cat === 'sedang') categoryTotals.sedang += 1;
    else if (cat === 'berat') categoryTotals.berat += 1;

    if (!perStudent.has(sid)) {
      perStudent.set(sid, {
        nis,
        name,
        className: cls,
        violationCount: 0,
        periodPoints: 0,
        accumulatedPoints: stu?.totalPoints ?? 0
      });
    }
    const row = perStudent.get(sid);
    row.violationCount += 1;
    row.periodPoints += pts;
  }

  const summaryRows = Array.from(perStudent.values()).sort(
    (a, b) => b.periodPoints - a.periodPoints || b.violationCount - a.violationCount
  );

  const periodLabel = formatPeriodLabel(startDate, endDate);
  const categoryLabel = category ? category : 'Semua Kategori';
  const dateStamp = toDateOnlyString(new Date());

  const summaryTableRows = summaryRows
    .map((r, idx) => {
      const statusLabel =
        r.accumulatedPoints >= 50
          ? 'Perlu Pembinaan'
          : r.accumulatedPoints >= 25
            ? 'Waspada'
            : 'Pantauan Ringan';
      const badgeClass =
        r.accumulatedPoints >= 50
          ? 'badge-red'
          : r.accumulatedPoints >= 25
            ? 'badge-amber'
            : 'badge-blue';

      return `
        <tr>
          <td class="num">${idx + 1}</td>
          <td>${escapeHtml(r.nis)}</td>
          <td>${escapeHtml(r.name)}</td>
          <td>${escapeHtml(r.className)}</td>
          <td class="num">${r.violationCount}</td>
          <td class="num"><strong>+${r.periodPoints}</strong></td>
          <td class="num">${r.accumulatedPoints}</td>
          <td class="num"><span class="badge ${badgeClass}">${escapeHtml(statusLabel)}</span></td>
        </tr>
      `;
    })
    .join('');

  const detailTableRows = filtered
    .map((v, idx) => {
      const sid = v.student_id?._id ? String(v.student_id._id) : String(v.student_id || '');
      const stu = studentMap.get(sid);
      const cat = v.rule_id?.category || 'Umum';
      const catLower = cat.toLowerCase();
      const badgeClass =
        catLower === 'berat'
          ? 'badge-red'
          : catLower === 'sedang'
            ? 'badge-amber'
            : 'badge-blue';

      return `
        <tr>
          <td class="num">${idx + 1}</td>
          <td>${escapeHtml(formatDateId(v.date || v.createdAt))}</td>
          <td>${escapeHtml(v.student_id?.nis || stu?.nis || '-')}</td>
          <td>${escapeHtml(v.student_id?.name || stu?.name || '-')}</td>
          <td>${escapeHtml(stu?.className || '-')}</td>
          <td>${escapeHtml(v.rule_id?.violation_name || '-')}</td>
          <td class="num"><span class="badge ${badgeClass}">${escapeHtml(cat)}</span></td>
          <td class="num"><strong>+${Number(v.rule_id?.points) || 0}</strong></td>
          <td>${escapeHtml(v.description || '-')}</td>
          <td>${escapeHtml(v.reported_by?.username || '-')}</td>
        </tr>
      `;
    })
    .join('');

  const reportBody = `
    <div class="header">
      <h1>SMK Negeri Pringsurat</h1>
      <div class="sub">Laporan Rekap Pelanggaran Kedisiplinan Siswa (Bimbingan Konseling)</div>
    </div>
    <div class="meta">
      <div><strong>Periode:</strong> ${escapeHtml(periodLabel)}</div>
      <div><strong>Kelas:</strong> ${escapeHtml(className)}</div>
      <div><strong>Kategori:</strong> ${escapeHtml(categoryLabel)}</div>
    </div>
    <div class="stats">
      <div class="stat-box"><div class="label">Total Kasus</div><div class="value" style="color:#dc2626">${filtered.length}</div></div>
      <div class="stat-box"><div class="label">Total Poin</div><div class="value" style="color:#b91c1c">+${totalPointsAll}</div></div>
      <div class="stat-box"><div class="label">Siswa Terlibat</div><div class="value" style="color:#1d4ed8">${summaryRows.length}</div></div>
      <div class="stat-box"><div class="label">Ringan / Sedang / Berat</div><div class="value" style="font-size:13px">${categoryTotals.ringan} / ${categoryTotals.sedang} / ${categoryTotals.berat}</div></div>
    </div>
    <h2>1. Ringkasan Pelanggaran Per Siswa</h2>
    <table>
      <thead>
        <tr>
          <th class="num">No</th>
          <th>NIS</th>
          <th>Nama Siswa</th>
          <th>Kelas</th>
          <th class="num">Jumlah Kasus</th>
          <th class="num">Poin Periode</th>
          <th class="num">Total Akumulasi</th>
          <th class="num">Status BK</th>
        </tr>
      </thead>
      <tbody>${summaryTableRows}</tbody>
    </table>
    <h2>2. Detail Log Pelanggaran</h2>
    <table>
      <thead>
        <tr>
          <th class="num">No</th>
          <th>Tanggal</th>
          <th>NIS</th>
          <th>Nama Siswa</th>
          <th>Kelas</th>
          <th>Jenis Pelanggaran</th>
          <th class="num">Kategori</th>
          <th class="num">Poin</th>
          <th>Keterangan</th>
          <th>Pelapor</th>
        </tr>
      </thead>
      <tbody>${detailTableRows}</tbody>
    </table>
  `;

  if (format === 'pdf') {
    openPrintPdfWindow(`Rekap Pelanggaran BK SMKN Pringsurat - ${dateStamp}`, reportBody);
  } else {
    triggerExcelDownload(reportBody, `Rekap_Pelanggaran_SMKN_Pringsurat_${dateStamp}.xls`);
  }

  return { count: filtered.length, studentCount: summaryRows.length };
}
