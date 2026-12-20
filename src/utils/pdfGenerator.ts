import {
  CATEGORY_LABELS,
  UNIT_ROUTING_GUIDE,
} from '../constants/archiveData';
import { ArchiveDocument, InstitutionSettings } from '../types/archive';
import { formatDateId } from './formatters';

function sanitizePdfText(input: string): string {
  return (input || '')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text);
  if (!clean) return ['-'];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface PdfLine {
  text: string;
  font: 'F1' | 'F2' | 'F3';
  size: number;
  x: number;
  y: number;
  centerOnPage?: boolean;
  centerX?: number;
}

function estimateWidth(text: string, size: number, font: 'F1' | 'F2' | 'F3'): number {
  const factor = font === 'F3' ? 0.6 : font === 'F2' ? 0.54 : 0.5;
  return sanitizePdfText(text).length * size * factor;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function buildValidPdfDataUrl(lines: PdfLine[], extraOps: string[] = []): string {
  const ops: string[] = [];

  // Official Kop Surat Crest (left side emblem)
  ops.push('q');
  ops.push('0.067 0.149 0.290 rg'); // Deep Navy shield fill
  ops.push('50 742 46 52 re f');
  ops.push('0.851 0.467 0.024 rg'); // Gold top ribbon
  ops.push('50 789 46 5 re f');
  ops.push('1 1 1 rg');
  ops.push('BT /F2 11 Tf 1 0 0 1 56 768 Tm (SMK 8) Tj ET');
  ops.push('BT /F1 6.5 Tf 1 0 0 1 55 754 Tm (PADJAJARAN) Tj ET');
  ops.push('Q');

  // Classic Indonesian Kop Surat Double Border (Thick top + Thin bottom)
  ops.push('0.06 0.11 0.22 RG');
  ops.push('2.6 w');
  ops.push('48 728 m 547 728 l S');
  ops.push('0.8 w');
  ops.push('48 724 m 547 724 l S');

  // Subtle Unit Routing Callout Box background if provided
  for (const op of extraOps) {
    ops.push(op);
  }

  // Footer divider
  ops.push('0.75 0.80 0.88 RG');
  ops.push('0.6 w');
  ops.push('48 56 m 547 56 l S');

  // Reset fill to crisp dark ink
  ops.push('0.07 0.11 0.18 rg');

  for (const line of lines) {
    const clean = sanitizePdfText(line.text);
    let drawX = line.x;
    if (line.centerOnPage) {
      const approxW = estimateWidth(clean, line.size, line.font);
      const anchor = line.centerX ?? 322;
      drawX = Math.max(106, Math.round(anchor - approxW / 2));
    }
    ops.push('BT');
    ops.push(`/${line.font} ${line.size} Tf`);
    ops.push(`1 0 0 1 ${drawX} ${line.y} Tm`);
    ops.push(`(${clean}) Tj`);
    ops.push('ET');
  }

  const streamContent = ops.join('\n');
  const encoder = new TextEncoder();
  const streamBytesLen = encoder.encode(streamContent).length;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    `7 0 obj\n<< /Length ${streamBytesLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length);
    pdf += obj;
  }

  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return `data:application/pdf;base64,${uint8ToBase64(encoder.encode(pdf))}`;
}

function getLetterTemplateContent(
  docItem: ArchiveDocument,
  settings: InstitutionSettings,
): {
  docHeading: string;
  addresseeLines: string[];
  openingParagraph: string;
  bodyParagraphs: string[];
  closingParagraph: string;
  signerTitle: string;
  signerName: string;
  signerNip: string;
} {
  // Authentic sample templates tailored to each seed document
  if (docItem.id === 'doc-2026-001') {
    return {
      docHeading: 'REKAMAN SURAT MASUK DINAS PENDIDIKAN',
      addresseeLines: [
        `Pengirim / Asal : ${docItem.senderOrRecipient}`,
        `Kepada Yth.     : Kepala ${settings.schoolName}`,
        'Lampiran        : 1 (Satu) Berkas Juknis ANBK & Dapodik',
      ],
      openingParagraph: 'Dengan hormat,',
      bodyParagraphs: [
        `Menindaklanjuti surat dari ${docItem.senderOrRecipient} Nomor ${docItem.letterNumber} tanggal ${formatDateId(docItem.documentDate, true)}, bersama ini disampaikan petunjuk teknis pelaksanaan verifikasi data peserta Asesmen Nasional (ANBK) serta sinkronisasi Dapodik Tahun Ajaran ${docItem.academicYear}.`,
        'Poin penting tindak lanjut: (1) Validasi NISN peserta didik kelas XI paling lambat 16 Desember 2026; (2) Penetapan daftar nominasi sementara (DNS) oleh Operator Dapodik; (3) Kesiapan proktor dan teknisi untuk jadwal simulasi ANBK tanggal 20 Desember 2026.',
      ],
      closingParagraph:
        'Surat fisik (hard file) telah diagendakan TU dan hasil pindaiannya (soft file) diteruskan kepada Wakil Kepala Kurikulum.',
      signerTitle: 'Diterima & Dicatat oleh Kepala TU',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-002') {
    return {
      docHeading: 'SURAT KEPUTUSAN KEPALA SEKOLAH (SK KEPEGAWAIAN)',
      addresseeLines: [
        `Pejabat Penetap : ${docItem.senderOrRecipient}`,
        `Tentang         : Pembagian Tugas Mengajar Guru TA ${docItem.academicYear}`,
      ],
      openingParagraph: 'MEMUTUSKAN / MENETAPKAN:',
      bodyParagraphs: [
        'Menimbang & Mengingat: Perlunya kelancaran proses belajar mengajar mata pelajaran produktif kejuruan dan umum serta pemenuhan beban kerja minimal 24 JP bagi guru ASN/PPPK.',
        `KESATU: Menetapkan pembagian jam mengajar tatap muka, tugas tambahan wali kelas, kepala bengkel/laboratorium, dan pembina projek P5 bagi 48 Guru ${settings.schoolName} sebagaimana tercantum dalam lampiran SK ini.`,
        'KEDUA: Surat Keputusan ini berlaku sejak tanggal ditetapkan dan digunakan oleh unit Kepegawaian & GTK sebagai dasar sinkronisasi InfoGTK serta tunjangan profesi guru.',
      ],
      closingParagraph:
        'Ditetapkan di Bandung. Apabila di kemudian hari terdapat kekeliruan akan dilakukan perbaikan sebagaimana mestinya.',
      signerTitle: 'Kepala SMK Negeri 8 Padjajaran',
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.id === 'doc-2026-003') {
    return {
      docHeading: 'BERKAS PERTANGGUNGJAWABAN KEUANGAN (SPJ DANA BOSP)',
      addresseeLines: [
        `Ditujukan Kepada : ${docItem.senderOrRecipient}`,
        `Pengelola Sekolah: ${docItem.unitPengolah} · ${settings.schoolName}`,
      ],
      openingParagraph: 'IKHTISAR REALISASI DANA BOSP TRIWULAN IV TA 2026:',
      bodyParagraphs: [
        '1. Pengembangan Perpustakaan & Bahan Praktik Kejuruan: Kuitansi & faktur pembelian bahan habis pakai Lab TKJ/RPL lengkap dengan bukti serah terima barang.',
        '2. Pemeliharaan Sarana Prasarana & Operasional Rutin: Nota pemeliharaan jaringan listrik, internet sekolah, dan layanan kebersihan serta bukti potong/setor pajak PPN/PPh sesuai ketentuan.',
        '3. Pemeriksaan Kas & Rekonsiliasi ARKAS: Buku Kas Umum (BKU) dan Berita Acara Pemeriksaan Kas Penutup Tahun siap disahkan Ketua Komite dan Kepala Sekolah.',
      ],
      closingParagraph:
        'Seluruh bukti kuitansi fisik (hard file) disimpan di Odner BOSP-2026 dan salinan PDF diarsipkan untuk pemeriksaan inspektorat.',
      signerTitle: 'Mengetahui, Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-004') {
    return {
      docHeading: 'SURAT KETERANGAN PINDAH SEKOLAH (SURAT KELUAR)',
      addresseeLines: [
        `Kepada Yth. : ${docItem.senderOrRecipient}`,
        'di Tempat',
      ],
      openingParagraph: 'Dengan hormat,',
      bodyParagraphs: [
        `Yang bertanda tangan di bawah ini Kepala ${settings.schoolName} menerangkan bahwa peserta didik berikut: Nama: Muhammad Fajar Pratama | Kelas/Jurusan: XI TKJ-2 | NIS/NISN: 242510184 / 0094827163 telah mengajukan pindah sekolah ke SMK Negeri 2 Kota Bandung karena kepindahan domisili orang tua.`,
        'Bersama surat keluar ini dilampirkan Buku Laporan Pendidikan (Rapor) asli, surat permohonan orang tua/wali murid, serta surat keterangan bebas pustaka dan administrasi sekolah.',
      ],
      closingParagraph:
        'Demikian surat keterangan pindah sekolah ini dibuat agar dapat dipergunakan sebagaimana mestinya. Data mutasi Dapodik telah ditarik oleh Wakil Kepala Kesiswaan.',
      signerTitle: 'Kepala SMK Negeri 8 Padjajaran',
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.id === 'doc-2026-005') {
    return {
      docHeading: 'BERITA ACARA SERAH TERIMA BARANG (BAST SARPRAS)',
      addresseeLines: [
        `Pihak Pertama (Penyedia) : ${docItem.senderOrRecipient}`,
        `Pihak Kedua (Penerima)   : ${settings.schoolName} (${docItem.unitPengolah})`,
      ],
      openingParagraph: 'RINCIAN SERAH TERIMA ASET INVENTARIS:',
      bodyParagraphs: [
        `Pada tanggal ${formatDateId(docItem.documentDate, true)}, Pihak Pertama telah menyerahkan dan Pihak Kedua telah memeriksa hasil pengadaan berupa: 20 Unit PC Workstation (Intel Core i5, RAM 16GB, SSD 512GB) beserta 20 Unit UPS 650VA dan kartu garansi resmi 3 tahun untuk Lab Praktik TKJ 1.`,
        'Seluruh perangkat dinyatakan menyala normal, lengkap sesuai spesifikasi kontrak, dan telah didaftarkan kode barang daerahnya ke dalam Kartu Inventaris Barang (KIB) B.',
      ],
      closingParagraph:
        'Demikian Berita Acara Serah Terima ini dibuat rangkap dua untuk diarsipkan sebagai bukti sah aset sekolah.',
      signerTitle: 'Kepala Tata Usaha / Pengurus Aset',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-006') {
    return {
      docHeading: 'SURAT UNDANGAN LOMBA KOMPETENSI SISWA (KESISWAAN)',
      addresseeLines: [
        `Pengirim / Penyelenggara : ${docItem.senderOrRecipient}`,
        `Kepada Yth.              : Kepala ${settings.schoolName}`,
      ],
      openingParagraph: 'Dengan hormat,',
      bodyParagraphs: [
        `Sehubungan dengan penyelenggaraan Lomba Kompetensi Siswa (LKS) SMK Tingkat Provinsi, kami mengundang kontingen siswa terbaik ${settings.schoolName} untuk hadir pada Selasa, 22 Desember 2026 pukul 07.30 WIB di Balai Diklat KCD Wilayah IV.`,
        'Bidang lomba yang diikuti meliputi IT Network Systems Administration dan Desain Grafis. Mohon Wakil Kepala Kesiswaan menyiapkan 2 peserta, surat izin orang tua, surat tugas guru pembimbing, serta pengajuan biaya akomodasi ke Bendahara BOS.',
      ],
      closingParagraph:
        'Atas perhatian dan partisipasi sekolah dalam ajang prestasi peserta didik ini, kami ucapkan terima kasih.',
      signerTitle: 'Dicatat oleh Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.id === 'doc-2026-007') {
    return {
      docHeading: 'REKAMAN SERTIFIKAT AKREDITASI SEKOLAH (ARSIP VITAL)',
      addresseeLines: [
        `Lembaga Penerbit : ${docItem.senderOrRecipient}`,
        `Sekolah Terakreditasi: ${settings.schoolName} (NPSN: ${settings.npsn})`,
      ],
      openingParagraph: 'KETERANGAN PENETAPAN STATUS AKREDITASI:',
      bodyParagraphs: [
        `Berdasarkan keputusan resmi ${docItem.senderOrRecipient}, ${settings.schoolName} ditetapkan memperoleh Nilai Akhir Akreditasi 94 dengan Peringkat A (UNGGUL) untuk masa berlaku Tahun 2026 s.d. 2031.`,
        'Rekapitulasi nilai meliputi 8 Standar Nasional Pendidikan serta mutu lulusan dan manajemen tata usaha sekolah. Sertifikat fisik asli disimpan di Brankas Arsip Vital Laci 1.',
      ],
      closingParagraph:
        'Salinan digital (soft file) ini berfungsi sebagai arsip pendamping untuk kebutuhan akreditasi program keahlian, PPDB, dan legalisasi.',
      signerTitle: 'Kepala SMK Negeri 8 Padjajaran',
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.id === 'doc-2026-008') {
    return {
      docHeading: 'SURAT EDARAN PENGAMBILAN RAPOR SEMESTER GANJIL',
      addresseeLines: [
        `Kepada Yth. : ${docItem.senderOrRecipient}`,
        `${settings.schoolName}`,
      ],
      openingParagraph: 'Dengan hormat,',
      bodyParagraphs: [
        `Bersama ini kami memberitahukan kepada Bapak/Ibu Orang Tua/Wali Murid bahwa pembagian Buku Laporan Hasil Belajar (Rapor) Semester Ganjil Tahun Ajaran ${docItem.academicYear} akan dilaksanakan pada: Hari/Tanggal: Sabtu, 19 Desember 2026 | Waktu: 08.00 - 12.00 WIB | Tempat: Ruang Kelas Masing-Masing.`,
        'Selanjutnya, libur semester ganjil berlangsung tanggal 21 Desember 2026 s.d. 3 Januari 2027, dan kegiatan pembelajaran Semester Genap dimulai kembali pada Senin, 4 Januari 2027.',
      ],
      closingParagraph:
        'Mengingat pentingnya perkembangan akademik putra-putri Bapak/Ibu, dimohon kehadiran tepat waktu sesuai jadwal. Terima kasih.',
      signerTitle: 'Kepala SMK Negeri 8 Padjajaran',
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  const isOutgoing =
    docItem.category === 'surat_keluar' ||
    docItem.category === 'kepegawaian';

  if (docItem.category === 'surat_keluar') {
    return {
      docHeading: 'SURAT DINAS RESMI SEKOLAH (ARSIP SURAT KELUAR)',
      addresseeLines: [
        `Kepada Yth. ${docItem.senderOrRecipient}`,
        'di Tempat',
      ],
      openingParagraph: 'Dengan hormat,',
      bodyParagraphs: [
        `Sehubungan dengan ${docItem.subject}, bersama ini kami dari ${settings.schoolName} menyampaikan pemberitahuan dan permohonan tindak lanjut resmi sesuai ketentuan administrasi pendidikan yang berlaku.`,
        docItem.summary ||
          'Seluruh berkas pendukung dan lampiran telah diperiksa dan dicatat dalam buku agenda Tata Usaha.',
      ],
      closingParagraph:
        'Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.',
      signerTitle: 'Kepala SMK Negeri 8 Padjajaran',
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.category === 'kepegawaian') {
    return {
      docHeading: 'SALINAN SURAT KEPUTUSAN / KEPEGAWAIAN',
      addresseeLines: [
        `Ditetapkan oleh : ${docItem.senderOrRecipient}`,
        `Unit Pengelola  : ${docItem.unitPengolah}`,
      ],
      openingParagraph: 'MEMUTUSKAN / MENETAPKAN:',
      bodyParagraphs: [
        `KESATU: ${docItem.subject} pada Tahun Ajaran ${docItem.academicYear} di lingkungan ${settings.schoolName}.`,
        `KEDUA: ${
          docItem.summary ||
          'Menugaskan guru dan tenaga kependidikan sebagaimana tercantum dalam lampiran SK ini untuk melaksanakan tugas dengan penuh tanggung jawab.'
        }`,
      ],
      closingParagraph:
        'Salinan keputusan ini disampaikan kepada unit Kepegawaian & GTK dan yang bersangkutan untuk dilaksanakan sebagaimana mestinya.',
      signerTitle: 'Kepala SMK Negeri 8 Padjajaran',
      signerName: settings.principalName,
      signerNip: settings.principalNip,
    };
  }

  if (docItem.category === 'keuangan') {
    return {
      docHeading: 'DOKUMEN KEUANGAN & PERTANGGUNGJAWABAN BOSP',
      addresseeLines: [
        `Instansi Terkait : ${docItem.senderOrRecipient}`,
        `Unit Pengolah    : ${docItem.unitPengolah}`,
      ],
      openingParagraph: 'Ringkasan Berkas Keuangan:',
      bodyParagraphs: [
        `Dokumen dengan nomor ${docItem.letterNumber} ini merupakan catatan resmi pengelolaan keuangan sekolah mengenai ${docItem.subject}.`,
        docItem.summary ||
          'Seluruh bukti transaksi, kuitansi belanja, dan kewajiban perpajakan telah direkapitulasi sesuai ARKAS dan juknis dana BOSP.',
      ],
      closingParagraph:
        'Berkas ini diteruskan ke Bendahara BOS & Komite untuk verifikasi pembukuan serta penyimpanan arsip pemeriksaan.',
      signerTitle: 'Mengetahui, Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.category === 'sarpras') {
    return {
      docHeading: 'BERITA ACARA / DOKUMEN SARANA & INVENTARIS',
      addresseeLines: [
        `Pihak Rekanan / Asal : ${docItem.senderOrRecipient}`,
        `Unit Pengolah        : ${docItem.unitPengolah}`,
      ],
      openingParagraph: 'Keterangan Berita Acara & Inventaris:',
      bodyParagraphs: [
        `Pada tanggal ${formatDateId(docItem.documentDate, true)}, telah diterima dan diperiksa berkas/aset sekolah terkait ${docItem.subject}.`,
        docItem.summary ||
          'Kondisi fisik barang dinyatakan baik, lengkap sesuai spesifikasi pengadaan, dan telah dicatat dalam Kartu Inventaris Barang (KIB).',
      ],
      closingParagraph:
        'Demikian berita acara arsip sarana prasarana ini dicatat untuk keperluan pengelolaan aset sekolah.',
      signerTitle: 'Kepala Tata Usaha / Penanggung Jawab Aset',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  if (docItem.category === 'kesiswaan') {
    return {
      docHeading: 'DOKUMEN KESISWAAN & PRESTASI / KELEMBAGAAN',
      addresseeLines: [
        `Asal / Penerbit  : ${docItem.senderOrRecipient}`,
        `Unit Pengolah    : ${docItem.unitPengolah}`,
      ],
      openingParagraph: 'Dengan hormat,',
      bodyParagraphs: [
        `Berdasarkan dokumen bernomor ${docItem.letterNumber}, tercatat informasi penting sekolah terkait ${docItem.subject}.`,
        docItem.summary ||
          'Dokumen ini diarsipkan dan diteruskan kepada unit terkait untuk pembinaan peserta didik dan dokumentasi resmi sekolah.',
      ],
      closingParagraph:
        'Berkas asli disimpan sesuai jadwal retensi arsip untuk keperluan verifikasi dan legalitas lembaga.',
      signerTitle: 'Kepala Tata Usaha',
      signerName: settings.headOfTuName,
      signerNip: settings.headOfTuNip,
    };
  }

  // Default: surat_masuk
  return {
    docHeading: isOutgoing
      ? 'ARSIP SURAT KELUAR'
      : 'LEMBAR REKAMAN SURAT MASUK RESMI',
    addresseeLines: [
      `Dari / Pengirim : ${docItem.senderOrRecipient}`,
      `Kepada Yth.     : Kepala ${settings.schoolName}`,
    ],
    openingParagraph: 'Dengan hormat,',
    bodyParagraphs: [
      `Menindaklanjuti surat masuk nomor ${docItem.letterNumber} tertanggal ${formatDateId(docItem.documentDate, true)} mengenai ${docItem.subject}, bagian Tata Usaha telah mencatat dan mengagendakan surat ini untuk segera ditindaklanjuti.`,
      docItem.summary ||
        'Mohon arahan dan disposisi pimpinan kepada unit pengolah yang berwenang.',
    ],
    closingParagraph:
      'Demikian rekaman isi surat masuk ini disampaikan sebagai dasar koordinasi dan tindak lanjut unit terkait.',
    signerTitle: 'Dicatat oleh Kepala Tata Usaha',
    signerName: settings.headOfTuName,
    signerNip: settings.headOfTuNip,
  };
}

export function buildOfficialArchivePdfDataUrl(
  docItem: ArchiveDocument,
  settings: InstitutionSettings,
): string {
  const lines: PdfLine[] = [];
  const extraOps: string[] = [];

  // 1. Official Centered Kop Surat (beside left crest)
  const center = 324;
  lines.push({
    text: 'PEMERINTAH DAERAH PROVINSI JAWA BARAT',
    font: 'F2',
    size: 9.5,
    x: 108,
    y: 792,
    centerOnPage: true,
    centerX: center,
  });
  lines.push({
    text: 'DINAS PENDIDIKAN · CABANG DINAS PENDIDIKAN WILAYAH IV',
    font: 'F2',
    size: 9.5,
    x: 108,
    y: 780,
    centerOnPage: true,
    centerX: center,
  });
  lines.push({
    text: settings.schoolName.toUpperCase(),
    font: 'F2',
    size: 15,
    x: 108,
    y: 763,
    centerOnPage: true,
    centerX: center,
  });
  lines.push({
    text: `${settings.address} · Telp. ${settings.phone}`,
    font: 'F1',
    size: 8.5,
    x: 108,
    y: 749,
    centerOnPage: true,
    centerX: center,
  });
  lines.push({
    text: `Email: ${settings.email} · NPSN: ${settings.npsn}`,
    font: 'F1',
    size: 8.5,
    x: 108,
    y: 738,
    centerOnPage: true,
    centerX: center,
  });

  let y = 702;
  const push = (
    text: string,
    opts?: { font?: 'F1' | 'F2' | 'F3'; size?: number; x?: number; gap?: number },
  ) => {
    if (y < 76) return;
    lines.push({
      text,
      font: opts?.font || 'F1',
      size: opts?.size || 10,
      x: opts?.x || 52,
      y,
    });
    y -= opts?.gap ?? 14;
  };

  const template = getLetterTemplateContent(docItem, settings);
  const catLabel = CATEGORY_LABELS[docItem.category] || 'Dokumen Arsip';

  // Document type banner
  push(`${template.docHeading} (${catLabel.toUpperCase()})`, {
    font: 'F2',
    size: 10.5,
    gap: 17,
  });

  // Top Formal Letter Header (Nomor, Hal, Tanggal, Agenda)
  push(`Nomor Surat     : ${docItem.letterNumber}`, { font: 'F3', size: 9.5, gap: 13 });
  push(`Nomor Agenda TU : ${docItem.agendaNumber}`, { font: 'F3', size: 9.5, gap: 13 });
  push(`Tanggal Surat   : ${formatDateId(docItem.documentDate, true)}`, {
    font: 'F1',
    size: 9.5,
    gap: 13,
  });
  push(
    `Klasifikasi/JRA : Kode ${docItem.classificationCode} (${docItem.retentionYears} Tahun) · Sifat: ${docItem.urgency} · Status: ${docItem.status}`,
    { font: 'F1', size: 9.5, gap: 15 },
  );

  // Perihal
  push('Hal             :', { font: 'F2', size: 9.5, gap: 13 });
  for (const line of wrapText(docItem.subject, 76)) {
    push(line, { font: 'F2', size: 10, x: 148, gap: 13 });
  }
  y -= 5;

  // Addressee
  for (const addr of template.addresseeLines) {
    push(addr, { font: 'F1', size: 9.5, gap: 13 });
  }
  y -= 5;

  // Letter body
  push(template.openingParagraph, { font: 'F2', size: 9.5, gap: 13 });
  for (const para of template.bodyParagraphs) {
    for (const line of wrapText(para, 90)) {
      push(line, { font: 'F1', size: 9.2, gap: 12.5 });
    }
    y -= 3;
  }
  for (const line of wrapText(template.closingParagraph, 90)) {
    push(line, { font: 'F1', size: 9.2, gap: 12.5 });
  }
  y -= 8;

  // Unit Routing + Hard File / Soft File Guidance Callout Box
  const boxTop = y + 8;
  const routingReason =
    UNIT_ROUTING_GUIDE[docItem.unitPengolah] ||
    'Ditindaklanjuti sesuai bidang tugas unit pengolah di lingkungan Tata Usaha.';
  const guideLines = wrapText(
    `Alasan Penyaluran Unit: ${routingReason}`,
    84,
  );
  const boxHeight = 44 + guideLines.length * 11.5;
  if (boxTop - boxHeight > 120) {
    extraOps.push('0.925 0.953 0.992 rg'); // soft blue highlight box
    extraOps.push(`50 ${boxTop - boxHeight} 495 ${boxHeight} re f`);
    extraOps.push('0.74 0.83 0.95 RG');
    extraOps.push('0.8 w');
    extraOps.push(`50 ${boxTop - boxHeight} 495 ${boxHeight} re S`);

    push(
      `TUJUAN UNIT PENGOLAH: ${docItem.unitPengolah.toUpperCase()}`,
      { font: 'F2', size: 9.2, x: 58, gap: 12.5 },
    );
    for (const gl of guideLines) {
      push(gl, { font: 'F1', size: 8.6, x: 58, gap: 11.5 });
    }
    push(`Arsip Fisik (Hard File) : ${docItem.physicalLocation}`, {
      font: 'F1',
      size: 8.5,
      x: 58,
      gap: 11.5,
    });
    push(
      `Arsip Digital (Soft File): ${
        docItem.attachments[0]?.name || buildSampleAttachmentFilename(docItem)
      } (PDF Siap Pratinjau & Unduh)`,
      { font: 'F1', size: 8.5, x: 58, gap: 15 },
    );
  }

  // Dispositions
  push('CATATAN DISPOSISI & TINDAK LANJUT:', { font: 'F2', size: 9.5, gap: 13 });
  if (docItem.dispositions.length === 0) {
    push('- Belum ada catatan disposisi tambahan.', {
      font: 'F1',
      size: 9,
      gap: 13,
    });
  } else {
    for (const disp of docItem.dispositions.slice(0, 4)) {
      const statusText = disp.completed ? '[SELESAI]' : '[BERJALAN]';
      push(
        `- ${formatDateId(disp.date)} | ${disp.fromRole} -> ${disp.toUnit} ${statusText}`,
        { font: 'F2', size: 8.8, gap: 11 },
      );
      for (const noteLine of wrapText(
        `${disp.instruction}${disp.notes ? ` — ${disp.notes}` : ''}`,
        84,
      )) {
        push(`  ${noteLine}`, { font: 'F1', size: 8.8, gap: 11 });
      }
    }
  }

  y -= 10;
  push(`Bandung, ${formatDateId(docItem.archivedDate || docItem.documentDate, true)}`, {
    font: 'F1',
    size: 9,
    x: 350,
    gap: 12,
  });
  push(template.signerTitle, { font: 'F1', size: 9, x: 350, gap: 28 });
  push(template.signerName, { font: 'F2', size: 9.5, x: 350, gap: 12 });
  push(`NIP. ${template.signerNip}`, { font: 'F3', size: 8.5, x: 350, gap: 12 });

  // Footer
  lines.push({
    text: `ArsipTU · ${settings.schoolName} · Dokumen Arsip Digital Resmi`,
    font: 'F1',
    size: 8,
    x: 50,
    y: 42,
  });

  return buildValidPdfDataUrl(lines, extraOps);
}

/**
 * Converts a camera/scanner JPEG data URL into a valid single-page A4 PDF data URL
 * so scanned physical letters can be previewed and downloaded as PDF.
 */
export function buildScannedImagePdfDataUrl(
  jpegDataUrl: string,
  pixelWidth: number,
  pixelHeight: number,
): string {
  const base64Part = jpegDataUrl.split(',')[1] || '';
  const binary = atob(base64Part);
  const jpegBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    jpegBytes[i] = binary.charCodeAt(i);
  }

  const pageW = 595;
  const pageH = 842;
  const margin = 28;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  const ratio = Math.min(maxW / pixelWidth, maxH / pixelHeight);
  const drawW = pixelWidth * ratio;
  const drawH = pixelHeight * ratio;
  const drawX = (pageW - drawW) / 2;
  const drawY = (pageH - drawH) / 2;

  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm\n/Im1 Do\nQ\n`;
  const encoder = new TextEncoder();

  const headerBytes = encoder.encode('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const obj1 = encoder.encode('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const obj2 = encoder.encode('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  const obj3 = encoder.encode(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
  );
  const obj4Start = encoder.encode(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.round(pixelWidth)} /Height ${Math.round(pixelHeight)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  const obj4End = encoder.encode('\nendstream\nendobj\n');
  const contentBytes = encoder.encode(contentStream);
  const obj5 = encoder.encode(
    `5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n${contentStream}endstream\nendobj\n`,
  );

  const offsets: number[] = [0];
  let cursor = headerBytes.length;

  offsets.push(cursor);
  cursor += obj1.length;

  offsets.push(cursor);
  cursor += obj2.length;

  offsets.push(cursor);
  cursor += obj3.length;

  offsets.push(cursor);
  cursor += obj4Start.length + jpegBytes.length + obj4End.length;

  offsets.push(cursor);
  cursor += obj5.length;

  const xrefOffset = cursor;
  let xrefStr = `xref\n0 6\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xrefStr += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xrefStr += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  const xrefBytes = encoder.encode(xrefStr);

  const chunks = [
    headerBytes,
    obj1,
    obj2,
    obj3,
    obj4Start,
    jpegBytes,
    obj4End,
    obj5,
    xrefBytes,
  ];
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of chunks) {
    merged.set(chunk, pos);
    pos += chunk.length;
  }

  return `data:application/pdf;base64,${uint8ToBase64(merged)}`;
}

export function buildSampleAttachmentFilename(docItem: ArchiveDocument): string {
  const safeAgenda = docItem.agendaNumber
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .toLowerCase();
  return `${safeAgenda}-${docItem.category}.pdf`;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, data] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const isBase64 = header?.includes(';base64');

  if (!isBase64) {
    return new Blob([decodeURIComponent(data || '')], { type: mime });
  }

  const binary = atob(data || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function triggerDataUrlDownload(dataUrl: string, filename: string): void {
  const blob = dataUrlToBlob(dataUrl);
  const blobUrl = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  window.document.body.appendChild(link);
  link.click();
  window.document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
}
