import {
  ArchiveDocument,
  ClassificationCode,
  DocumentCategory,
  InstitutionSettings,
} from '../types/archive';

export const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  surat_masuk: 'Surat Masuk',
  surat_keluar: 'Surat Keluar',
  kepegawaian: 'SK & Kepegawaian',
  keuangan: 'Keuangan & BOS',
  kesiswaan: 'Kesiswaan & Ijazah',
  sarpras: 'Sarana & Inventaris',
};

export const UNIT_PENGOLAH_OPTIONS = [
  'Tata Usaha Umum',
  'Wakil Kepala Kurikulum',
  'Wakil Kepala Kesiswaan',
  'Wakil Kepala Sarpras',
  'Bendahara BOS & Komite',
  'Kepegawaian & GTK',
  'Bimbingan Konseling',
  'Perpustakaan & Laboratorium',
];

export const UNIT_ROUTING_GUIDE: Record<string, string> = {
  'Tata Usaha Umum':
    'Surat edaran umum sekolah, undangan dinas eksternal, sertifikat akreditasi lembaga, dan legalisasi umum.',
  'Wakil Kepala Kurikulum':
    'Juknis ujian/Asesmen Nasional, jadwal pembelajaran, pemutakhiran Dapodik akademik, dan pembagian roster.',
  'Wakil Kepala Kesiswaan':
    'Undangan lomba siswa (LKS/O2SN), surat mutasi/pindah siswa, pembinaan OSIS/ekstrakurikuler, dan beasiswa/PIP.',
  'Wakil Kepala Sarpras':
    'Berita Acara Serah Terima (BAST) barang, pengadaan komputer/alat praktik, pemeliharaan gedung, dan KIB aset.',
  'Bendahara BOS & Komite':
    'Laporan SPJ Dana BOSP, RKAS, tagihan/kuitansi belanja sekolah, bukti pajak, dan dana komite.',
  'Kepegawaian & GTK':
    'SK Pembagian Tugas Mengajar, SK pengangkatan/mutasi GTK, kenaikan pangkat, cuti pegawai, dan E-Kinerja ASN.',
  'Bimbingan Konseling':
    'Surat panggilan orang tua/wali konseling, rekomendasi studi lanjut/beasiswa, dan penelusuran lulusan (BKK).',
  'Perpustakaan & Laboratorium':
    'Pengadaan buku ajar perpustakaan, jadwal praktikum bengkel/lab kejuruan, dan kalibrasi alat praktik.',
};

export const DISPOSITION_INSTRUCTIONS = [
  'Tindak lanjuti sesuai ketentuan',
  'Siapkan konsep surat balasan',
  'Koordinasikan dengan unit terkait',
  'Verifikasi berkas & lampiran',
  'Arsipkan sebagai dokumen vital',
  'Hadiri / wakilkan kegiatan sesuai jadwal',
  'Proses pencairan / pertanggungjawaban SPJ',
];

export const DEFAULT_INSTITUTION_SETTINGS: InstitutionSettings = {
  schoolName: 'SMK Negeri 8 Padjajaran',
  npsn: '20219188',
  address: 'Jl. Padjajaran Raya No. 88, Kota Bandung 40174',
  phone: '(022) 601-4820',
  email: 'tu@smkn8padjajaran.sch.id',
  principalName: 'Drs. H. Ridwan Kusuma, M.Pd.',
  principalNip: '19690514 199512 1 002',
  headOfTuName: 'Siti Rahmawati, S.Sos., M.M.',
  headOfTuNip: '19780923 200501 2 007',
};

