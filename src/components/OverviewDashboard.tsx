import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileBadge,
  FilePlus2,
  FolderOpen,
  GraduationCap,
  Inbox,
  Mail,
  Package,
  Send,
  Wallet,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../constants/archiveData';
import {
  ActiveNavSection,
  ArchiveDocument,
  ClassificationCode,
  DocumentCategory,
  InstitutionSettings,
} from '../types/archive';
import {
  formatDateId,
  getStatusTextClass,
  getUrgencyTextClass,
} from '../utils/formatters';

interface OverviewDashboardProps {
  userName: string;
  settings: InstitutionSettings;
  documents: ArchiveDocument[];
  classifications: ClassificationCode[];
  canCreateArchive: boolean;
  onSelectDocument: (doc: ArchiveDocument) => void;
  onPreviewDocument: (doc: ArchiveDocument) => void;
  onDownloadDocument: (doc: ArchiveDocument) => void;
  onQuickCreateCategory: (cat: DocumentCategory) => void;
  onNavigate: (
    section: ActiveNavSection,
    categoryFilter?: DocumentCategory | 'all',
  ) => void;
  onSeedSamples?: () => void;
}

const CATEGORY_ICONS: Record<DocumentCategory, typeof Inbox> = {
  surat_masuk: Inbox,
  surat_keluar: Send,
  kepegawaian: FileBadge,
  keuangan: Wallet,
  kesiswaan: GraduationCap,
  sarpras: Package,
};

