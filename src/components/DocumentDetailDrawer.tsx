import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderArchive,
  Mail,
  Paperclip,
  Printer,
  ScanLine,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  CATEGORY_LABELS,
  DISPOSITION_INSTRUCTIONS,
  UNIT_PENGOLAH_OPTIONS,
  UNIT_ROUTING_GUIDE,
} from '../constants/archiveData';
import {
  ArchiveDocument,
  DispositionEntry,
  DocumentAttachment,
  DocumentStatus,
  SafeUser,
} from '../types/archive';
import {
  createUnitNotificationCloud,
  deleteAttachmentCloud,
  uploadAttachmentCloud,
} from '../utils/firestoreService';
import {
  formatBytes,
  formatDateId,
  getStatusTextClass,
  getUrgencyTextClass,
} from '../utils/formatters';
import { DocumentScannerModal } from './DocumentScannerModal';

interface DocumentDetailDrawerProps {
  document: ArchiveDocument | null;
  currentUser: SafeUser;
  onClose: () => void;
  onEdit: (doc: ArchiveDocument) => void;
  onDelete: (id: string) => void;
  onUpdateDocument: (updated: ArchiveDocument) => void;
  onPrintDisposition: (doc: ArchiveDocument) => void;
  onPreviewDocument: (doc: ArchiveDocument, att?: DocumentAttachment) => void;
  onDownloadDocument: (doc: ArchiveDocument, att?: DocumentAttachment) => void;
  onNotify?: (message: string) => void;
}