export const DEFAULT_CLASSIFICATIONS: ClassificationCode[] = [
  {
    code: '005',
    title: 'Undangan & Persuratan Umum',
    activeYears: 2,
    inactiveYears: 3,
    finalAction: 'Musnah',
    description:
      'Surat undangan rapat dinas, edaran kegiatan, pemberitahuan eksternal, dan korespondensi rutin sekolah.',
  },
  {
    code: '020',
    title: 'Sarana Prasarana & Inventaris',
    activeYears: 5,
    inactiveYears: 5,
    finalAction: 'Dinilai Kembali',
    description:
      'Berita acara serah terima barang (BAST), kartu inventaris ruangan, pengadaan alat lab, dan penghapusan aset.',
  },
  {
    code: '420',
    title: 'Kebijakan & Akreditasi Lembaga',
    activeYears: 5,
    inactiveYears: 10,
    finalAction: 'Permanen',
    description:
      'SK Kepala Sekolah strategis, sertifikat akreditasi BAN-S/M, perjanjian kerja sama (MoU), dan dokumen legalitas.',
  },
  {
    code: '421',
    title: 'Kurikulum, Kesiswaan & Ijazah',
    activeYears: 5,
    inactiveYears: 15,
    finalAction: 'Permanen',
    description:
      'Buku induk siswa, fotokopi ijazah & SKL terlegalisir, surat pindah/mutasi siswa, dan kalender akademik.',
  },
  {
    code: '800',
    title: 'Kepegawaian & GTK',
    activeYears: 5,
    inactiveYears: 10,
    finalAction: 'Permanen',
    description:
      'SK pengangkatan guru & tenaga kependidikan, kenaikan pangkat, SK pembagian tugas mengajar, dan cuti pegawai.',
  },
  {
    code: '900',
    title: 'Keuangan & Laporan BOS',
    activeYears: 5,
    inactiveYears: 5,
    finalAction: 'Dinilai Kembali',
    description:
      'RKAS, laporan pertanggungjawaban (SPJ) Dana BOS, bukti setor pajak, dan berita acara pemeriksaan kas.',
  },
];

