import {
  Camera,
  Check,
  FileCheck2,
  ImagePlus,
  RefreshCw,
  RotateCw,
  ScanLine,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DocumentAttachment } from '../types/archive';
import { uploadAttachmentCloud } from '../utils/firestoreService';
import { formatBytes } from '../utils/formatters';
import { buildScannedImagePdfDataUrl, dataUrlToBlob } from '../utils/pdfGenerator';

interface DocumentScannerModalProps {
  isOpen: boolean;
  actorUid: string;
  onClose: () => void;
  onScannedAttachment: (att: DocumentAttachment, dataUrl: string) => void;
}

type ScanFilterMode = 'document' | 'color';

export function DocumentScannerModal({
  isOpen,
  actorUid,
  onClose,
  onScannedAttachment,
}: DocumentScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraStatus, setCameraStatus] = useState<
    'initializing' | 'ready' | 'unavailable'
  >('initializing');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [rotation, setRotation] = useState<number>(0);
  const [filterMode, setFilterMode] = useState<ScanFilterMode>('document');
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string | null>(
    null,
  );
  const [processedDims, setProcessedDims] = useState<{
    w: number;
    h: number;
  }>({ w: 800, h: 1100 });
  const [fileName, setFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setCameraStatus('initializing');
    setCameraError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraStatus('unavailable');
      setCameraError(
        'Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Ambil Foto / Unggah Gambar di bawah.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraStatus('ready');
    } catch {
      setCameraStatus('unavailable');
      setCameraError(
        'Kamera belum tersedia atau izin kamera belum diberikan. Anda tetap dapat memindai dengan tombol Ambil Foto / Pilih Gambar.',
      );
    }
  }, [stopStream]);

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      return;
    }
    const stamp = new Date()
      .toISOString()
      .replace(/[-:T]/g, '')
      .slice(0, 12);
    setFileName(`scan-surat-${stamp}.pdf`);
    setRawImageUrl(null);
    setProcessedPreviewUrl(null);
    setRotation(0);
    setFilterMode('document');
    setSaveError(null);
    startCamera();

    return () => {
      stopStream();
    };
  }, [isOpen, startCamera, stopStream]);

  // Process raw captured photo whenever rotation or filterMode changes
  useEffect(() => {
    if (!rawImageUrl) return;
    let cancelled = false;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const rotated = rotation % 180 !== 0;
      const srcW = rotated ? img.height : img.width;
      const srcH = rotated ? img.width : img.height;

      const maxDim = 1120;
      const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const outW = Math.max(200, Math.round(srcW * scale));
      const outH = Math.max(200, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      const drawW = rotated ? outH : outW;
      const drawH = rotated ? outW : outH;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      if (filterMode === 'document') {
        const imgData = ctx.getImageData(0, 0, outW, outH);
        const data = imgData.data;
        // High-contrast crisp paper & ink filter
        for (let i = 0; i < data.length; i += 4) {
          const luma =
            0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          // Stretch contrast around paper threshold so background brightens cleanly
          const contrasted = Math.max(
            0,
            Math.min(255, Math.round((luma - 122) * 1.65 + 150)),
          );
          data[i] = contrasted;
          data[i + 1] = contrasted;
          data[i + 2] = contrasted;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const previewJpeg = canvas.toDataURL('image/jpeg', 0.8);
      setProcessedDims({ w: outW, h: outH });
      setProcessedPreviewUrl(previewJpeg);
    };
    img.src = rawImageUrl;

    return () => {
      cancelled = true;
    };
  }, [rawImageUrl, rotation, filterMode]);

  if (!isOpen) return null;

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const captured = canvas.toDataURL('image/jpeg', 0.9);
    stopStream();
    setRotation(0);
    setRawImageUrl(captured);
  };

  const handlePickPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      stopStream();
      setRotation(0);
      setRawImageUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRetake = () => {
    setRawImageUrl(null);
    setProcessedPreviewUrl(null);
    setSaveError(null);
    startCamera();
  };

  const handleSaveScanAsPdf = async () => {
    if (!processedPreviewUrl) return;
    setSaving(true);
    setSaveError(null);

    try {
      // Ensure resulting PDF fits comfortably under Firestore's 700 KB limit
      let chosenJpeg = processedPreviewUrl;
      let pdfDataUrl = buildScannedImagePdfDataUrl(
        chosenJpeg,
        processedDims.w,
        processedDims.h,
      );
      let pdfBlob = dataUrlToBlob(pdfDataUrl);

      if (pdfBlob.size > 660 * 1024) {
        // Re-compress at lower dimensions/quality
        const img = await new Promise<HTMLImageElement>((resolve) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.src = processedPreviewUrl;
        });
        const scaleDown = 0.72;
        const w = Math.max(240, Math.round(processedDims.w * scaleDown));
        const h = Math.max(240, Math.round(processedDims.h * scaleDown));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          chosenJpeg = c.toDataURL('image/jpeg', 0.68);
          pdfDataUrl = buildScannedImagePdfDataUrl(chosenJpeg, w, h);
          pdfBlob = dataUrlToBlob(pdfDataUrl);
        }
      }

      if (pdfBlob.size > 720 * 1024) {
        throw new Error(
          'Ukuran hasil scan masih terlalu besar. Coba potret ulang sedikit lebih jauh atau gunakan Mode Scan Dokumen.',
        );
      }

      const cleanName = (fileName.trim() || 'scan-surat.pdf').endsWith('.pdf')
        ? fileName.trim() || 'scan-surat.pdf'
        : `${fileName.trim()}.pdf`;

      const attId = `att-${Date.now()}-scan`;
      await uploadAttachmentCloud({
        id: attId,
        name: cleanName,
        mimeType: 'application/pdf',
        sizeBytes: pdfBlob.size,
        dataUrl: pdfDataUrl,
        actorUid,
      });

      const att: DocumentAttachment = {
        id: attId,
        name: cleanName,
        mimeType: 'application/pdf',
        sizeBytes: pdfBlob.size,
        uploadedAt: new Date().toISOString().slice(0, 10),
      };

      onScannedAttachment(att, pdfDataUrl);
      onClose();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil pindaian.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 no-print">
      <div
        className="fixed inset-0 bg-slate-950/70"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scanner-modal-title"
        className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#10233D] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ScanLine className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2
                id="scanner-modal-title"
                className="font-display text-base font-bold truncate"
              >
                Pindai Surat Fisik Langsung (Scan ke PDF)
              </h2>
              <p className="text-xs text-blue-200 truncate">
                Potret dokumen kertas via kamera atau unggah foto untuk dikonversi otomatis ke PDF
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai dokumen"
            className="p-1.5 text-blue-200 hover:text-white rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
          {saveError && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-lg">
              {saveError}
            </div>
          )}

          {!rawImageUrl ? (
            <div className="space-y-4">
              {/* Live Camera Viewport */}
              <div className="relative bg-slate-900 rounded-xl overflow-hidden border border-slate-800 aspect-[4/3] flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraStatus === 'ready' ? 'block' : 'hidden'
                  }`}
                />

                {cameraStatus === 'ready' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 border-2 border-dashed border-amber-300/70 rounded-lg"
                  />
                )}

                {cameraStatus === 'initializing' && (
                  <div className="text-center text-slate-300 space-y-2 p-6">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-300" />
                    <p className="text-xs font-medium">
                      Menyiapkan kamera perangkat...
                    </p>
                  </div>
                )}

                {cameraStatus === 'unavailable' && (
                  <div className="text-center text-slate-200 space-y-3 p-6 max-w-md">
                    <Camera className="w-9 h-9 mx-auto text-blue-300" />
                    <p className="text-xs leading-relaxed text-slate-300">
                      {cameraError}
                    </p>
                  </div>
                )}
              </div>

              {/* Capture Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1E3A5F] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  <span>Ambil Foto HP / Pilih Gambar Surat</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePickPhotoFile}
                    className="sr-only"
                  />
                </label>

                {cameraStatus === 'ready' && (
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D]"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ambil Foto Surat Sekarang</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Filter & Rotation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFilterMode('document')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      filterMode === 'document'
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mode Scan Dokumen (Tajam)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('color')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      filterMode === 'color'
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Warna Asli (Stempel)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Putar 90°</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Potret Ulang</span>
                  </button>
                </div>
              </div>

              {/* Processed Preview */}
              <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-4 flex items-center justify-center max-h-[360px] overflow-hidden">
                {processedPreviewUrl ? (
                  <img
                    src={processedPreviewUrl}
                    alt="Pratinjau hasil scan dokumen"
                    className="max-h-[320px] w-auto object-contain rounded shadow-md bg-white"
                  />
                ) : (
                  <p className="text-xs text-slate-600 py-12">
                    Memproses hasil pindaian...
                  </p>
                )}
              </div>

              {/* Filename + Output Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-white p-3.5 rounded-xl border border-slate-200">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Berkas PDF Hasil Scan
                  </label>
                  <input
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A5F]"
                  />
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-1.5 pb-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="tabular-nums">
                    Format PDF A4 ·{' '}
                    {processedPreviewUrl
                      ? `~${formatBytes(
                          dataUrlToBlob(processedPreviewUrl).size,
                        )}`
                      : '-'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Batal
          </button>
          {rawImageUrl && (
            <button
              type="button"
              disabled={saving || !processedPreviewUrl}
              onClick={handleSaveScanAsPdf}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>
                {saving
                  ? 'Mengunggah PDF Scan...'
                  : 'Simpan Hasil Scan ke Arsip (PDF)'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
