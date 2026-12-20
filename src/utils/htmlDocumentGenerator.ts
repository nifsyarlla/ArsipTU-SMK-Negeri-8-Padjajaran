import { CATEGORY_LABELS, UNIT_ROUTING_GUIDE } from '../constants/archiveData';
import { ArchiveDocument, InstitutionSettings } from '../types/archive';
import { formatDateId } from './formatters';

function escapeHtml(value: string): string {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildOfficialHtmlFilename(docItem: ArchiveDocument): string {
  const safeAgenda = docItem.agendaNumber
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .toLowerCase();
  return `${safeAgenda}-${docItem.category}.html`;
}

export function triggerHtmlDownload(htmlString: string, filename: string): void {
  const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  window.document.body.appendChild(link);
  link.click();
  window.document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
}

function renderDocumentBodyHtml(
  docItem: ArchiveDocument,
  settings: InstitutionSettings,
): {
  titleBanner: string;
  bodyHtml: string;
  signerTitle: string;
  signerName: string;
  signerNip: string;
} {
  if (docItem.id === 'doc-2026-001') {
    return {
      titleBanner: 'SURAT MASUK DINAS PENDIDIKAN & LEMBAR KENDALI TU',
      bodyHtml: `
        <table class="meta-table">
          <tr><td class="lbl">Pengirim / Asal</td><td>: <strong>${escapeHtml(docItem.senderOrRecipient)}</strong></td></tr>
          <tr><td class="lbl">Nomor Surat</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
          <tr><td class="lbl">Lampiran</td><td>: 1 (Satu) Berkas Juknis ANBK &amp; Dapodik</td></tr>
          <tr><td class="lbl">Perihal</td><td>: <strong>${escapeHtml(docItem.subject)}</strong></td></tr>
        </table>
        <p class="salutation">Kepada Yth. Kepala ${escapeHtml(settings.schoolName)}<br/>di Tempat</p>
        <p>Dengan hormat,</p>
        <p>Sehubungan dengan persiapan pelaksanaan Asesmen Nasional Berbasis Komputer (ANBK) serta pemutakhiran data pokok pendidikan Tahun Ajaran ${escapeHtml(docItem.academicYear)}, bersama ini kami sampaikan petunjuk teknis verifikasi peserta didik sebagai berikut:</p>
        <ol>
          <li>Melakukan validasi NISN peserta didik kelas XI pada aplikasi Dapodik paling lambat <strong>16 Desember 2026</strong>.</li>
          <li>Menetapkan Daftar Nominasi Sementara (DNS) peserta ANBK bersama Operator Dapodik sekolah.</li>
          <li>Menyiapkan proktor, teknisi, dan perangkat laboratorium komputer untuk jadwal simulasi pada <strong>20 Desember 2026</strong>.</li>
        </ol>
        <p>Demikian surat edaran ini disampaikan untuk segera ditindaklanjuti.</p>
      `,
      signerTitle: 'Diterima &amp; Diagendakan oleh Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-002') {
    return {
      titleBanner: 'KEPUTUSAN KEPALA SMK NEGERI 8 PADJAJARAN',
      bodyHtml: `
        <div class="sk-center">
          <p class="mono">NOMOR: ${escapeHtml(docItem.letterNumber)}</p>
          <p><strong>TENTANG</strong></p>
          <p><strong>PEMBAGIAN TUGAS MENGAJAR GURU PRODUKTIF &amp; UMUM TAHUN AJARAN ${escapeHtml(docItem.academicYear)}</strong></p>
        </div>
        <table class="meta-table">
          <tr><td class="lbl">Menimbang</td><td>: Bahwa untuk menjamin kelancaran proses pembelajaran dan pemenuhan beban kerja minimal 24 JP bagi guru ASN/PPPK, dipandang perlu menetapkan pembagian tugas mengajar guru.</td></tr>
          <tr><td class="lbl">Mengingat</td><td>: Permendikbudristek tentang Pemenuhan Beban Kerja Guru, Kepala Sekolah, dan Pengawas Sekolah serta Kalender Akademik ${escapeHtml(docItem.academicYear)}.</td></tr>
        </table>
        <p class="sk-decide"><strong>MEMUTUSKAN / MENETAPKAN:</strong></p>
        <table class="meta-table">
          <tr><td class="lbl">KESATU</td><td>: Menetapkan pembagian jam mengajar tatap muka, tugas tambahan wali kelas, kepala bengkel/laboratorium kejuruan, dan koordinator projek P5 bagi <strong>48 Guru ASN dan PPPK</strong> pada ${escapeHtml(settings.schoolName)}.</td></tr>
          <tr><td class="lbl">KEDUA</td><td>: Salinan keputusan ini diserahkan kepada unit <strong>Kepegawaian &amp; GTK</strong> sebagai dasar validasi data InfoGTK dan pengusulan Tunjangan Profesi Guru (TPG).</td></tr>
          <tr><td class="lbl">KETIGA</td><td>: Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.</td></tr>
        </table>
      `,
      signerTitle: `Kepala ${settings.schoolName}`,
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.id === 'doc-2026-003') {
    return {
      titleBanner: 'LAPORAN PERTANGGUNGJAWABAN (SPJ) DANA BOSP TRIWULAN IV TA 2026',
      bodyHtml: `
        <table class="meta-table">
          <tr><td class="lbl">Nomor Berkas</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
          <tr><td class="lbl">Ditujukan Kepada</td><td>: ${escapeHtml(docItem.senderOrRecipient)}</td></tr>
          <tr><td class="lbl">Unit Pengelola</td><td>: <strong>${escapeHtml(docItem.unitPengolah)}</strong></td></tr>
        </table>
        <p>Berikut rekapitulasi realisasi penggunaan Dana BOSP Reguler Triwulan IV Tahun Anggaran 2026 yang dilengkapi kuitansi, faktur pajak, dan Buku Kas Umum (BKU):</p>
        <table class="data-table">
          <thead>
            <tr><th>No</th><th>Komponen Belanja BOSP</th><th>Bukti Fisik (Hard File)</th><th class="num">Realisasi (Rp)</th></tr>
          </thead>
          <tbody>
            <tr><td>1</td><td>Pengembangan Perpustakaan &amp; Bahan Praktik Kejuruan</td><td>Kuitansi, Faktur Toko &amp; BAST</td><td class="num">68.450.000</td></tr>
            <tr><td>2</td><td>Pemeliharaan Sarana Prasarana &amp; Jaringan Lab</td><td>Nota Pemeliharaan &amp; Foto Progres</td><td class="num">42.100.000</td></tr>
            <tr><td>3</td><td>Langganan Daya, Jasa Internet &amp; Administrasi Sekolah</td><td>Struk PLN/Telkom &amp; Bukti Bayar</td><td class="num">24.800.000</td></tr>
            <tr><td>4</td><td>Pelaksanaan Asesmen, Ekstrakurikuler &amp; Penyetoran Pajak</td><td>Daftar Hadir, SSP PPN/PPh</td><td class="num">19.650.000</td></tr>
            <tr class="total-row"><td colspan="3"><strong>Total Realisasi Triwulan IV (Tervalidasi BKU &amp; ARKAS)</strong></td><td class="num"><strong>155.000.000</strong></td></tr>
          </tbody>
        </table>
      `,
      signerTitle: 'Mengetahui, Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-004') {
    return {
      titleBanner: 'SURAT KETERANGAN PINDAH SEKOLAH (SURAT KELUAR)',
      bodyHtml: `
        <table class="meta-table">
          <tr><td class="lbl">Nomor Surat</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
          <tr><td class="lbl">Kepada Yth.</td><td>: <strong>${escapeHtml(docItem.senderOrRecipient)}</strong></td></tr>
        </table>
        <p>Yang bertanda tangan di bawah ini Kepala ${escapeHtml(settings.schoolName)} menerangkan bahwa peserta didik berikut:</p>
        <table class="data-table">
          <tbody>
            <tr><td style="width:35%">Nama Lengkap Siswa</td><td><strong>Muhammad Fajar Pratama</strong></td></tr>
            <tr><td>Kelas / Kompetensi Keahlian</td><td>XI TKJ-2 (Teknik Komputer &amp; Jaringan)</td></tr>
            <tr><td>NIS / NISN</td><td class="mono">242510184 / 0094827163</td></tr>
            <tr><td>Sekolah Tujuan Mutasi</td><td>SMK Negeri 2 Kota Bandung</td></tr>
            <tr><td>Alasan Pindah</td><td>Mengikuti kepindahan tugas dan domisili orang tua</td></tr>
          </tbody>
        </table>
        <p>Bersama surat ini dilampirkan Buku Rapor asli, surat permohonan orang tua/wali murid, serta surat keterangan bebas pustaka. Data Dapodik telah ditarik oleh unit Wakil Kepala Kesiswaan.</p>
      `,
      signerTitle: `Kepala ${settings.schoolName}`,
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.id === 'doc-2026-005') {
    return {
      titleBanner: 'BERITA ACARA SERAH TERIMA BARANG (BAST SARANA & INVENTARIS)',
      bodyHtml: `
        <table class="meta-table">
          <tr><td class="lbl">Nomor BAST</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
          <tr><td class="lbl">Pihak Pertama</td><td>: <strong>${escapeHtml(docItem.senderOrRecipient)}</strong> (Penyedia Barang)</td></tr>
          <tr><td class="lbl">Pihak Kedua</td><td>: ${escapeHtml(settings.schoolName)} (${escapeHtml(docItem.unitPengolah)})</td></tr>
        </table>
        <p>Pada tanggal ${escapeHtml(formatDateId(docItem.documentDate, true))}, telah diperiksa dan diserahterimakan pengadaan perangkat praktik Lab TKJ 1 sebagai berikut:</p>
        <table class="data-table">
          <thead>
            <tr><th>No</th><th>Nama Barang &amp; Spesifikasi</th><th>Jumlah</th><th>Kode KIB / Kondisi</th></tr>
          </thead>
          <tbody>
            <tr><td>1</td><td>PC Workstation Lab TKJ (Core i5, RAM 16GB, SSD 512GB, Monitor 24&quot;)</td><td>20 Unit</td><td>KIB B · Baik &amp; Lengkap</td></tr>
            <tr><td>2</td><td>UPS Back-Up 650VA &amp; Paket Kabel Jaringan Cat6</td><td>20 Unit</td><td>KIB B · Berfungsi Normal</td></tr>
            <tr><td>3</td><td>Kartu Garansi Resmi 3 Tahun &amp; Buku Manual</td><td>1 Paket</td><td>Disimpan di Map Aset</td></tr>
          </tbody>
        </table>
      `,
      signerTitle: 'Kepala Tata Usaha / Penanggung Jawab Aset',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-006') {
    return {
      titleBanner: 'UNDANGAN SELEKSI LOMBA KOMPETENSI SISWA (LKS) TINGKAT PROVINSI',
      bodyHtml: `
        <table class="meta-table">
          <tr><td class="lbl">Penyelenggara</td><td>: <strong>${escapeHtml(docItem.senderOrRecipient)}</strong></td></tr>
          <tr><td class="lbl">Nomor Surat</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
          <tr><td class="lbl">Perihal</td><td>: <strong>${escapeHtml(docItem.subject)}</strong></td></tr>
        </table>
        <p>Dalam rangka penjaringan kontingen juara LKS SMK Tingkat Provinsi Jawa Barat, kami mengundang delegasi peserta didik terbaik ${escapeHtml(settings.schoolName)} pada:</p>
        <table class="data-table">
          <tbody>
            <tr><td style="width:35%">Hari / Tanggal</td><td><strong>Selasa, 22 Desember 2026</strong></td></tr>
            <tr><td>Waktu &amp; Lokasi</td><td>07.30 WIB s.d. Selesai · Balai Diklat KCD Wilayah IV</td></tr>
            <tr><td>Bidang Lomba Diikuti</td><td>IT Network Systems Administration &amp; Graphic Design Technology</td></tr>
            <tr><td>Tindak Lanjut Kesiswaan</td><td>Penetapan 2 siswa peserta, surat izin orang tua, surat tugas pembimbing, dan pengajuan akomodasi ke Bendahara BOS</td></tr>
          </tbody>
        </table>
      `,
      signerTitle: 'Dicatat oleh Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-007') {
    return {
      titleBanner: 'REKAMAN RESMI SERTIFIKAT AKREDITASI SEKOLAH (ARSIP VITAL)',
      bodyHtml: `
        <div class="cert-box">
          <p class="cert-sub">BADAN AKREDITASI NASIONAL PENDIDIKAN ANAK USIA DINI, PENDIDIKAN DASAR, DAN PENDIDIKAN MENENGAH</p>
          <p class="cert-title">MENETAPKAN STATUS AKREDITASI</p>
          <p class="cert-school">${escapeHtml(settings.schoolName.toUpperCase())}</p>
          <p class="mono">NPSN: ${escapeHtml(settings.npsn)} · Nomor Sertifikat: ${escapeHtml(docItem.letterNumber)}</p>
          <p class="cert-grade">PERINGKAT: A (UNGGUL) · NILAI AKHIR: 94</p>
          <p>Masa Berlaku Akreditasi: <strong>Tahun 2026 s.d. 2031</strong></p>
        </div>
        <p>${escapeHtml(docItem.summary)}</p>
      `,
      signerTitle: `Kepala ${settings.schoolName}`,
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.id === 'doc-2026-008') {
    return {
      titleBanner: 'SURAT EDARAN PENGAMBILAN RAPOR SEMESTER GANJIL (SURAT KELUAR)',
      bodyHtml: `
        <table class="meta-table">
          <tr><td class="lbl">Nomor Surat</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
          <tr><td class="lbl">Kepada Yth.</td><td>: <strong>${escapeHtml(docItem.senderOrRecipient)}</strong></td></tr>
        </table>
        <p>Dengan hormat, kami memberitahukan jadwal pengambilan Buku Laporan Hasil Belajar (Rapor) Semester Ganjil Tahun Ajaran ${escapeHtml(docItem.academicYear)}:</p>
        <table class="data-table">
          <tbody>
            <tr><td style="width:35%">Hari / Tanggal</td><td><strong>Sabtu, 19 Desember 2026</strong></td></tr>
            <tr><td>Waktu</td><td>08.00 – 12.00 WIB</td></tr>
            <tr><td>Tempat</td><td>Ruang Kelas Masing-Masing (bersama Wali Kelas)</td></tr>
            <tr><td>Libur &amp; Masuk Semester Genap</td><td>Libur 21 Des 2026 – 3 Jan 2027 · Masuk Senin, 4 Januari 2027</td></tr>
          </tbody>
        </table>
        <p>Mengingat pentingnya evaluasi hasil belajar putra-putri Bapak/Ibu, dimohon kehadiran tepat waktu sesuai jadwal.</p>
      `,
      signerTitle: `Kepala ${settings.schoolName}`,
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  return {
    titleBanner: `${(CATEGORY_LABELS[docItem.category] || 'ARSIP DOKUMEN').toUpperCase()}`,
    bodyHtml: `
      <table class="meta-table">
        <tr><td class="lbl">Nomor Surat</td><td>: <span class="mono">${escapeHtml(docItem.letterNumber)}</span></td></tr>
        <tr><td class="lbl">Asal / Tujuan</td><td>: <strong>${escapeHtml(docItem.senderOrRecipient)}</strong></td></tr>
        <tr><td class="lbl">Perihal</td><td>: <strong>${escapeHtml(docItem.subject)}</strong></td></tr>
      </table>
      <p>${escapeHtml(docItem.summary || 'Dokumen resmi telah dicatat ke dalam buku agenda dan diarsipkan oleh Tata Usaha.')}</p>
    `,
    signerTitle:
      docItem.category === 'surat_keluar' || docItem.category === 'kepegawaian'
        ? `Kepala ${settings.schoolName}`
        : 'Kepala Tata Usaha',
    signerName:
      docItem.category === 'surat_keluar' || docItem.category === 'kepegawaian'
        ? settings.principalName
        : settings.headOfTuName,
    signerNip:
      docItem.category === 'surat_keluar' || docItem.category === 'kepegawaian'
        ? settings.principalNip
        : settings.headOfTuNip,
  };
}

export function buildOfficialArchiveHtml(
  docItem: ArchiveDocument,
  settings: InstitutionSettings,
): string {
  const rendered = renderDocumentBodyHtml(docItem, settings);
  const routingGuide =
    UNIT_ROUTING_GUIDE[docItem.unitPengolah] ||
    'Ditindaklanjuti sesuai bidang tugas unit pengolah.';

  const dispRows =
    docItem.dispositions.length > 0
      ? docItem.dispositions
          .map(
            (d) => `
          <li>
            <strong>${escapeHtml(formatDateId(d.date))}</strong> · ${escapeHtml(d.fromRole)} &rarr; <strong>${escapeHtml(d.toUnit)}</strong>
            (${d.completed ? 'Selesai' : 'Berjalan'}): ${escapeHtml(d.instruction)}
            ${d.notes ? `<div class="muted">Catatan: ${escapeHtml(d.notes)}</div>` : ''}
          </li>`,
          )
          .join('')
      : '<li class="muted">Belum ada catatan disposisi tambahan.</li>';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(docItem.agendaNumber)} — ${escapeHtml(docItem.subject)}</title>
  <style>
    body { font-family: "Times New Roman", Georgia, serif; color: #0f172a; background: #f1f5f9; margin: 0; padding: 24px; }
    .sheet { max-width: 800px; margin: 0 auto; background: #ffffff; padding: 36px 44px; border: 1px solid #cbd5e1; box-shadow: 0 10px 25px rgba(15,23,42,0.08); }
    .kop { display: flex; align-items: center; gap: 16px; border-bottom: 4px double #0f172a; padding-bottom: 12px; margin-bottom: 18px; }
    .kop-badge { width: 64px; height: 72px; background: #10233d; color: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: Arial, sans-serif; font-weight: 700; border-top: 5px solid #d97706; flex-shrink: 0; }
    .kop-badge span { font-size: 14px; letter-spacing: 0.5px; }
    .kop-badge small { font-size: 8px; letter-spacing: 0.6px; margin-top: 2px; }
    .kop-text { flex: 1; text-align: center; }
    .kop-text .gov { font-size: 12px; font-weight: 700; letter-spacing: 0.6px; }
    .kop-text .school { font-size: 20px; font-weight: 700; margin: 2px 0; }
    .kop-text .addr { font-size: 11px; color: #334155; }
    .banner { font-family: Arial, sans-serif; font-size: 12px; font-weight: 700; text-align: center; background: #eef5fd; border: 1px solid #bfdbfe; color: #10233d; padding: 7px 12px; margin-bottom: 16px; letter-spacing: 0.4px; }
    .agenda-bar { font-family: Arial, sans-serif; font-size: 11px; color: #475569; display: flex; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 14px; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 13.5px; line-height: 1.5; }
    .meta-table td { padding: 3px 4px; vertical-align: top; }
    .meta-table td.lbl { width: 155px; font-weight: 700; }
    .data-table { width: 100%; border-collapse: collapse; margin: 12px 0 16px; font-size: 12.5px; }
    .data-table th, .data-table td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
    .data-table th { background: #f8fafc; font-family: Arial, sans-serif; font-size: 11.5px; }
    .data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
    .data-table .total-row { background: #eef5fd; }
    .mono { font-family: "Courier New", monospace; font-size: 12.5px; }
    .sk-center { text-align: center; margin: 8px 0 14px; }
    .sk-decide { text-align: center; letter-spacing: 1px; margin: 14px 0 8px; }
    .cert-box { border: 3px double #1e3a5f; padding: 18px; text-align: center; background: #f8fbff; margin-bottom: 14px; }
    .cert-sub { font-family: Arial, sans-serif; font-size: 10px; font-weight: 700; color: #334155; }
    .cert-title { font-size: 13px; font-weight: 700; margin: 8px 0 4px; }
    .cert-school { font-size: 19px; font-weight: 700; color: #10233d; margin: 4px 0; }
    .cert-grade { font-family: Arial, sans-serif; font-size: 14px; font-weight: 700; color: #b45309; margin: 10px 0 4px; }
    .dual-box { font-family: Arial, sans-serif; background: #eef5fd; border: 1px solid #bfdbfe; border-radius: 6px; padding: 11px 14px; margin: 16px 0; font-size: 11.5px; line-height: 1.55; }
    .disp-box { font-family: Arial, sans-serif; border-top: 1px solid #cbd5e1; padding-top: 10px; margin-top: 14px; font-size: 11.5px; }
    .disp-box ul { margin: 6px 0 0 18px; padding: 0; }
    .disp-box li { margin-bottom: 5px; }
    .muted { color: #475569; }
    .sign { margin-top: 26px; display: flex; justify-content: flex-end; }
    .sign-inner { width: 270px; font-size: 13px; }
    .sign-space { height: 54px; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; box-shadow: none; padding: 12mm; } }
  </style>
</head>
<body>
  <article class="sheet">
    <header class="kop">
      <div class="kop-badge"><span>SMK 8</span><small>PADJAJARAN</small></div>
      <div class="kop-text">
        <div class="gov">PEMERINTAH DAERAH PROVINSI JAWA BARAT</div>
        <div class="gov">DINAS PENDIDIKAN · CABANG DINAS PENDIDIKAN WILAYAH IV</div>
        <div class="school">${escapeHtml(settings.schoolName.toUpperCase())}</div>
        <div class="addr">${escapeHtml(settings.address)} · Telp. ${escapeHtml(settings.phone)}</div>
        <div class="addr">Email: ${escapeHtml(settings.email)} · NPSN: ${escapeHtml(settings.npsn)}</div>
      </div>
    </header>

    <div class="banner">${escapeHtml(rendered.titleBanner)}</div>

    <div class="agenda-bar">
      <span><strong>No. Agenda TU:</strong> <span class="mono">${escapeHtml(docItem.agendaNumber)}</span></span>
      <span><strong>Tanggal Arsip:</strong> ${escapeHtml(formatDateId(docItem.archivedDate || docItem.documentDate, true))}</span>
      <span><strong>Kode JRA:</strong> ${escapeHtml(docItem.classificationCode)} (${docItem.retentionYears} Thn)</span>
    </div>

    ${rendered.bodyHtml}

    <section class="dual-box">
      <div><strong>TUJUAN UNIT PENGOLAH:</strong> ${escapeHtml(docItem.unitPengolah)}</div>
      <div>${escapeHtml(routingGuide)}</div>
      <div style="margin-top:4px;">
        <strong>Arsip Fisik (Hard File):</strong> ${escapeHtml(docItem.physicalLocation)} &nbsp;|&nbsp;
        <strong>Arsip Digital (Soft File):</strong> ${escapeHtml(docItem.attachments[0]?.name || buildOfficialHtmlFilename(docItem))}
      </div>
    </section>

    <section class="disp-box">
      <strong>Riwayat Disposisi &amp; Tindak Lanjut:</strong>
      <ul>${dispRows}</ul>
    </section>

    <div class="sign">
      <div class="sign-inner">
        <div>Bandung, ${escapeHtml(formatDateId(docItem.documentDate, true))}</div>
        <div>${rendered.signerTitle}</div>
        <div class="sign-space"></div>
        <div><strong>${escapeHtml(rendered.signerName)}</strong></div>
        <div class="mono">NIP. ${escapeHtml(rendered.signerNip)}</div>
      </div>
    </div>
  </article>
</body>
</html>`;
}
