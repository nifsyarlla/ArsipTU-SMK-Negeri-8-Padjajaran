import {
  Code2,
  Download,
  FileText,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ArchiveDocument, InstitutionSettings } from '../types/archive';
import { formatBytes, formatDateId } from '../utils/formatters';
import {
  buildOfficialArchiveHtml,
  buildOfficialHtmlFilename,
  triggerHtmlDownload,
} from '../utils/htmlDocumentGenerator';
import { dataUrlToBlob, triggerDataUrlDownload } from '../utils/pdfGenerator';
import { OfficialDocumentHtmlView } from './OfficialDocumentHtmlView';

export interface PreviewTarget {
  name: string;
  mimeType: string;
  sizeBytes?: number;
  uploadedAt?: string;
  dataUrl: string;
  subtitle?: string;
  archiveDoc?: ArchiveDocument;
  institutionSettings?: InstitutionSettings;
  isGeneratedOfficial?: boolean;
}

interface DocumentPreviewModalProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

export function DocumentPreviewModal({
  target,
  onClose,
}: DocumentPreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [imageZoom, setImageZoom] = useState(100);
  const [viewMode, setViewMode] = useState<'html' | 'pdf'>('html');

  const supportsHtmlView = Boolean(
    target?.isGeneratedOfficial &&
      target?.archiveDoc &&
      target?.institutionSettings,
  );

  useEffect(() => {
    setImageZoom(100);
    setTextContent(null);
    setViewMode(
      target?.isGeneratedOfficial &&
        target?.archiveDoc &&
        target?.institutionSettings
        ? 'html'
        : 'pdf',
    );
    if (!target?.dataUrl) {
      setBlobUrl(null);
      return;
    }

    const blob = dataUrlToBlob(target.dataUrl);
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);

    if (
      target.mimeType.startsWith('text/') ||
      target.mimeType === 'application/json'
    ) {
      blob
        .text()
        .then((txt) => setTextContent(txt))
        .catch(() => setTextContent(null));
    }

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [target]);

  if (!target) return null;

  const isImage = target.mimeType.startsWith('image/');
  const isPdf = target.mimeType === 'application/pdf';
  const isText =
    target.mimeType.startsWith('text/') ||
    target.mimeType === 'application/json';

  const handleDownloadHtml = () => {
    if (!target.archiveDoc || !target.institutionSettings) return;
    const html = buildOfficialArchiveHtml(
      target.archiveDoc,
      target.institutionSettings,
    );
    triggerHtmlDownload(html, buildOfficialHtmlFilename(target.archiveDoc));
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 no-print">
      <div
        className="fixed inset-0 bg-slate-900/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
        className="relative z-10 w-full max-w-5xl h-[88vh] bg-white rounded-lg border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Toolbar */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-blue-900 shrink-0" />
            <div className="min-w-0">
              <h2
                id="preview-modal-title"
                className="font-display text-sm font-bold text-slate-900 truncate"
              >
                {target.name}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums truncate">
                {target.subtitle ? `${target.subtitle} · ` : ''}
                {supportsHtmlView && viewMode === 'html'
                  ? 'Pratinjau Surat Resmi (HTML)'
                  : target.mimeType}
                {typeof target.sizeBytes === 'number'
                  ? ` · ${formatBytes(target.sizeBytes)}`
                  : ''}
                {target.uploadedAt
                  ? ` · Diarsipkan ${formatDateId(target.uploadedAt)}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {supportsHtmlView && (
              <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => setViewMode('html')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                    viewMode === 'html'
                      ? 'bg-[#1E3A5F] text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Surat HTML
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('pdf')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                    viewMode === 'pdf'
                      ? 'bg-[#1E3A5F] text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  File PDF
                </button>
              </div>
            )}

            {isImage && (
              <div className="inline-flex items-center border border-slate-300 rounded-md bg-white">
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.max(50, z - 25))}
                  aria-label="Perkecil gambar"
                  className="p-1.5 text-slate-600 hover:text-slate-900"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
                  {imageZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.min(200, z + 25))}
                  aria-label="Perbesar gambar"
                  className="p-1.5 text-slate-600 hover:text-slate-900"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            )}

            {target.archiveDoc && target.institutionSettings && (
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A5F] bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Unduh HTML</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => triggerDataUrlDownload(target.dataUrl, target.name)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau dokumen"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview Viewport */}
        <div className="flex-1 bg-slate-100 overflow-auto flex items-start justify-center p-4">
          {supportsHtmlView &&
          viewMode === 'html' &&
          target.archiveDoc &&
          target.institutionSettings ? (
            <OfficialDocumentHtmlView
              docItem={target.archiveDoc}
              settings={target.institutionSettings}
            />
          ) : isImage && blobUrl ? (
            <div className="max-w-full max-h-full overflow-auto flex items-center justify-center m-auto">
              <img
                src={blobUrl}
                alt={target.name}
                referrerPolicy="no-referrer"
                style={{ width: `${imageZoom}%`, maxWidth: 'none' }}
                className="rounded border border-slate-300 bg-white shadow-sm object-contain"
              />
            </div>
          ) : isPdf && blobUrl ? (
            <div className="w-full h-full flex flex-col gap-2">
              <iframe
                src={blobUrl}
                title={`Pratinjau ${target.name}`}
                className="w-full flex-1 rounded border border-slate-300 bg-white"
              />
              <p className="text-[11px] text-slate-500 text-center">
                Jika pratinjau PDF tidak tampil penuh di browser perangkat Anda,
                gunakan tab <strong>Surat HTML</strong> atau klik tombol{' '}
                <strong>Unduh PDF / HTML</strong> di kanan atas.
              </p>
            </div>
          ) : isText && textContent !== null ? (
            <pre className="w-full h-full overflow-auto bg-white border border-slate-300 rounded p-5 text-xs font-mono text-slate-800 whitespace-pre-wrap">
              {textContent}
            </pre>
          ) : (
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 text-center space-y-4 m-auto">
              <FileText className="w-10 h-10 text-blue-900 mx-auto" />
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Berkas Siap Diunduh
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Format berkas <span className="font-mono">{target.name}</span>{' '}
                  ({target.mimeType}) tidak mendukung pratinjau langsung di
                  browser. Silakan unduh berkas untuk membukanya.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerDataUrlDownload(target.dataUrl, target.name)
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800"
              >
                <Download className="w-4 h-4" />
                <span>Unduh {target.name}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
