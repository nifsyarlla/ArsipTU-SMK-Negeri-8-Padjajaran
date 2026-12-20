import {
  Download,
  Eye,
  Paperclip,
  ScanLine,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  CATEGORY_LABELS,
  UNIT_PENGOLAH_OPTIONS,
  UNIT_ROUTING_GUIDE,
} from '../constants/archiveData';
import {
  ArchiveDocument,
  ClassificationCode,
  DocumentAttachment,
  DocumentCategory,
  DocumentStatus,
  DocumentUrgency,
  InstitutionSettings,
} from '../types/archive';
import {
  getAttachmentCloud,
  uploadAttachmentCloud,
} from '../utils/firestoreService';
import { formatBytes, generateNextAgendaNumber } from '../utils/formatters';
import {
  buildOfficialArchivePdfDataUrl,
  triggerDataUrlDownload,
} from '../utils/pdfGenerator';
import type { PreviewTarget } from './DocumentPreviewModal';
import { DocumentScannerModal } from './DocumentScannerModal';

interface DocumentFormModalProps {
  isOpen: boolean;
  editingDocument: ArchiveDocument | null;
  defaultCategory?: DocumentCategory;
  existingDocuments: ArchiveDocument[];
  classifications: ClassificationCode[];
  settings: InstitutionSettings;
  defaultOperatorName: string;
  actorUid: string;
  onClose: () => void;
  onSave: (doc: ArchiveDocument, isEdit: boolean) => void;
  onPreviewTarget?: (target: PreviewTarget) => void;
}

