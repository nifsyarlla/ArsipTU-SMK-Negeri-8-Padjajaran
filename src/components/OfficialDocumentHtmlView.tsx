import { CATEGORY_LABELS, UNIT_ROUTING_GUIDE } from '../constants/archiveData';
import { ArchiveDocument, InstitutionSettings } from '../types/archive';
import { formatDateId } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

interface OfficialDocumentHtmlViewProps {
  docItem: ArchiveDocument;
  settings: InstitutionSettings;
}

export function OfficialDocumentHtmlView({
  docItem,
  settings,
}: OfficialDocumentHtmlViewProps) {
  const routingGuide =
    UNIT_ROUTING_GUIDE[docItem.unitPengolah] ||
    'Ditindaklanjuti sesuai bidang tugas unit pengolah di lingkungan Tata Usaha.';

  const isPrincipalSigner =
    docItem.id === 'doc-2026-002' ||
    docItem.id === 'doc-2026-004' ||
    docItem.id === 'doc-2026-007' ||
    docItem.id === 'doc-2026-008' ||
    docItem.category === 'surat_keluar' ||
    docItem.category === 'kepegawaian';

  const signerTitle = isPrincipalSigner
    ? `Kepala ${settings.schoolName}`
    : docItem.category === 'sarpras'
      ? 'Kepala Tata Usaha / Penanggung Jawab Aset'
      : 'Kepala Tata Usaha';
  const signerName = isPrincipalSigner
    ? settings.principalName
    : settings.headOfTuName;
  const signerNip = isPrincipalSigner
    ? settings.principalNip
    : settings.headOfTuNip;

  const bannerTitle = (() => {
    if (docItem.id === 'doc-2026-001')
      return 'SURAT MASUK DINAS PENDIDIKAN & LEMBAR KENDALI TU';
    if (docItem.id === 'doc-2026-002')
      return 'KEPUTUSAN KEPALA SMK NEGERI 8 PADJAJARAN (SK KEPEGAWAIAN)';
    if (docItem.id === 'doc-2026-003')
      return 'LAPORAN PERTANGGUNGJAWABAN (SPJ) DANA BOSP TRIWULAN IV TA 2026';
    if (docItem.id === 'doc-2026-004')
      return 'SURAT KETERANGAN PINDAH SEKOLAH (ARSIP SURAT KELUAR)';
    if (docItem.id === 'doc-2026-005')
      return 'BERITA ACARA SERAH TERIMA BARANG (BAST SARANA & INVENTARIS)';
    if (docItem.id === 'doc-2026-006')
      return 'SURAT UNDANGAN LOMBA KOMPETENSI SISWA (KESISWAAN)';
    if (docItem.id === 'doc-2026-007')
      return 'REKAMAN RESMI SERTIFIKAT AKREDITASI SEKOLAH (ARSIP VITAL)';
    if (docItem.id === 'doc-2026-008')
      return 'SURAT EDARAN PENGAMBILAN RAPOR SEMESTER GANJIL (SURAT KELUAR)';
    return `${(CATEGORY_LABELS[docItem.category] || 'DOKUMEN ARSIP').toUpperCase()}`;
  })();

  return (
    <div className="w-full max-w-[820px] mx-auto bg-white border border-slate-300 shadow-lg rounded-sm p-6 sm:p-10 text-slate-900 font-serif text-[13.5px] leading-relaxed">
      {/* Official Kop Surat SMK Negeri 8 Padjajaran */}
      <header className="flex items-center gap-4 pb-3 border-b-[3px] border-double border-slate-900 mb-5">
        <BrandLogo size="md" />
        <div className="flex-1 text-center">
          <p className="text-[11px] sm:text-xs font-bold tracking-wide uppercase">
            Pemerintah Daerah Provinsi Jawa Barat
          </p>
          <p className="text-[11px] sm:text-xs font-bold tracking-wide uppercase">
            Dinas Pendidikan · Cabang Dinas Pendidikan Wilayah IV
          </p>
          <h3 className="text-base sm:text-xl font-bold uppercase tracking-tight mt-0.5">
            {settings.schoolName}
          </h3>
          <p className="text-[10.5px] sm:text-[11px] text-slate-700">
            {settings.address} · Telp. {settings.phone}
          </p>
          <p className="text-[10.5px] sm:text-[11px] text-slate-700">
            Email: {settings.email} · NPSN: {settings.npsn}
          </p>
        </div>
      </header>

      {/* Document Classification Banner */}
      <div className="font-sans text-[11px] sm:text-xs font-bold text-center bg-[#EEF5FD] border border-[#BFDBFE] text-[#10233D] px-3 py-2 rounded mb-4 tracking-wide">
        {bannerTitle}
      </div>

      {/* Agenda Metadata Bar */}
      <div className="font-sans text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-4 border-b border-slate-200">
        <span>
          <strong>No. Agenda TU:</strong>{' '}
          <span className="font-mono text-slate-900">{docItem.agendaNumber}</span>
        </span>
        <span>
          <strong>Tanggal Arsip:</strong>{' '}
          {formatDateId(docItem.archivedDate || docItem.documentDate, true)}
        </span>
        <span>
          <strong>Kode JRA:</strong> {docItem.classificationCode} (
          {docItem.retentionYears} Thn)
        </span>
      </div>

      {/* Category-specific authentic letter body */}
      {docItem.id === 'doc-2026-001' ? (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5 align-top">Pengirim / Asal</td>
                <td className="py-0.5">: <strong>{docItem.senderOrRecipient}</strong></td>
              </tr>
              <tr>
                <td className="font-bold py-0.5 align-top">Nomor Surat</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5 align-top">Lampiran</td>
                <td className="py-0.5">: 1 (Satu) Berkas Juknis ANBK &amp; Dapodik</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5 align-top">Perihal</td>
                <td className="py-0.5">: <strong>{docItem.subject}</strong></td>
              </tr>
            </tbody>
          </table>
          <p className="pt-1">
            Kepada Yth. Kepala {settings.schoolName}
            <br />
            di Tempat
          </p>
          <p>Dengan hormat,</p>
          <p>
            Sehubungan dengan persiapan pelaksanaan Asesmen Nasional Berbasis Komputer
            (ANBK) serta pemutakhiran data pokok pendidikan Tahun Ajaran{' '}
            {docItem.academicYear}, bersama ini disampaikan petunjuk teknis verifikasi
            peserta didik sebagai berikut:
          </p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>
              Melakukan validasi NISN peserta didik kelas XI pada aplikasi Dapodik
              paling lambat <strong>16 Desember 2026</strong>.
            </li>
            <li>
              Menetapkan Daftar Nominasi Sementara (DNS) peserta ANBK bersama Operator
              Dapodik sekolah.
            </li>
            <li>
              Menyiapkan proktor, teknisi, dan perangkat laboratorium komputer untuk
              jadwal simulasi pada <strong>20 Desember 2026</strong>.
            </li>
          </ol>
          <p>Demikian surat edaran ini disampaikan untuk segera ditindaklanjuti.</p>
        </div>
      ) : docItem.id === 'doc-2026-002' ? (
        <div className="space-y-3">
          <div className="text-center space-y-0.5 mb-3">
            <p className="font-mono text-xs font-semibold">
              NOMOR: {docItem.letterNumber}
            </p>
            <p className="font-bold">TENTANG</p>
            <p className="font-bold">
              PEMBAGIAN TUGAS MENGAJAR GURU PRODUKTIF &amp; UMUM TAHUN AJARAN{' '}
              {docItem.academicYear}
            </p>
          </div>
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-28 font-bold py-1 align-top">Menimbang</td>
                <td className="py-1">
                  : Bahwa untuk menjamin kelancaran proses pembelajaran dan pemenuhan
                  beban kerja minimal 24 JP bagi guru ASN/PPPK, dipandang perlu menetapkan
                  pembagian tugas mengajar guru.
                </td>
              </tr>
              <tr>
                <td className="font-bold py-1 align-top">Mengingat</td>
                <td className="py-1">
                  : Permendikbudristek tentang Pemenuhan Beban Kerja Guru, Kepala
                  Sekolah, dan Pengawas Sekolah serta Kalender Akademik{' '}
                  {docItem.academicYear}.
                </td>
              </tr>
            </tbody>
          </table>
          <p className="text-center font-bold tracking-widest py-1.5">
            MEMUTUSKAN / MENETAPKAN:
          </p>
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-28 font-bold py-1 align-top">KESATU</td>
                <td className="py-1">
                  : Menetapkan pembagian jam mengajar tatap muka, tugas tambahan wali
                  kelas, kepala bengkel/laboratorium kejuruan, dan koordinator projek P5
                  bagi <strong>48 Guru ASN dan PPPK</strong> pada {settings.schoolName}.
                </td>
              </tr>
              <tr>
                <td className="font-bold py-1 align-top">KEDUA</td>
                <td className="py-1">
                  : Salinan keputusan ini diserahkan kepada unit{' '}
                  <strong>Kepegawaian &amp; GTK</strong> sebagai dasar validasi data
                  InfoGTK dan pengusulan Tunjangan Profesi Guru (TPG).
                </td>
              </tr>
              <tr>
                <td className="font-bold py-1 align-top">KETIGA</td>
                <td className="py-1">
                  : Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat
                  kekeliruan akan diperbaiki sebagaimana mestinya.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : docItem.id === 'doc-2026-003' ? (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5">Nomor Berkas</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Ditujukan Kepada</td>
                <td className="py-0.5">: {docItem.senderOrRecipient}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Unit Pengelola</td>
                <td className="py-0.5">: <strong>{docItem.unitPengolah}</strong></td>
              </tr>
            </tbody>
          </table>
          <p>
            Berikut rekapitulasi realisasi penggunaan Dana BOSP Reguler Triwulan IV
            Tahun Anggaran 2026 yang dilengkapi kuitansi, faktur pajak, dan Buku Kas
            Umum (BKU):
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-50 font-sans">
                  <th className="border border-slate-300 px-2.5 py-2 text-left">No</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    Komponen Belanja BOSP
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    Bukti Fisik (Hard File)
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">
                    Realisasi (Rp)
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">1</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Pengembangan Perpustakaan &amp; Bahan Praktik Kejuruan
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Kuitansi, Faktur Toko &amp; BAST
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                    68.450.000
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">2</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Pemeliharaan Sarana Prasarana &amp; Jaringan Lab
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Nota Pemeliharaan &amp; Foto Progres
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                    42.100.000
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">3</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Langganan Daya, Jasa Internet &amp; Administrasi Sekolah
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Struk PLN/Telkom &amp; Bukti Bayar
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                    24.800.000
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">4</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Pelaksanaan Asesmen, Ekstrakurikuler &amp; Pajak
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Daftar Hadir, SSP PPN/PPh
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                    19.650.000
                  </td>
                </tr>
                <tr className="bg-[#EEF5FD] font-bold">
                  <td colSpan={3} className="border border-slate-300 px-2.5 py-2">
                    Total Realisasi Triwulan IV (Tervalidasi BKU &amp; ARKAS)
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums">
                    155.000.000
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : docItem.id === 'doc-2026-004' ? (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5">Nomor Surat</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Kepada Yth.</td>
                <td className="py-0.5">: <strong>{docItem.senderOrRecipient}</strong></td>
              </tr>
            </tbody>
          </table>
          <p>
            Yang bertanda tangan di bawah ini Kepala {settings.schoolName} menerangkan
            bahwa peserta didik berikut:
          </p>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 w-48 bg-slate-50 font-semibold">
                  Nama Lengkap Siswa
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-bold">
                  Muhammad Fajar Pratama
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Kelas / Kompetensi Keahlian
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  XI TKJ-2 (Teknik Komputer &amp; Jaringan)
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  NIS / NISN
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-mono">
                  242510184 / 0094827163
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Sekolah Tujuan Mutasi
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  SMK Negeri 2 Kota Bandung
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Alasan Pindah
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  Mengikuti kepindahan tugas dan domisili orang tua
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Bersama surat ini dilampirkan Buku Rapor asli, surat permohonan orang
            tua/wali murid, serta surat keterangan bebas pustaka. Data Dapodik telah
            ditarik oleh unit Wakil Kepala Kesiswaan.
          </p>
        </div>
      ) : docItem.id === 'doc-2026-005' ? (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5">Nomor BAST</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Pihak Pertama</td>
                <td className="py-0.5">
                  : <strong>{docItem.senderOrRecipient}</strong> (Penyedia Barang)
                </td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Pihak Kedua</td>
                <td className="py-0.5">
                  : {settings.schoolName} ({docItem.unitPengolah})
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Pada tanggal {formatDateId(docItem.documentDate, true)}, telah diperiksa
            dan diserahterimakan pengadaan perangkat praktik Lab TKJ 1 sebagai berikut:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-50 font-sans">
                  <th className="border border-slate-300 px-2.5 py-2 text-left">No</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    Nama Barang &amp; Spesifikasi
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    Jumlah
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    Kode KIB / Kondisi
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">1</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    PC Workstation Lab TKJ (Core i5, RAM 16GB, SSD 512GB, Monitor 24&quot;)
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">20 Unit</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    KIB B · Baik &amp; Lengkap
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">2</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    UPS Back-Up 650VA &amp; Paket Kabel Jaringan Cat6
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">20 Unit</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    KIB B · Berfungsi Normal
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5">3</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Kartu Garansi Resmi 3 Tahun &amp; Buku Manual
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">1 Paket</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    Disimpan di Map Aset
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : docItem.id === 'doc-2026-006' ? (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5">Penyelenggara</td>
                <td className="py-0.5">: <strong>{docItem.senderOrRecipient}</strong></td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Nomor Surat</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Perihal</td>
                <td className="py-0.5">: <strong>{docItem.subject}</strong></td>
              </tr>
            </tbody>
          </table>
          <p>
            Dalam rangka penjaringan kontingen juara LKS SMK Tingkat Provinsi Jawa
            Barat, kami mengundang delegasi peserta didik terbaik {settings.schoolName}{' '}
            pada:
          </p>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 w-44 bg-slate-50 font-semibold">
                  Hari / Tanggal
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-bold">
                  Selasa, 22 Desember 2026
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Waktu &amp; Lokasi
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  07.30 WIB s.d. Selesai · Balai Diklat KCD Wilayah IV
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Bidang Lomba Diikuti
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  IT Network Systems Administration &amp; Graphic Design Technology
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Tindak Lanjut Kesiswaan
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  Penetapan 2 siswa peserta, surat izin orang tua, surat tugas pembimbing,
                  dan pengajuan akomodasi ke Bendahara BOS
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : docItem.id === 'doc-2026-007' ? (
        <div className="space-y-3">
          <div className="border-[3px] border-double border-[#1E3A5F] bg-[#F8FBFF] p-5 text-center space-y-1.5">
            <p className="font-sans text-[10px] font-bold tracking-wider uppercase text-slate-600">
              Badan Akreditasi Nasional Pendidikan Anak Usia Dini, Pendidikan Dasar, dan Pendidikan Menengah
            </p>
            <p className="text-xs font-bold tracking-wide">
              MENETAPKAN STATUS AKREDITASI
            </p>
            <p className="text-lg sm:text-xl font-bold text-[#10233D] uppercase">
              {settings.schoolName}
            </p>
            <p className="font-mono text-xs text-slate-700">
              NPSN: {settings.npsn} · No. Sertifikat: {docItem.letterNumber}
            </p>
            <p className="font-sans text-sm font-bold text-amber-700 pt-1">
              PERINGKAT: A (UNGGUL) · NILAI AKHIR: 94
            </p>
            <p className="text-xs">
              Masa Berlaku Akreditasi: <strong>Tahun 2026 s.d. 2031</strong>
            </p>
          </div>
          <p>{docItem.summary}</p>
        </div>
      ) : docItem.id === 'doc-2026-008' ? (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5">Nomor Surat</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Kepada Yth.</td>
                <td className="py-0.5">: <strong>{docItem.senderOrRecipient}</strong></td>
              </tr>
            </tbody>
          </table>
          <p>
            Dengan hormat, kami memberitahukan jadwal pengambilan Buku Laporan Hasil
            Belajar (Rapor) Semester Ganjil Tahun Ajaran {docItem.academicYear}:
          </p>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 w-44 bg-slate-50 font-semibold">
                  Hari / Tanggal
                </td>
                <td className="border border-slate-300 px-3 py-1.5 font-bold">
                  Sabtu, 19 Desember 2026
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Waktu
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  08.00 – 12.00 WIB
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Tempat
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  Ruang Kelas Masing-Masing (bersama Wali Kelas)
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-1.5 bg-slate-50 font-semibold">
                  Libur &amp; Semester Genap
                </td>
                <td className="border border-slate-300 px-3 py-1.5">
                  Libur 21 Des 2026 – 3 Jan 2027 · Masuk Senin, 4 Januari 2027
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Mengingat pentingnya evaluasi hasil belajar putra-putri Bapak/Ibu, dimohon
            kehadiran tepat waktu sesuai jadwal.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <table className="w-full text-[13px]">
            <tbody>
              <tr>
                <td className="w-36 font-bold py-0.5">Nomor Surat</td>
                <td className="py-0.5 font-mono text-xs">: {docItem.letterNumber}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">
                  {docItem.category === 'surat_keluar'
                    ? 'Tujuan Surat'
                    : 'Pengirim / Asal'}
                </td>
                <td className="py-0.5">: <strong>{docItem.senderOrRecipient}</strong></td>
              </tr>
              <tr>
                <td className="font-bold py-0.5">Perihal</td>
                <td className="py-0.5">: <strong>{docItem.subject}</strong></td>
              </tr>
            </tbody>
          </table>
          <p>
            {docItem.summary ||
              'Dokumen resmi telah dicatat ke dalam buku agenda dan diarsipkan oleh Tata Usaha.'}
          </p>
        </div>
      )}

      {/* Dual-Arsip & Tujuan Unit Pengolah Box */}
      <section className="font-sans bg-[#EEF5FD] border border-[#BFDBFE] rounded-md p-3.5 my-5 text-xs space-y-1">
        <p className="font-bold text-[#10233D]">
          TUJUAN UNIT PENGOLAH: {docItem.unitPengolah}
        </p>
        <p className="text-slate-700">{routingGuide}</p>
        <p className="text-slate-700 pt-1">
          <strong>Arsip Fisik (Hard File):</strong>{' '}
          <span className="text-slate-900 font-medium">
            {docItem.physicalLocation}
          </span>{' '}
          · <strong>Arsip Digital (Soft File):</strong>{' '}
          <span className="text-slate-900 font-medium">
            {docItem.attachments[0]?.name || 'Arsip PDF/HTML Resmi'}
          </span>
        </p>
      </section>

      {/* Disposisi */}
      <section className="font-sans border-t border-slate-200 pt-3 text-xs">
        <p className="font-bold text-slate-800 mb-1.5">
          Riwayat Disposisi &amp; Tindak Lanjut:
        </p>
        {docItem.dispositions.length === 0 ? (
          <p className="text-slate-500">Belum ada catatan disposisi tambahan.</p>
        ) : (
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            {docItem.dispositions.map((d) => (
              <li key={d.id}>
                <strong>{formatDateId(d.date)}</strong> · {d.fromRole} &rarr;{' '}
                <strong>{d.toUnit}</strong> ({d.completed ? 'Selesai' : 'Berjalan'}):{' '}
                {d.instruction}
                {d.notes && (
                  <span className="block text-slate-500">Catatan: {d.notes}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Signature */}
      <div className="mt-7 flex justify-end">
        <div className="w-64 text-[13px]">
          <p>Bandung, {formatDateId(docItem.documentDate, true)}</p>
          <p>{signerTitle}</p>
          <div className="h-14" />
          <p className="font-bold">{signerName}</p>
          <p className="font-mono text-xs">NIP. {signerNip}</p>
        </div>
      </div>
    </div>
  );
}