export const SEED_DOCUMENTS: ArchiveDocument[] = [
  {
    id: 'doc-2026-001',
    agendaNumber: 'AGD/2026/0142',
    letterNumber: '421.3/1184/DISDIK/2026',
    category: 'surat_masuk',
    classificationCode: '421',
    subject:
      'Petunjuk Teknis Verifikasi Data Peserta Asesmen Nasional (ANBK) & Sinkronisasi Dapodik 2026/2027',
    senderOrRecipient: 'Dinas Pendidikan Provinsi Jawa Barat',
    documentDate: '2026-12-08',
    archivedDate: '2026-12-09',
    academicYear: '2026/2027',
    urgency: 'Segera',
    status: 'Menunggu Disposisi',
    physicalLocation: 'Lemari A · Rak 1 · Map Odner 02',
    unitPengolah: 'Wakil Kepala Kurikulum',
    summary:
      'Surat edaran resmi dari Dinas Pendidikan terkait pemutakhiran data peserta didik kelas XI, validasi NISN pada aplikasi Dapodik, serta penetapan jadwal simulasi ANBK paling lambat 20 Desember 2026. Surat ini diteruskan ke Wakil Kepala Kurikulum karena menyangkut teknis pelaksanaan asesmen akademik dan jadwal ujian sekolah.',
    retentionYears: 5,
    dispositions: [
      {
        id: 'disp-001',
        date: '2026-12-09',
        fromRole: 'Kepala Tata Usaha',
        toUnit: 'Wakil Kepala Kurikulum',
        instruction: 'Verifikasi berkas & lampiran',
        deadline: '2026-12-16',
        notes:
          'Mohon segera koordinasikan dengan Operator Dapodik dan Proktor ANBK untuk validasi daftar nominasi sementara.',
        completed: false,
      },
    ],
    attachments: [
      {
        id: 'att-seed-001',
        name: 'agd-2026-0142-surat-masuk-juknis-an-dapodik.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5120,
        uploadedAt: '2026-12-09',
      },
    ],
    createdBy: 'Siti Rahmawati, S.Sos., M.M.',
    updatedAt: '2026-12-09T09:15:00Z',
  },
  {
    id: 'doc-2026-002',
    agendaNumber: 'AGD/2026/0141',
    letterNumber: '800/087/SMKN8/XII/2026',
    category: 'kepegawaian',
    classificationCode: '800',
    subject:
      'Surat Keputusan Kepala Sekolah tentang Pembagian Tugas Mengajar Guru Produktif & Umum TA 2026/2027',
    senderOrRecipient: 'Kepala SMK Negeri 8 Padjajaran',
    documentDate: '2026-12-05',
    archivedDate: '2026-12-06',
    academicYear: '2026/2027',
    urgency: 'Penting',
    status: 'Terarsip Permanen',
    physicalLocation: 'Brankas Arsip Vital · Laci 2 · Folder SK-2026',
    unitPengolah: 'Kepegawaian & GTK',
    summary:
      'Surat Keputusan penetapan beban jam mengajar tatap muka minimal 24 JP, tugas tambahan wali kelas, kepala bengkel/lab kejuruan, dan pembina P5 bagi 48 guru ASN dan PPPK. Dikelola unit Kepegawaian & GTK sebagai dasar pelaporan InfoGTK dan tunjangan profesi guru.',
    retentionYears: 15,
    dispositions: [
      {
        id: 'disp-002',
        date: '2026-12-06',
        fromRole: 'Kepala Sekolah',
        toUnit: 'Kepegawaian & GTK',
        instruction: 'Arsipkan sebagai dokumen vital',
        notes:
          'Salinan digital telah didistribusikan ke seluruh dewan guru dan diinput ke InfoGTK.',
        completed: true,
        completedAt: '2026-12-06',
      },
    ],
    attachments: [
      {
        id: 'att-seed-002',
        name: 'agd-2026-0141-sk-pembagian-tugas-mengajar.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5040,
        uploadedAt: '2026-12-06',
      },
    ],
    createdBy: 'Budi Santoso, S.Pd.',
    updatedAt: '2026-12-06T14:20:00Z',
  },
  {
    id: 'doc-2026-003',
    agendaNumber: 'AGD/2026/0140',
    letterNumber: '900/214/BOS-TW4/2026',
    category: 'keuangan',
    classificationCode: '900',
    subject:
      'Laporan Pertanggungjawaban (SPJ) Realisasi Dana BOSP Reguler Triwulan IV Tahun Anggaran 2026',
    senderOrRecipient: 'Tim Manajemen BOSP Provinsi Jawa Barat',
    documentDate: '2026-12-03',
    archivedDate: '2026-12-04',
    academicYear: '2026/2027',
    urgency: 'Penting',
    status: 'Dalam Proses',
    physicalLocation: 'Lemari C · Rak 3 · Odner BOSP-2026',
    unitPengolah: 'Bendahara BOS & Komite',
    summary:
      'Berkas pertanggungjawaban keuangan sekolah mencakup Buku Kas Umum (BKU), kuitansi belanja operasional pemeliharaan & bahan praktik kejuruan, faktur pajak PPN/PPh, dan berita acara pemeriksaan kas penutup tahun. Diteruskan ke Bendahara BOS & Komite untuk validasi ARKAS.',
    retentionYears: 10,
    dispositions: [
      {
        id: 'disp-003',
        date: '2026-12-04',
        fromRole: 'Kepala Sekolah',
        toUnit: 'Bendahara BOS & Komite',
        instruction: 'Proses pencairan / pertanggungjawaban SPJ',
        deadline: '2026-12-18',
        notes:
          'Lengkapi tanda tangan ketua komite pada lembar pengesahan ARKAS sebelum unggah laporan final.',
        completed: false,
      },
    ],
    attachments: [
      {
        id: 'att-seed-003',
        name: 'agd-2026-0140-spj-dana-bosp-tw4-2026.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5180,
        uploadedAt: '2026-12-04',
      },
    ],
    createdBy: 'Ratna Dewi, S.E.',
    updatedAt: '2026-12-04T11:40:00Z',
  },
  {
    id: 'doc-2026-004',
    agendaNumber: 'AGD/2026/0139',
    letterNumber: '421.5/063/SMKN8/XII/2026',
    category: 'surat_keluar',
    classificationCode: '421',
    subject:
      'Surat Keterangan Pindah Sekolah (Mutasi Keluar) a.n. Muhammad Fajar Pratama Kelas XI TKJ-2',
    senderOrRecipient: 'Kepala SMK Negeri 2 Kota Bandung',
    documentDate: '2026-12-02',
    archivedDate: '2026-12-02',
    academicYear: '2026/2027',
    urgency: 'Biasa',
    status: 'Selesai',
    physicalLocation: 'Lemari B · Rak 1 · Map Mutasi 2026',
    unitPengolah: 'Wakil Kepala Kesiswaan',
    summary:
      'Surat keluar resmi pengantar perpindahan siswa jurusan Teknik Komputer & Jaringan karena kepindahan domisili orang tua. Dilengkapi rapor asli, surat permohonan wali murid, dan surat bebas pustaka. Diproses oleh Wakil Kepala Kesiswaan bersama operator mutasi Dapodik.',
    retentionYears: 10,
    dispositions: [
      {
        id: 'disp-004',
        date: '2026-12-02',
        fromRole: 'Kepala Tata Usaha',
        toUnit: 'Wakil Kepala Kesiswaan',
        instruction: 'Tindak lanjuti sesuai ketentuan',
        notes:
          'Tarik data mutasi Dapodik dan arsip buku induk siswa telah diselesaikan.',
        completed: true,
        completedAt: '2026-12-02',
      },
    ],
    attachments: [
      {
        id: 'att-seed-004',
        name: 'agd-2026-0139-surat-keluar-mutasi-siswa.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 4980,
        uploadedAt: '2026-12-02',
      },
    ],
    createdBy: 'Siti Rahmawati, S.Sos., M.M.',
    updatedAt: '2026-12-02T15:05:00Z',
  },
  {
    id: 'doc-2026-005',
    agendaNumber: 'AGD/2026/0138',
    letterNumber: '020/049/BAST-SARPRAS/2026',
    category: 'sarpras',
    classificationCode: '020',
    subject:
      'Berita Acara Serah Terima (BAST) Pengadaan 20 Unit PC Workstation & Jaringan Lab Praktik TKJ',
    senderOrRecipient: 'CV Mitra Teknologi Edukasi',
    documentDate: '2026-11-28',
    archivedDate: '2026-11-29',
    academicYear: '2026/2027',
    urgency: 'Penting',
    status: 'Terarsip Permanen',
    physicalLocation: 'Lemari D · Rak 2 · Map Aset & KIB',
    unitPengolah: 'Wakil Kepala Sarpras',
    summary:
      'Dokumen pemeriksaan dan serah terima fisik 20 unit komputer praktik jurusan TKJ beserta UPS, kartu garansi resmi 3 tahun, dan pencatatan kode barang daerah ke dalam Kartu Inventaris Barang (KIB) B. Ditangani Wakil Kepala Sarpras sebagai pengelola aset sekolah.',
    retentionYears: 10,
    dispositions: [
      {
        id: 'disp-005',
        date: '2026-11-29',
        fromRole: 'Kepala Sekolah',
        toUnit: 'Wakil Kepala Sarpras',
        instruction: 'Verifikasi berkas & lampiran',
        notes:
          'Nomor seri seluruh perangkat sudah dicatat pada buku inventaris Lab TKJ 1.',
        completed: true,
        completedAt: '2026-11-29',
      },
    ],
    attachments: [
      {
        id: 'att-seed-005',
        name: 'agd-2026-0138-bast-komputer-lab-tik.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5110,
        uploadedAt: '2026-11-29',
      },
    ],
    createdBy: 'Agus Setiawan, S.T.',
    updatedAt: '2026-11-29T10:30:00Z',
  },
  {
    id: 'doc-2026-006',
    agendaNumber: 'AGD/2026/0137',
    letterNumber: '421.7/512/KCD-WIL4/XI/2026',
    category: 'kesiswaan',
    classificationCode: '421',
    subject:
      'Undangan Seleksi & Pengiriman Delegasi Lomba Kompetensi Siswa (LKS) SMK Tingkat Provinsi',
    senderOrRecipient: 'Cabang Dinas Pendidikan Wilayah IV',
    documentDate: '2026-11-25',
    archivedDate: '2026-11-26',
    academicYear: '2026/2027',
    urgency: 'Segera',
    status: 'Dalam Proses',
    physicalLocation: 'Lemari B · Rak 2 · Map Lomba & Prestasi',
    unitPengolah: 'Wakil Kepala Kesiswaan',
    summary:
      'Permintaan pengiriman kontingen siswa terbaik SMK Negeri 8 Padjajaran untuk mengikuti LKS bidang IT Network Systems Administration dan Desain Grafis tanggal 22 Desember 2026. Diteruskan ke Wakil Kepala Kesiswaan untuk seleksi peserta, surat izin orang tua, dan surat tugas pembimbing.',
    retentionYears: 5,
    dispositions: [
      {
        id: 'disp-006',
        date: '2026-11-26',
        fromRole: 'Kepala Sekolah',
        toUnit: 'Wakil Kepala Kesiswaan',
        instruction: 'Hadiri / wakilkan kegiatan sesuai jadwal',
        deadline: '2026-12-17',
        notes:
          'Siapkan 2 siswa terbaik dan ajukan anggaran akomodasi ke Bendahara BOS.',
        completed: false,
      },
    ],
    attachments: [
      {
        id: 'att-seed-006',
        name: 'agd-2026-0137-undangan-lks-kesiswaan.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5020,
        uploadedAt: '2026-11-26',
      },
    ],
    createdBy: 'Siti Rahmawati, S.Sos., M.M.',
    updatedAt: '2026-11-27T16:00:00Z',
  },
  {
    id: 'doc-2026-007',
    agendaNumber: 'AGD/2026/0136',
    letterNumber: '420/012/BAN-SM/X/2026',
    category: 'kesiswaan',
    classificationCode: '420',
    subject:
      'Sertifikat Penetapan Akreditasi Sekolah Peringkat Unggul (A) Periode 2026–2031',
    senderOrRecipient: 'Badan Akreditasi Nasional PDM',
    documentDate: '2026-10-18',
    archivedDate: '2026-10-20',
    academicYear: '2026/2027',
    urgency: 'Rahasia',
    status: 'Terarsip Permanen',
    physicalLocation: 'Brankas Arsip Vital · Laci 1 · Sertifikat Resmi',
    unitPengolah: 'Tata Usaha Umum',
    summary:
      'Dokumen asli sertifikat akreditasi SMK Negeri 8 Padjajaran dengan nilai akhir 94 (Peringkat A / Unggul) beserta lampiran rekapitulasi skor 8 Standar Nasional Pendidikan. Disimpan permanen sebagai arsip vital lembaga oleh Tata Usaha Umum.',
    retentionYears: 20,
    dispositions: [],
    attachments: [
      {
        id: 'att-seed-007',
        name: 'agd-2026-0136-sertifikat-akreditasi-unggul.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 4950,
        uploadedAt: '2026-10-20',
      },
    ],
    createdBy: 'Drs. H. Ridwan Kusuma, M.Pd.',
    updatedAt: '2026-10-20T08:45:00Z',
  },
  {
    id: 'doc-2026-008',
    agendaNumber: 'AGD/2026/0135',
    letterNumber: '421.7/102/SMKN8/XII/2026',
    category: 'surat_keluar',
    classificationCode: '005',
    subject:
      'Surat Edaran Pemberitahuan Pengambilan Rapor Semester Ganjil & Jadwal Libur Sekolah',
    senderOrRecipient: 'Orang Tua / Wali Murid Kelas X, XI, dan XII',
    documentDate: '2026-12-10',
    archivedDate: '2026-12-10',
    academicYear: '2026/2027',
    urgency: 'Biasa',
    status: 'Dalam Proses',
    physicalLocation: 'Lemari A · Rak 3 · Odner Surat Keluar',
    unitPengolah: 'Tata Usaha Umum',
    summary:
      'Surat pemberitahuan resmi sekolah mengenai jadwal pembagian rapor hasil belajar semester ganjil pada Sabtu, 19 Desember 2026 pukul 08.00–12.00 WIB serta informasi awal masuk semester genap. Dikoordinasikan Tata Usaha Umum bersama seluruh wali kelas.',
    retentionYears: 5,
    dispositions: [
      {
        id: 'disp-008',
        date: '2026-12-10',
        fromRole: 'Kepala Tata Usaha',
        toUnit: 'Tata Usaha Umum',
        instruction: 'Koordinasikan dengan unit terkait',
        deadline: '2026-12-15',
        notes:
          'Gandakan surat edaran untuk seluruh wali kelas dan publikasikan di papan pengumuman resmi.',
        completed: false,
      },
    ],
    attachments: [
      {
        id: 'att-seed-008',
        name: 'agd-2026-0135-surat-keluar-pengambilan-rapor.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5080,
        uploadedAt: '2026-12-10',
      },
    ],
    createdBy: 'Siti Rahmawati, S.Sos., M.M.',
    updatedAt: '2026-12-10T10:15:00Z',
  },
];