export function DocumentFormModal({
  isOpen,
  editingDocument,
  defaultCategory = 'surat_masuk',
  existingDocuments,
  classifications,
  settings,
  defaultOperatorName,
  actorUid,
  onClose,
  onSave,
  onPreviewTarget,
}: DocumentFormModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [agendaNumber, setAgendaNumber] = useState('');
  const [letterNumber, setLetterNumber] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('surat_masuk');
  const [classificationCode, setClassificationCode] = useState('421');
  const [subject, setSubject] = useState('');
  const [senderOrRecipient, setSenderOrRecipient] = useState('');
  const [documentDate, setDocumentDate] = useState(today);
  const [archivedDate, setArchivedDate] = useState(today);
  const [academicYear, setAcademicYear] = useState('2026/2027');
  const [urgency, setUrgency] = useState<DocumentUrgency>('Biasa');
  const [status, setStatus] = useState<DocumentStatus>('Menunggu Disposisi');
  const [physicalLocation, setPhysicalLocation] = useState('Lemari A · Rak 1 · Map Odner 01');
  const [unitPengolah, setUnitPengolah] = useState(UNIT_PENGOLAH_OPTIONS[0]);
  const [summary, setSummary] = useState('');
  const [retentionYears, setRetentionYears] = useState(5);
  const [createdBy, setCreatedBy] = useState(defaultOperatorName);
  const [attachments, setAttachments] = useState<DocumentAttachment[]>([]);
  const [localDataUrls, setLocalDataUrls] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setLocalDataUrls({});
    if (editingDocument) {
      setAgendaNumber(editingDocument.agendaNumber);
      setLetterNumber(editingDocument.letterNumber);
      setCategory(editingDocument.category);
      setClassificationCode(editingDocument.classificationCode);
      setSubject(editingDocument.subject);
      setSenderOrRecipient(editingDocument.senderOrRecipient);
      setDocumentDate(editingDocument.documentDate);
      setArchivedDate(editingDocument.archivedDate);
      setAcademicYear(editingDocument.academicYear);
      setUrgency(editingDocument.urgency);
      setStatus(editingDocument.status);
      setPhysicalLocation(editingDocument.physicalLocation);
      setUnitPengolah(editingDocument.unitPengolah);
      setSummary(editingDocument.summary);
      setRetentionYears(editingDocument.retentionYears);
      setCreatedBy(editingDocument.createdBy);
      setAttachments(editingDocument.attachments);
    } else {
      const defaultCode = classifications[0]?.code || '421';
      const defaultRet =
        (classifications[0]?.activeYears || 2) +
        (classifications[0]?.inactiveYears || 3);
      setAgendaNumber(generateNextAgendaNumber(existingDocuments));
      setLetterNumber('');
      setCategory(defaultCategory);
      setClassificationCode(defaultCode);
      setSubject('');
      setSenderOrRecipient('');
      setDocumentDate(today);
      setArchivedDate(today);
      setAcademicYear('2026/2027');
      setUrgency('Biasa');
      setStatus(defaultCategory === 'surat_keluar' ? 'Selesai' : 'Menunggu Disposisi');
      setPhysicalLocation('Lemari A · Rak 1 · Map Odner 01');
      setUnitPengolah(UNIT_PENGOLAH_OPTIONS[0]);
      setSummary('');
      setRetentionYears(defaultRet);
      setCreatedBy(defaultOperatorName);
      setAttachments([]);
    }
  }, [isOpen, editingDocument, defaultCategory, defaultOperatorName]);

  if (!isOpen) return null;

  const handleClassificationChange = (code: string) => {
    setClassificationCode(code);
    const found = classifications.find((c) => c.code === code);
    if (found && !editingDocument) {
      setRetentionYears(found.activeYears + found.inactiveYears);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const added: DocumentAttachment[] = [];
    const newDataMap: Record<string, string> = {};
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 700 * 1024) {
        setFormError(
          `Ukuran berkas "${file.name}" melebihi batas 700 KB untuk penyimpanan dokumen cloud.`,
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
        const id = `att-${Date.now()}-${i}`;
        await uploadAttachmentCloud({
          id,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl,
          actorUid,
        });
        newDataMap[id] = dataUrl;
        added.push({
          id,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          uploadedAt: today,
        });
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : 'Gagal mengunggah berkas.',
        );
      }
    }
    setLocalDataUrls((prev) => ({ ...prev, ...newDataMap }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const buildDraftDocument = (): ArchiveDocument => ({
    id: editingDocument?.id || 'draft',
    agendaNumber: agendaNumber.trim() || 'AGD/DRAFT',
    letterNumber: letterNumber.trim() || '-',
    category,
    classificationCode,
    subject: subject.trim() || 'Dokumen Arsip',
    senderOrRecipient: senderOrRecipient.trim() || '-',
    documentDate,
    archivedDate,
    academicYear,
    urgency,
    status,
    physicalLocation,
    unitPengolah,
    summary,
    retentionYears,
    dispositions: editingDocument?.dispositions || [],
    attachments,
    createdBy,
    updatedAt: new Date().toISOString(),
  });

  const resolveAttachmentDataUrl = async (
    att: DocumentAttachment,
  ): Promise<{ dataUrl: string; isGenerated: boolean }> => {
    if (localDataUrls[att.id]) {
      return { dataUrl: localDataUrls[att.id], isGenerated: false };
    }
    if (!att.id.startsWith('att-seed-')) {
      try {
        const cloudUrl = await getAttachmentCloud(att.id);
        if (cloudUrl) return { dataUrl: cloudUrl, isGenerated: false };
      } catch {
        // ignore and fall back to official PDF
      }
    }
    return {
      dataUrl: buildOfficialArchivePdfDataUrl(buildDraftDocument(), settings),
      isGenerated: true,
    };
  };

  const handlePreviewAttachment = async (att: DocumentAttachment) => {
    if (!onPreviewTarget) return;
    const { dataUrl, isGenerated } = await resolveAttachmentDataUrl(att);
    onPreviewTarget({
      name: att.name,
      mimeType: att.mimeType,
      sizeBytes: att.sizeBytes,
      uploadedAt: att.uploadedAt,
      dataUrl,
      subtitle: agendaNumber || undefined,
      archiveDoc: buildDraftDocument(),
      institutionSettings: settings,
      isGeneratedOfficial: isGenerated,
    });
  };

  const handleDownloadAttachment = async (att: DocumentAttachment) => {
    const { dataUrl } = await resolveAttachmentDataUrl(att);
    triggerDataUrlDownload(dataUrl, att.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!letterNumber.trim() || !subject.trim() || !senderOrRecipient.trim()) {
      setFormError('Nomor surat, perihal, dan asal/tujuan surat wajib diisi.');
      return;
    }

    const doc: ArchiveDocument = {
      id: editingDocument ? editingDocument.id : `doc-${Date.now()}`,
      agendaNumber: agendaNumber.trim(),
      letterNumber: letterNumber.trim(),
      category,
      classificationCode,
      subject: subject.trim(),
      senderOrRecipient: senderOrRecipient.trim(),
      documentDate,
      archivedDate,
      academicYear: academicYear.trim() || '2026/2027',
      urgency,
      status,
      physicalLocation: physicalLocation.trim() || 'Belum ditentukan',
      unitPengolah,
      summary: summary.trim(),
      retentionYears: Math.max(1, Number(retentionYears) || 5),
      dispositions: editingDocument ? editingDocument.dispositions : [],
      attachments,
      createdBy: createdBy.trim() || defaultOperatorName,
      updatedAt: new Date().toISOString(),
    };

    onSave(doc, Boolean(editingDocument));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div
        className="fixed inset-0 bg-slate-900/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-modal-title"
        className="relative z-10 w-full max-w-3xl bg-white rounded-lg border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2
              id="doc-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {editingDocument
                ? 'Sunting Catatan Arsip Dokumen'
                : 'Registrasi Arsip Dokumen Baru'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lengkapi identitas surat, kode klasifikasi, dan lokasi penyimpanan fisik
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela formulir"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {formError && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-md">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Agenda
              </label>
              <input
                type="text"
                value={agendaNumber}
                onChange={(e) => setAgendaNumber(e.target.value)}
                required
                className="w-full px-3 py-2 font-mono text-sm bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Surat / Dokumen *
              </label>
              <input
                type="text"
                value={letterNumber}
                onChange={(e) => setLetterNumber(e.target.value)}
                placeholder="Contoh: 421.3/1184/DISDIK/2026"
                required
                className="w-full px-3 py-2 font-mono text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jenis Arsip
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Klasifikasi (JRA)
              </label>
              <select
                value={classificationCode}
                onChange={(e) => handleClassificationChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              >
                {classifications.map((cls) => (
                  <option key={cls.code} value={cls.code}>
                    {cls.code} — {cls.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Perihal / Judul Dokumen *
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Tuliskan perihal surat atau judul SK secara jelas..."
              required
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {category === 'surat_keluar'
                  ? 'Tujuan Surat / Penerima *'
                  : 'Asal Surat / Instansi Pengirim *'}
              </label>
              <input
                type="text"
                value={senderOrRecipient}
                onChange={(e) => setSenderOrRecipient(e.target.value)}
                placeholder="Contoh: Dinas Pendidikan Provinsi / BKD"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit Pengolah Internal
              </label>
              <select
                value={unitPengolah}
                onChange={(e) => setUnitPengolah(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              >
                {UNIT_PENGOLAH_OPTIONS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
              {UNIT_ROUTING_GUIDE[unitPengolah] && (
                <p className="mt-1.5 text-[11px] text-slate-600 leading-snug">
                  Cakupan unit: {UNIT_ROUTING_GUIDE[unitPengolah]}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Surat
              </label>
              <input
                type="date"
                value={documentDate}
                onChange={(e) => setDocumentDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Arsip
              </label>
              <input
                type="date"
                value={archivedDate}
                onChange={(e) => setArchivedDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sifat Surat
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as DocumentUrgency)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              >
                <option value="Biasa">Biasa</option>
                <option value="Penting">Penting</option>
                <option value="Segera">Segera</option>
                <option value="Rahasia">Rahasia</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status Arsip
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              >
                <option value="Menunggu Disposisi">Menunggu Disposisi</option>
                <option value="Dalam Proses">Dalam Proses</option>
                <option value="Selesai">Selesai</option>
                <option value="Terarsip Permanen">Terarsip Permanen</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lokasi Penyimpanan Fisik (Lemari / Rak / Odner)
              </label>
              <input
                type="text"
                value={physicalLocation}
                onChange={(e) => setPhysicalLocation(e.target.value)}
                placeholder="Contoh: Lemari A · Rak 2 · Map Odner 04"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tahun Ajaran
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full px-3 py-2 font-mono text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Petugas Pencatat
              </label>
              <input
                type="text"
                value={createdBy}
                onChange={(e) => setCreatedBy(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Masa Retensi (Tahun)
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={retentionYears}
                onChange={(e) => setRetentionYears(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ringkasan Isi / Catatan Arsip
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ringkasan pokok isi surat, lampiran penting, atau catatan tindak lanjut..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-medium text-slate-700">
                Lampiran Pindaian Digital (PDF / Gambar / Dokumen)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md transition-colors"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Scan Surat Fisik</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih Berkas</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
            {attachments.length > 0 && (
              <ul className="border border-slate-200 rounded-md divide-y divide-slate-200">
                {attachments.map((att) => (
                  <li
                    key={att.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-medium text-slate-800">
                        {att.name}
                      </span>
                      <span className="text-slate-400 tabular-nums shrink-0">
                        ({formatBytes(att.sizeBytes)})
                      </span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {onPreviewTarget && (
                        <button
                          type="button"
                          onClick={() => handlePreviewAttachment(att)}
                          title="Pratinjau berkas"
                          className="text-blue-900 hover:bg-blue-50 p-1 rounded"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(att)}
                        title="Unduh berkas"
                        className="text-slate-600 hover:text-blue-900 hover:bg-slate-100 p-1 rounded"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) =>
                            prev.filter((item) => item.id !== att.id),
                          )
                        }
                        title="Hapus lampiran"
                        className="text-slate-400 hover:text-red-700 p-1 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] transition-colors"
            >
              {editingDocument ? 'Simpan Perubahan' : 'Simpan ke Arsip'}
            </button>
          </div>
        </form>
      </div>
      <DocumentScannerModal
        isOpen={isScannerOpen}
        actorUid={actorUid}
        onClose={() => setIsScannerOpen(false)}
        onScannedAttachment={(att, dataUrl) => {
          setLocalDataUrls((prev) => ({ ...prev, [att.id]: dataUrl }));
          setAttachments((prev) => [...prev, att]);
        }}
      />
    </div>
  );
}