export function DocumentDetailDrawer({
  document,
  currentUser,
  onClose,
  onEdit,
  onDelete,
  onUpdateDocument,
  onPrintDisposition,
  onPreviewDocument,
  onDownloadDocument,
  onNotify,
}: DocumentDetailDrawerProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showDispForm, setShowDispForm] = useState(false);
  const [dispFrom, setDispFrom] = useState('Kepala Tata Usaha');
  const [dispTo, setDispTo] = useState(UNIT_PENGOLAH_OPTIONS[0]);
  const [dispInstruction, setDispInstruction] = useState(
    DISPOSITION_INSTRUCTIONS[0],
  );
  const [dispDeadline, setDispDeadline] = useState('');
  const [dispNotes, setDispNotes] = useState('');

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.permissions.canCreateEditArchives;
  const canDelete =
    currentUser.role === 'admin' || currentUser.permissions.canDeleteArchives;
  const canManageDisp =
    currentUser.role === 'admin' ||
    currentUser.permissions.canManageDispositions;

  useEffect(() => {
    setConfirmDelete(false);
    setShowDispForm(false);
    setUploadError(null);
    if (document) {
      setDispTo(document.unitPengolah || UNIT_PENGOLAH_OPTIONS[0]);
    }
  }, [document?.id]);

  if (!document) return null;

  const retentionEndYear =
    parseInt(document.documentDate.slice(0, 4) || '2026', 10) +
    (document.retentionYears || 5);

  const handleStatusChange = (nextStatus: DocumentStatus) => {
    onUpdateDocument({
      ...document,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddDisposition = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: DispositionEntry = {
      id: `disp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      fromRole: dispFrom.trim() || 'Kepala Tata Usaha',
      toUnit: dispTo,
      instruction: dispInstruction,
      deadline: dispDeadline || undefined,
      notes: dispNotes.trim(),
      completed: false,
    };

    const nextStatus: DocumentStatus =
      document.status === 'Menunggu Disposisi' ? 'Dalam Proses' : document.status;

    onUpdateDocument({
      ...document,
      status: nextStatus,
      dispositions: [newEntry, ...document.dispositions],
      updatedAt: new Date().toISOString(),
    });

    void createUnitNotificationCloud(
      {
        documentId: document.id,
        agendaNumber: document.agendaNumber,
        subject: document.subject,
        targetUnit: dispTo,
        instruction: dispInstruction,
        deadline: dispDeadline || undefined,
        urgency: document.urgency,
      },
      currentUser,
    );
    onNotify?.(`Disposisi diteruskan dan notifikasi dikirim ke ${dispTo}.`);

    setDispNotes('');
    setDispDeadline('');
    setShowDispForm(false);
  };

  const handleToggleDispositionComplete = (dispId: string) => {
    const updatedDisps = document.dispositions.map((d) =>
      d.id === dispId
        ? {
            ...d,
            completed: !d.completed,
            completedAt: !d.completed
              ? new Date().toISOString().slice(0, 10)
              : undefined,
          }
        : d,
    );

    const allCompleted =
      updatedDisps.length > 0 && updatedDisps.every((d) => d.completed);

    onUpdateDocument({
      ...document,
      status:
        allCompleted && document.status === 'Dalam Proses'
          ? 'Selesai'
          : document.status,
      dispositions: updatedDisps,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newAttachments: DocumentAttachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 700 * 1024) {
        setUploadError(
          `Berkas "${file.name}" melebihi batas maksimal 700 KB untuk penyimpanan dokumen cloud.`,
        );
        continue;
      }
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
        const attId = `att-${Date.now()}-${i}`;
        await uploadAttachmentCloud({
          id: attId,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl,
          actorUid: currentUser.uid,
        });
        newAttachments.push({
          id: attId,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          uploadedAt: new Date().toISOString().slice(0, 10),
        });
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'Gagal mengunggah berkas.',
        );
      }
    }

    if (newAttachments.length > 0) {
      onUpdateDocument({
        ...document,
        attachments: [...document.attachments, ...newAttachments],
        updatedAt: new Date().toISOString(),
      });
    }
    e.target.value = '';
  };

  const handleRemoveAttachment = async (attId: string) => {
    try {
      await deleteAttachmentCloud(attId);
    } catch {
      // ignore if already removed
    }
    onUpdateDocument({
      ...document,
      attachments: document.attachments.filter((a) => a.id !== attId),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-slate-900/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Detail dokumen arsip"
        className="relative z-10 w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-mono tabular-nums font-semibold text-slate-800">
                {document.agendaNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[document.category]}</span>
              <span aria-hidden="true">·</span>
              <span className={getUrgencyTextClass(document.urgency)}>
                Sifat {document.urgency}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 leading-snug">
              {document.subject}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="detail-status-select"
              className="text-xs font-medium text-slate-600"
            >
              Status:
            </label>
            <select
              id="detail-status-select"
              value={document.status}
              disabled={!canEdit && !canManageDisp}
              onChange={(e) =>
                handleStatusChange(e.target.value as DocumentStatus)
              }
              className={`px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-100 disabled:cursor-not-allowed ${getStatusTextClass(
                document.status,
              )}`}
            >
              <option value="Menunggu Disposisi">Menunggu Disposisi</option>
              <option value="Dalam Proses">Dalam Proses</option>
              <option value="Selesai">Selesai</option>
              <option value="Terarsip Permanen">Terarsip Permanen</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onPrintDisposition(document)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Disposisi</span>
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit(document)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Sunting</span>
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>
        </div>

        {/* Confirm Delete Prompt */}
        {confirmDelete && canDelete && (
          <div className="px-6 py-3.5 bg-red-50 border-b border-red-200 flex items-center justify-between gap-4">
            <p className="text-xs font-medium text-red-900">
              Hapus arsip <strong>{document.agendaNumber}</strong> secara permanen?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onDelete(document.id)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
              >
                Hapus Arsip
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Metadata Grid */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              Identitas & Penyimpanan Dokumen
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-sm border-t border-b border-slate-200 py-4">
              <div>
                <dt className="text-xs text-slate-500">Nomor Surat</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-slate-900 tabular-nums">
                  {document.letterNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Asal / Tujuan Surat</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {document.senderOrRecipient}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Tanggal Surat · Diterima/Arsip</dt>
                <dd className="mt-0.5 text-slate-800 tabular-nums">
                  {formatDateId(document.documentDate, true)} ·{' '}
                  {formatDateId(document.archivedDate, true)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Kode Klasifikasi & Tahun Ajaran</dt>
                <dd className="mt-0.5 text-slate-800 tabular-nums">
                  <span className="font-mono font-medium">
                    {document.classificationCode}
                  </span>{' '}
                  · TA {document.academicYear}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Unit Pengolah</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {document.unitPengolah}
                </dd>
                {UNIT_ROUTING_GUIDE[document.unitPengolah] && (
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {UNIT_ROUTING_GUIDE[document.unitPengolah]}
                  </p>
                )}
              </div>
              <div>
                <dt className="text-xs text-slate-500">Lokasi Penyimpanan Fisik (Hard File)</dt>
                <dd className="mt-0.5 font-medium text-slate-900 flex items-center gap-1.5">
                  <FolderArchive className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{document.physicalLocation}</span>
                </dd>
              </div>
              <div className="sm:col-span-2 bg-[#EEF5FD] border border-[#C6DAF5] rounded-lg px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#1E3A5F]">
                    Status Dual-Arsip (Hard File & Soft File):
                  </span>{' '}
                  Fisik disimpan di{' '}
                  <span className="font-medium text-slate-900">
                    {document.physicalLocation}
                  </span>
                  {' · '}Salinan digital (soft file){' '}
                  <span className="font-medium text-slate-900">
                    {document.attachments.length > 0
                      ? `${document.attachments.length} berkas (${
                          document.attachments.some((a) =>
                            a.id.endsWith('-scan'),
                          )
                            ? 'Hasil Scan Kamera/Fisik'
                            : 'PDF Arsip Digital'
                        })`
                      : 'PDF Arsip Resmi Siap Pratinjau'}
                  </span>
                </div>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Ringkasan Isi Dokumen</dt>
                <dd className="mt-1 text-sm text-slate-700 leading-relaxed">
                  {document.summary || 'Tidak ada ringkasan tambahan.'}
                </dd>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>Dicatat oleh: {document.createdBy}</span>
                <span className="tabular-nums">
                  Masa Retensi: {document.retentionYears} tahun (s.d. {retentionEndYear})
                </span>
              </div>
            </dl>
          </section>

          {/* Digital Attachments & Document Preview */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-500">
                  Dokumen & Lampiran Berkas Digital ({document.attachments.length})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pratinjau isi dokumen terlebih dahulu sebelum mengunduh salinan arsip
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPreviewDocument(document)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pratinjau Dokumen</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDownloadDocument(document)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF</span>
                </button>
                {canEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsScannerOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <ScanLine className="w-3.5 h-3.5" />
                      <span>Scan Surat Fisik</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-white border border-blue-200 hover:bg-blue-50 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Unggah Berkas</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
                        onChange={handleFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </>
                )}
              </div>
            </div>

            {uploadError && (
              <p className="mb-3 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-md">
                {uploadError}
              </p>
            )}

            {document.attachments.length === 0 ? (
              <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Lembar Arsip Digital PDF Tersedia
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Belum ada pindaian surat terpisah yang diunggah. Anda tetap dapat
                      mempratinjau dan mengunduh salinan PDF resmi dari arsip ini.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreviewDocument(document)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-900 bg-white border border-blue-200 rounded hover:bg-blue-50 whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pratinjau</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadDocument(document)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh</span>
                  </button>
                </div>
              </div>
            ) : (
              <ul className="border border-slate-200 rounded-lg divide-y divide-slate-200">
                {document.attachments.map((att) => (
                  <li
                    key={att.id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Paperclip className="w-4 h-4 text-blue-800 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {att.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatBytes(att.sizeBytes)} · Diunggah{' '}
                          {formatDateId(att.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPreviewDocument(document, att)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded transition-colors whitespace-nowrap"
                        title="Pratinjau berkas"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadDocument(document, att)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
                        title="Unduh berkas"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(att.id)}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                          title="Hapus lampiran"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Disposisi Section */}
          <section>
            <div className="flex items-center justify-between gap-4 mb-3">
              <h3 className="text-xs font-semibold text-slate-500">
                Riwayat Disposisi & Tindak Lanjut ({document.dispositions.length})
              </h3>
              {canManageDisp && (
                <button
                  type="button"
                  onClick={() => setShowDispForm(!showDispForm)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-md transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{showDispForm ? 'Tutup Form' : 'Tambah Disposisi'}</span>
                </button>
              )}
            </div>

            {showDispForm && canManageDisp && (
              <form
                onSubmit={handleAddDisposition}
                className="mb-5 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Dari Jabatan
                    </label>
                    <input
                      type="text"
                      value={dispFrom}
                      onChange={(e) => setDispFrom(e.target.value)}
                      required
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Diteruskan Kepada Unit
                    </label>
                    <select
                      value={dispTo}
                      onChange={(e) => setDispTo(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    >
                      {UNIT_PENGOLAH_OPTIONS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Instruksi Disposisi
                    </label>
                    <select
                      value={dispInstruction}
                      onChange={(e) => setDispInstruction(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    >
                      {DISPOSITION_INSTRUCTIONS.map((inst) => (
                        <option key={inst} value={inst}>
                          {inst}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Batas Waktu (Opsional)
                    </label>
                    <input
                      type="date"
                      value={dispDeadline}
                      onChange={(e) => setDispDeadline(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Catatan Pimpinan / Tata Usaha
                  </label>
                  <textarea
                    rows={2}
                    value={dispNotes}
                    onChange={(e) => setDispNotes(e.target.value)}
                    placeholder="Tambahkan arahan spesifik untuk unit pengolah..."
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDispForm(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-md"
                  >
                    Simpan Disposisi
                  </button>
                </div>
              </form>
            )}

            {document.dispositions.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 border-t border-slate-200">
                Belum ada catatan disposisi untuk dokumen ini.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border-t border-slate-200">
                {document.dispositions.map((disp) => (
                  <li key={disp.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span className="tabular-nums">{formatDateId(disp.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-800">
                          {disp.fromRole}
                        </span>
                        <span aria-hidden="true">-&gt;</span>
                        <span className="font-semibold text-blue-900">
                          {disp.toUnit}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">
                        {disp.instruction}
                      </p>
                      {disp.notes && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {disp.notes}
                        </p>
                      )}
                      {disp.deadline && (
                        <p className="text-xs text-amber-700 tabular-nums">
                          Target selesai: {formatDateId(disp.deadline)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {canManageDisp ? (
                        <button
                          type="button"
                          onClick={() => handleToggleDispositionComplete(disp.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border whitespace-nowrap transition-colors ${
                            disp.completed
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {disp.completed ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Selesai</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              <span>Tandai Selesai</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-medium whitespace-nowrap ${
                            disp.completed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {disp.completed ? 'Selesai' : 'Berjalan'}
                        </span>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const lines = [
                              `[DISPOSISI ARSIPTU · SMK NEGERI 8 PADJAJARAN]`,
                              `No. Agenda: ${document.agendaNumber} (${document.letterNumber})`,
                              `Perihal: ${document.subject}`,
                              `Unit Tujuan: ${disp.toUnit}`,
                              `Instruksi: ${disp.instruction}`,
                              disp.deadline
                                ? `Batas Waktu: ${formatDateId(disp.deadline)}`
                                : '',
                              disp.notes ? `Catatan: ${disp.notes}` : '',
                            ]
                              .filter(Boolean)
                              .join('\n');
                            try {
                              await navigator.clipboard.writeText(lines);
                              onNotify?.(
                                `Info disposisi untuk ${disp.toUnit} disalin ke papan klip.`,
                              );
                            } catch {
                              onNotify?.('Tidak dapat menyalin otomatis di browser ini.');
                            }
                          }}
                          title="Salin info koordinasi untuk WhatsApp/pesan"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Salin Info</span>
                        </button>
                        <a
                          href={`mailto:?subject=${encodeURIComponent(
                            `[Disposisi ${document.agendaNumber}] ${document.subject}`,
                          )}&body=${encodeURIComponent(
                            `Yth. Unit ${disp.toUnit},\n\nMohon tindak lanjut disposisi surat berikut:\n- Nomor Agenda: ${document.agendaNumber}\n- Nomor Surat: ${document.letterNumber}\n- Perihal: ${document.subject}\n- Instruksi: ${disp.instruction}${
                              disp.deadline
                                ? `\n- Batas Waktu: ${formatDateId(disp.deadline)}`
                                : ''
                            }${
                              disp.notes ? `\n- Catatan: ${disp.notes}` : ''
                            }\n\nSalam,\nTata Usaha SMK Negeri 8 Padjajaran`,
                          )}`}
                          title="Kirim pengingat lewat aplikasi email"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded whitespace-nowrap"
                        >
                          <Mail className="w-3 h-3" />
                          <span>Email</span>
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>

      {canEdit && (
        <DocumentScannerModal
          isOpen={isScannerOpen}
          actorUid={currentUser.uid}
          onClose={() => setIsScannerOpen(false)}
          onScannedAttachment={(att) => {
            onUpdateDocument({
              ...document,
              attachments: [...document.attachments, att],
              updatedAt: new Date().toISOString(),
            });
            onNotify?.(`Hasil scan "${att.name}" dilampirkan ke arsip.`);
          }}
        />
      )}
    </div>
  );
}
