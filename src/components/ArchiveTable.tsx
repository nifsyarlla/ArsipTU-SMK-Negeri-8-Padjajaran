import {
  ArrowUpDown,
  Check,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Paperclip,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_LABELS } from '../constants/archiveData';
import {
  ArchiveDocument,
  DocumentCategory,
  DocumentStatus,
  DocumentUrgency,
} from '../types/archive';
import {
  exportDocumentsToCsv,
  formatDateId,
  getStatusTextClass,
  getUrgencyTextClass,
} from '../utils/formatters';

interface ArchiveTableProps {
  documents: ArchiveDocument[];
  categoryFilter: DocumentCategory | 'all';
  canCreateEdit: boolean;
  canDelete: boolean;
  canManageDispositions: boolean;
  canExport: boolean;
  onCategoryChange: (cat: DocumentCategory | 'all') => void;
  onSelectDocument: (doc: ArchiveDocument) => void;
  onPreviewDocument: (doc: ArchiveDocument) => void;
  onDownloadDocument: (doc: ArchiveDocument) => void;
  onOpenNewModal: () => void;
  onSeedSamples?: () => void;
  onBulkUpdateStatus: (ids: string[], status: DocumentStatus) => void;
  onBulkDelete: (ids: string[]) => void;
}

type SortField = 'archivedDate' | 'agendaNumber' | 'subject' | 'status';

