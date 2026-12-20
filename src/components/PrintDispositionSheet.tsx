import { Printer, X } from 'lucide-react';
import { CATEGORY_LABELS, UNIT_PENGOLAH_OPTIONS } from '../constants/archiveData';
import { ArchiveDocument, InstitutionSettings } from '../types/archive';
import { formatDateId } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

interface PrintDispositionSheetProps {
  document: ArchiveDocument | null;
  settings: InstitutionSettings;
  onClose: () => void;
}

export function PrintDispositionSheet({
  document,
  settings,
  onClose,
}: PrintDispositionSheetProps) {
  if (!document) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 overflow-y-auto p-4 sm:p-8 print:p-0 print:bg-white print:static">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-2xl border border-slate-200 print:shadow-none print:border-none print:max-w-none">
        {/* Screen-only toolbar */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between no-print rounded-t-lg">
          <span className="text-xs font-semibold text-slate-700">
            Pratinjau Cetak Lembar Disposisi Resmi
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#172E4D]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Lembar Disposisi</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Content */}
        <div className="p-8 sm:p-10 text-slate-950 space-y-6">
          {/* Kop Surat Resmi Sekolah */}
          <div className="pb-1">
            <div className="flex items-center gap-4 pb-3">
              <div className="shrink-0">
                <BrandLogo size="md" />
              </div>
              <div className="flex-1 text-center leading-tight">
                <p className="text-[11px] font-semibold tracking-wider text-slate-800 uppercase">
                  Pemerintah Daerah Provinsi Jawa Barat
                </p>
                <p className="text-xs font-bold tracking-wider text-slate-900 uppercase mt-0.5">
                  Dinas Pendidikan · Cabang Dinas Pendidikan Wilayah IV
                </p>
                <h1 className="font-display text-xl font-extrabold tracking-tight text-slate-950 uppercase mt-1">
                  {settings.schoolName}
                </h1>
                <p className="text-[11px] text-slate-700 mt-1">
                  {settings.address} · Telp. {settings.phone}
                </p>
                <p className="text-[11px] text-slate-700">
                  Email: {settings.email} · NPSN: {settings.npsn}
                </p>
              </div>
              <div className="w-14 shrink-0 hidden sm:block" aria-hidden="true" />
            </div>
            <div className="border-b-[3px] border-slate-950" />
            <div className="border-b border-slate-950 mt-[2px]" />
          </div>

          <div className="text-center">
            <h2 className="font-display text-base font-bold underline underline-offset-4">
              LEMBAR DISPOSISI SURAT
            </h2>
          </div>

          {/* Metadata Table */}
          <table className="w-full border-collapse border border-slate-800 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-800 px-3 py-2 w-1/2">
                  <span className="text-slate-600 block">Surat Dari / Tujuan:</span>
                  <strong className="text-sm text-slate-950">
                    {document.senderOrRecipient}
                  </strong>
                </td>
                <td className="border border-slate-800 px-3 py-2 w-1/2">
                  <span className="text-slate-600 block">Diterima / Diarsip Tanggal:</span>
                  <strong className="text-sm tabular-nums text-slate-950">
                    {formatDateId(document.archivedDate, true)}
                  </strong>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-3 py-2">
                  <span className="text-slate-600 block">Nomor Surat:</span>
                  <strong className="font-mono text-xs tabular-nums">
                    {document.letterNumber}
                  </strong>
                </td>
                <td className="border border-slate-800 px-3 py-2">
                  <span className="text-slate-600 block">Nomor Agenda:</span>
                  <strong className="font-mono text-xs tabular-nums">
                    {document.agendaNumber}
                  </strong>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-3 py-2">
                  <span className="text-slate-600 block">Tanggal Surat:</span>
                  <span className="tabular-nums font-medium">
                    {formatDateId(document.documentDate, true)}
                  </span>
                </td>
                <td className="border border-slate-800 px-3 py-2">
                  <span className="text-slate-600 block">
                    Sifat · Klasifikasi · Jenis:
                  </span>
                  <span className="font-medium">
                    {document.urgency} · Kode {document.classificationCode} ·{' '}
                    {CATEGORY_LABELS[document.category]}
                  </span>
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="border border-slate-800 px-3 py-2.5">
                  <span className="text-slate-600 block">Perihal:</span>
                  <strong className="text-sm leading-snug block mt-0.5">
                    {document.subject}
                  </strong>
                  {document.summary && (
                    <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                      Ringkasan: {document.summary}
                    </p>
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Routing & Instructions */}
          <div className="grid grid-cols-2 border border-slate-800 text-xs">
            <div className="p-3 border-r border-slate-800 space-y-1.5">
              <p className="font-semibold border-b border-slate-300 pb-1 mb-2">
                Diteruskan Kepada Yth:
              </p>
              {UNIT_PENGOLAH_OPTIONS.slice(0, 6).map((unit) => {
                const isTargeted =
                  document.unitPengolah === unit ||
                  document.dispositions.some((d) => d.toUnit === unit);
                return (
                  <div key={unit} className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-slate-800 text-[10px] font-bold">
                      {isTargeted ? '✓' : ''}
                    </span>
                    <span>{unit}</span>
                  </div>
                );
              })}
            </div>

            <div className="p-3 space-y-2">
              <p className="font-semibold border-b border-slate-300 pb-1 mb-2">
                Isi Disposisi / Arahan:
              </p>
              {document.dispositions.length === 0 ? (
                <div className="space-y-4 pt-2 text-slate-400">
                  <div className="border-b border-dotted border-slate-400 h-5" />
                  <div className="border-b border-dotted border-slate-400 h-5" />
                  <div className="border-b border-dotted border-slate-400 h-5" />
                </div>
              ) : (
                <ul className="space-y-2">
                  {document.dispositions.map((disp) => (
                    <li key={disp.id} className="leading-relaxed">
                      <span className="font-semibold">{disp.instruction}</span>
                      {disp.notes && (
                        <span className="block text-slate-700">
                          "{disp.notes}"
                        </span>
                      )}
                      <span className="block text-[11px] text-slate-500 tabular-nums">
                        — {disp.fromRole} ({formatDateId(disp.date)})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-4 text-xs">
            <div>
              <p className="text-slate-600">Kepala Tata Usaha,</p>
              <div className="h-16" />
              <p className="font-semibold underline underline-offset-2">
                {settings.headOfTuName}
              </p>
              <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                NIP. {settings.headOfTuNip}
              </p>
            </div>
            <div>
              <p className="text-slate-600">Kepala Sekolah / Pimpinan,</p>
              <div className="h-16" />
              <p className="font-semibold underline underline-offset-2">
                {settings.principalName}
              </p>
              <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                NIP. {settings.principalNip}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-300 text-[11px] text-slate-500 flex justify-between">
            <span>Lokasi Penyimpanan Fisik: {document.physicalLocation}</span>
            <span className="tabular-nums">
              Masa Retensi: {document.retentionYears} Tahun
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