export function OverviewDashboard({
  userName,
  settings,
  documents,
  classifications,
  canCreateArchive,
  onSelectDocument,
  onPreviewDocument,
  onDownloadDocument,
  onQuickCreateCategory,
  onNavigate,
  onSeedSamples,
}: OverviewDashboardProps) {
  const totalDocs = documents.length;
  const incomingCount = documents.filter(
    (d) => d.category === 'surat_masuk',
  ).length;
  const outgoingCount = documents.filter(
    (d) => d.category === 'surat_keluar',
  ).length;
  const pendingCount = documents.filter(
    (d) =>
      d.status === 'Menunggu Disposisi' ||
      d.status === 'Dalam Proses' ||
      d.dispositions.some((disp) => !disp.completed),
  ).length;
  const permanentCount = documents.filter(
    (d) => d.status === 'Terarsip Permanen',
  ).length;

  const categoriesOrder: DocumentCategory[] = [
    'surat_masuk',
    'surat_keluar',
    'kepegawaian',
    'keuangan',
    'kesiswaan',
    'sarpras',
  ];

  const categoryCounts = categoriesOrder.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    count: documents.filter((d) => d.category === cat).length,
    icon: CATEGORY_ICONS[cat],
  }));

  const maxCategoryCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  const urgentOrPendingDocs = documents
    .filter(
      (d) =>
        d.status === 'Menunggu Disposisi' ||
        d.status === 'Dalam Proses' ||
        d.dispositions.some((disp) => !disp.completed),
    )
    .slice(0, 5);

  const recentDocs = [...documents]
    .sort((a, b) => b.archivedDate.localeCompare(a.archivedDate))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Zone 1: Welcome & 1-Click Quick Actions */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Selamat datang, {userName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan arsip surat dan dokumen Tata Usaha · {settings.schoolName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {documents.length === 0 && canCreateArchive && onSeedSamples && (
            <button
              type="button"
              onClick={onSeedSamples}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1E3A5F] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Muat 8 Data Contoh</span>
            </button>
          )}
          {canCreateArchive && (
            <>
              <button
                type="button"
                onClick={() => onQuickCreateCategory('surat_masuk')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Catat Surat Masuk</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickCreateCategory('surat_keluar')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5 text-[#1E3A5F]" />
                <span>Catat Surat Keluar</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onNavigate('archives', 'all')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Semua Arsip</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Zone 2: 4 Clean Summary KPI Cards */}
      <section aria-label="Ringkasan statistik arsip">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('archives', 'all')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Total Dokumen Arsip
              </span>
              <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#1E3A5F] flex items-center justify-center">
                <FolderOpen className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
              {totalDocs}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Seluruh kategori & tahun ajaran
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('archives', 'surat_masuk')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Surat Masuk & Keluar
              </span>
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A5F] flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
              {incomingCount + outgoingCount}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {incomingCount} surat masuk · {outgoingCount} surat keluar
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dispositions')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Perlu Tindak Lanjut
              </span>
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-amber-700 tabular-nums">
              {pendingCount}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Menunggu disposisi atau selesai
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('classifications')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Arsip Vital / Permanen
              </span>
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-emerald-700 tabular-nums">
              {permanentCount}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {classifications.length} kode klasifikasi JRA aktif
            </p>
          </button>
        </div>
      </section>

      {/* Zone 3: Balanced 2-Column Workspace (Categories Grid + Pending Dispositions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: 6 Category Quick-Jump Tiles */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Kategori Arsip Sekolah
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pilih jenis dokumen untuk melihat atau mengelola berkas terkait
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('classifications')}
                className="text-xs font-semibold text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
              >
                Lihat JRA
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categoryCounts.map((item) => {
                const Icon = item.icon;
                const widthPct = Math.round(
                  (item.count / maxCategoryCount) * 100,
                );
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() => onNavigate('archives', item.category)}
                    className="text-left p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-[#1E3A5F]/40 transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 group-hover:text-[#1E3A5F] truncate">
                        <Icon className="w-4 h-4 text-[#1E3A5F] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                        {item.count}
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1E3A5F] group-hover:bg-blue-700 transition-colors rounded-full"
                        style={{
                          width: `${Math.max(item.count > 0 ? 10 : 0, widthPct)}%`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Pending Dispositions Queue */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Antrean Disposisi & Tindak Lanjut
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Surat aktif yang menunggu disposisi atau penyelesaian unit
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dispositions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Kelola Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {urgentOrPendingDocs.length === 0 ? (
            <div className="flex-1 px-6 py-10 flex flex-col items-center justify-center text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-2" />
              <p className="text-sm font-semibold text-slate-800">
                Semua disposisi telah diselesaikan
              </p>
              <p className="text-xs text-slate-600 mt-1 max-w-xs">
                Tidak ada surat masuk atau berkas aktif yang tertunda saat ini.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 flex-1">
              {urgentOrPendingDocs.map((doc) => {
                const openDisps = doc.dispositions.filter((d) => !d.completed);
                const targetUnit =
                  openDisps.length > 0 ? openDisps[0].toUnit : doc.unitPengolah;
                const deadline =
                  openDisps.length > 0 ? openDisps[0].deadline : undefined;

                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => onSelectDocument(doc)}
                      className="w-full text-left px-5 sm:px-6 py-3.5 hover:bg-slate-50 transition-colors flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
                          <span className="font-mono tabular-nums font-semibold text-slate-800">
                            {doc.agendaNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{CATEGORY_LABELS[doc.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className={getUrgencyTextClass(doc.urgency)}>
                            {doc.urgency}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-900 line-clamp-1">
                          {doc.subject}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
                          <span>Unit: {targetUnit}</span>
                          {deadline && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums font-medium text-amber-700">
                                Batas {formatDateId(deadline)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 mt-0.5 ${getStatusTextClass(
                          doc.status,
                        )}`}
                      >
                        {doc.status}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Zone 4: Full-Width Recent Archive Register with Direct Preview & Download */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Dokumen Arsip Terbaru
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Klik baris untuk rincian disposisi, atau pratinjau & unduh berkas secara langsung
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('archives', 'all')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Buka Buku Agenda</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentDocs.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Belum ada dokumen di buku agenda
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Mulai catat surat masuk, surat keluar, atau muat contoh dokumen sekolah.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 whitespace-nowrap">No. Agenda</th>
                  <th className="py-3 px-4">Perihal & Asal / Tujuan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tgl. Arsip</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Berkas
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {recentDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => onSelectDocument(doc)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                        {doc.agendaNumber}
                      </div>
                      <div className="font-mono text-xs tabular-nums text-slate-500 mt-0.5">
                        {doc.letterNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-md align-top">
                      <div className="font-medium text-slate-900 line-clamp-1">
                        {doc.subject}
                      </div>
                      <div className="text-xs text-slate-600 truncate mt-0.5">
                        {doc.senderOrRecipient} · {doc.physicalLocation}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap align-top">
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {doc.classificationCode}
                      </span>{' '}
                      · {CATEGORY_LABELS[doc.category]}
                    </td>
                    <td className="py-3.5 px-4 text-xs tabular-nums text-slate-600 whitespace-nowrap align-top">
                      {formatDateId(doc.archivedDate)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap align-top ${getStatusTextClass(
                        doc.status,
                      )}`}
                    >
                      {doc.status}
                    </td>
                    <td
                      className="py-3 px-4 whitespace-nowrap text-right align-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPreviewDocument(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1E3A5F] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                          title="Pratinjau dokumen arsip"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadDocument(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                          title="Unduh berkas arsip"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