export function ArchiveTable({
  documents,
  categoryFilter,
  canCreateEdit,
  canDelete,
  canManageDispositions,
  canExport,
  onCategoryChange,
  onSelectDocument,
  onPreviewDocument,
  onDownloadDocument,
  onOpenNewModal,
  onSeedSamples,
  onBulkUpdateStatus,
  onBulkDelete,
}: ArchiveTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<DocumentUrgency | 'all'>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('archivedDate');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const academicYears = useMemo(() => {
    const set = new Set(documents.map((d) => d.academicYear).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [documents]);

  const categoryTabs: { id: DocumentCategory | 'all'; label: string; count: number }[] = useMemo(() => {
    const counts: Record<DocumentCategory, number> = {
      surat_masuk: 0,
      surat_keluar: 0,
      kepegawaian: 0,
      keuangan: 0,
      kesiswaan: 0,
      sarpras: 0,
    };
    for (const d of documents) {
      counts[d.category] = (counts[d.category] || 0) + 1;
    }
    return [
      { id: 'all', label: 'Semua Dokumen', count: documents.length },
      { id: 'surat_masuk', label: 'Surat Masuk', count: counts.surat_masuk },
      { id: 'surat_keluar', label: 'Surat Keluar', count: counts.surat_keluar },
      { id: 'kepegawaian', label: 'SK & Kepegawaian', count: counts.kepegawaian },
      { id: 'keuangan', label: 'Keuangan & BOS', count: counts.keuangan },
      { id: 'kesiswaan', label: 'Kesiswaan & Ijazah', count: counts.kesiswaan },
      { id: 'sarpras', label: 'Sarana & Inventaris', count: counts.sarpras },
    ];
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents
      .filter((doc) => {
        if (categoryFilter !== 'all' && doc.category !== categoryFilter) {
          return false;
        }
        if (statusFilter !== 'all' && doc.status !== statusFilter) {
          return false;
        }
        if (urgencyFilter !== 'all' && doc.urgency !== urgencyFilter) {
          return false;
        }
        if (yearFilter !== 'all' && doc.academicYear !== yearFilter) {
          return false;
        }
        if (q) {
          const hay = [
            doc.agendaNumber,
            doc.letterNumber,
            doc.subject,
            doc.senderOrRecipient,
            doc.classificationCode,
            doc.physicalLocation,
            doc.unitPengolah,
            doc.summary,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const valA = a[sortField] || '';
        const valB = b[sortField] || '';
        const cmp = valA.localeCompare(valB);
        return sortAsc ? cmp : -cmp;
      });
  }, [
    documents,
    categoryFilter,
    statusFilter,
    urgencyFilter,
    yearFilter,
    searchQuery,
    sortField,
    sortAsc,
  ]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'subject' || field === 'agendaNumber');
    }
  };

  const allVisibleSelected =
    filteredDocs.length > 0 &&
    filteredDocs.every((doc) => selectedIds.includes(doc.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredDocs.map((d) => d.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    onCategoryChange('all');
    setStatusFilter('all');
    setUrgencyFilter('all');
    setYearFilter('all');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    urgencyFilter !== 'all' ||
    yearFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* Category Segmented Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-x-auto">
        {categoryTabs.map((tab) => {
          const isActive = categoryFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onCategoryChange(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono tabular-nums text-[11px] ${
                  isActive ? 'text-blue-200' : 'text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor agenda, nomor surat, perihal, asal/tujuan, atau lokasi rak..."
            aria-label="Cari dokumen arsip"
            className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:bg-white transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | 'all')}
            aria-label="Filter status dokumen"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-800"
          >
            <option value="all">Semua Status</option>
            <option value="Menunggu Disposisi">Menunggu Disposisi</option>
            <option value="Dalam Proses">Dalam Proses</option>
            <option value="Selesai">Selesai</option>
            <option value="Terarsip Permanen">Terarsip Permanen</option>
          </select>

          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value as DocumentUrgency | 'all')}
            aria-label="Filter sifat surat"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-800"
          >
            <option value="all">Semua Sifat</option>
            <option value="Biasa">Biasa</option>
            <option value="Penting">Penting</option>
            <option value="Segera">Segera</option>
            <option value="Rahasia">Rahasia</option>
          </select>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Filter tahun ajaran"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-800"
          >
            <option value="all">Semua Tahun</option>
            {academicYears.map((yr) => (
              <option key={yr} value={yr}>
                TA {yr}
              </option>
            ))}
          </select>

          {canExport && (
            <button
              type="button"
              onClick={() => exportDocumentsToCsv(filteredDocs)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Strip */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-950 text-white px-4 py-2.5 rounded-lg flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium tabular-nums">
            {selectedIds.length} dokumen terpilih
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(canCreateEdit || canManageDispositions) && (
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateStatus(selectedIds, 'Selesai');
                  setSelectedIds([]);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Tandai Selesai</span>
              </button>
            )}
            {canExport && (
              <button
                type="button"
                onClick={() => {
                  const selectedDocs = documents.filter((d) =>
                    selectedIds.includes(d.id),
                  );
                  exportDocumentsToCsv(selectedDocs, 'arsip-terpilih');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor Terpilih</span>
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-700 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-blue-200 hover:text-white ml-1 whitespace-nowrap shrink-0"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Bulk Delete Inline Confirmation */}
      {confirmBulkDelete && (
        <div
          role="alertdialog"
          aria-labelledby="bulk-delete-title"
          className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p id="bulk-delete-title" className="text-sm font-semibold text-red-900">
              Hapus {selectedIds.length} arsip dokumen terpilih?
            </p>
            <p className="text-xs text-red-700 mt-0.5">
              Tindakan ini menghapus catatan agenda dan lampiran berkas secara permanen.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmBulkDelete(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onBulkDelete(selectedIds);
                setSelectedIds([]);
                setConfirmBulkDelete(false);
              }}
              className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
            >
              Ya, Hapus Permanen
            </button>
          </div>
        </div>
      )}

      {/* Main High-Density Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        {filteredDocs.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="font-display text-base font-bold text-slate-900">
              {hasActiveFilters
                ? 'Tidak ada dokumen yang sesuai dengan filter'
                : 'Belum ada dokumen tercatat dalam buku agenda'}
            </p>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Ubah kata kunci pencarian atau atur ulang filter kategori dan status untuk melihat arsip lainnya.'
                : 'Mulai catat surat masuk, surat keluar, SK kepegawaian, atau laporan keuangan BOS ke dalam arsip digital.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Atur Ulang Filter
                </button>
              ) : null}
              {canCreateEdit && (
                <button
                  type="button"
                  onClick={onOpenNewModal}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D]"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>Tambah Arsip Baru</span>
                </button>
              )}
              {canCreateEdit && !hasActiveFilters && documents.length === 0 && onSeedSamples && (
                <button
                  type="button"
                  onClick={onSeedSamples}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Muat 8 Data Contoh Sekolah
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-700">
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        aria-label="Pilih semua dokumen yang ditampilkan"
                        className="rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
                      />
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('agendaNumber')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        <span>No. Agenda</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Nomor Surat</th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('subject')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        <span>Perihal & Asal / Tujuan</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Kode / Jenis</th>
                    <th className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('archivedDate')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        <span>Tgl. Arsip</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Sifat</th>
                    <th className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="inline-flex items-center gap-1 hover:text-slate-900"
                      >
                        <span>Status</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap text-right">
                      Dokumen / Berkas
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredDocs.map((doc) => {
                    const isChecked = selectedIds.includes(doc.id);
                    return (
                      <tr
                        key={doc.id}
                        className={`hover:bg-slate-50 transition-colors ${
                          isChecked ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <td
                          className="py-3.5 pl-4 pr-2 align-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleRow(doc.id)}
                            aria-label={`Pilih dokumen ${doc.agendaNumber}`}
                            className="rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F] mt-0.5"
                          />
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className="py-3.5 px-3 font-mono text-xs font-semibold tabular-nums text-slate-900 whitespace-nowrap cursor-pointer align-top"
                        >
                          {doc.agendaNumber}
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className="py-3.5 px-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap cursor-pointer align-top"
                        >
                          {doc.letterNumber}
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className="py-3.5 px-3 max-w-md cursor-pointer align-top"
                        >
                          <div className="font-medium text-slate-900 line-clamp-1">
                            {doc.subject}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-600 flex items-center gap-1.5 truncate">
                            <span className="truncate">{doc.senderOrRecipient}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{doc.physicalLocation}</span>
                            {doc.attachments.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5 text-slate-800 font-medium shrink-0">
                                  <Paperclip className="w-3 h-3" />
                                  {doc.attachments.length}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap cursor-pointer align-top"
                        >
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {doc.classificationCode}
                          </span>{' '}
                          · {CATEGORY_LABELS[doc.category]}
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className="py-3.5 px-3 text-xs tabular-nums text-slate-600 whitespace-nowrap cursor-pointer align-top"
                        >
                          {formatDateId(doc.archivedDate)}
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className={`py-3.5 px-3 text-xs whitespace-nowrap cursor-pointer align-top ${getUrgencyTextClass(
                            doc.urgency,
                          )}`}
                        >
                          {doc.urgency}
                        </td>
                        <td
                          onClick={() => onSelectDocument(doc)}
                          className={`py-3.5 px-3 text-xs font-semibold whitespace-nowrap cursor-pointer align-top ${getStatusTextClass(
                            doc.status,
                          )}`}
                        >
                          {doc.status}
                        </td>
                        <td
                          className="py-3 px-4 whitespace-nowrap align-top text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className="text-xs text-slate-600 mr-1 hidden xl:inline-flex items-center gap-1"
                              title={
                                doc.attachments.length > 0
                                  ? doc.attachments[0].name
                                  : 'Lembar Arsip Digital PDF'
                              }
                            >
                              <FileText className="w-3.5 h-3.5 text-[#1E3A5F]" />
                              <span className="tabular-nums">
                                {doc.attachments.length > 0
                                  ? `${doc.attachments.length} berkas`
                                  : 'Arsip PDF'}
                              </span>
                            </span>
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
                              title="Unduh dokumen arsip"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Unduh</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="tabular-nums font-medium">
                Menampilkan {filteredDocs.length} dari {documents.length} arsip dokumen
              </span>
              <span>
                Klik baris untuk rincian & disposisi, atau gunakan tombol Pratinjau / Unduh untuk membuka berkas
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
