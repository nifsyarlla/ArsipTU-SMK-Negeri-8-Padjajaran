import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  ArchiveDocument,
  ClassificationCode,
  InstitutionSettings,
  SafeUser,
} from '../types/archive';
import { exportDocumentsToCsv } from '../utils/formatters';

interface SettingsViewProps {
  currentUser: SafeUser;
  settings: InstitutionSettings;
  documents: ArchiveDocument[];
  classifications: ClassificationCode[];
  onSaveSettings: (updated: InstitutionSettings) => void;
  onImportBackup: (data: {
    documents: ArchiveDocument[];
    classifications?: ClassificationCode[];
    settings?: InstitutionSettings;
  }) => void;
  onResetSeed: () => void;
}

export function SettingsView({
  currentUser,
  settings,
  documents,
  classifications,
  onSaveSettings,
  onImportBackup,
  onResetSeed,
}: SettingsViewProps) {
  const [form, setForm] = useState<InstitutionSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const isAdmin = currentUser.role === 'admin';
  const canEditSettings = isAdmin || currentUser.permissions.canManageSettings;
  const canExport = isAdmin || currentUser.permissions.canExportData;

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditSettings) return;
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      institution: settings,
      classifications,
      documents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadangan-arsiptu-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.documents)) {
        setImportError(
          'Format berkas cadangan tidak valid. Pastikan berkas berasal dari ekspor ArsipTU.',
        );
        return;
      }
      onImportBackup({
        documents: parsed.documents,
        classifications: Array.isArray(parsed.classifications)
          ? parsed.classifications
          : undefined,
        settings: parsed.institution || undefined,
      });
    } catch {
      setImportError('Gagal membaca berkas JSON cadangan.');
    }
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Institution Profile Form */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Identitas Lembaga Pendidikan & Pejabat Penandatangan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Informasi ini digunakan sebagai kop surat resmi pada lembar disposisi cetak
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Sekolah / Lembaga
              </label>
              <input
                type="text"
                value={form.schoolName}
                disabled={!canEditSettings}
                onChange={(e) =>
                  setForm({ ...form, schoolName: e.target.value })
                }
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NPSN
              </label>
              <input
                type="text"
                value={form.npsn}
                disabled={!canEditSettings}
                onChange={(e) => setForm({ ...form, npsn: e.target.value })}
                className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Lengkap
            </label>
            <input
              type="text"
              value={form.address}
              disabled={!canEditSettings}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Telepon Tata Usaha
              </label>
              <input
                type="text"
                value={form.phone}
                disabled={!canEditSettings}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Resmi Tata Usaha
              </label>
              <input
                type="email"
                value={form.email}
                disabled={!canEditSettings}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kepala Sekolah / Pimpinan
              </label>
              <input
                type="text"
                value={form.principalName}
                disabled={!canEditSettings}
                onChange={(e) =>
                  setForm({ ...form, principalName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                value={form.principalNip}
                disabled={!canEditSettings}
                onChange={(e) =>
                  setForm({ ...form, principalNip: e.target.value })
                }
                className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kepala Tata Usaha
              </label>
              <input
                type="text"
                value={form.headOfTuName}
                disabled={!canEditSettings}
                onChange={(e) =>
                  setForm({ ...form, headOfTuName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Tata Usaha
              </label>
              <input
                type="text"
                value={form.headOfTuNip}
                disabled={!canEditSettings}
                onChange={(e) =>
                  setForm({ ...form, headOfTuNip: e.target.value })
                }
                className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-600"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between gap-4">
            <span className="text-xs text-emerald-700 font-medium">
              {savedNotice
                ? 'Identitas lembaga berhasil disimpan.'
                : !canEditSettings
                  ? 'Hanya Administrator atau petugas berwenang yang dapat mengubah profil lembaga.'
                  : ''}
            </span>
            {canEditSettings && (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Profil Lembaga</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Export, Backup & Restore */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] divide-y divide-slate-200 overflow-hidden">
        <div className="px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Cadangan Data & Ekspor Buku Agenda
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Data tersimpan terpusat di cloud Firebase lembaga. Ekspor secara berkala untuk arsip cadangan.
          </p>
        </div>

        <div className="p-6 space-y-4">
          {canExport && (
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                Ekspor Buku Agenda (CSV / Excel)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-2.5">
                Unduh seluruh daftar surat dan metadata klasifikasi dalam format tabel CSV.
              </p>
              <button
                type="button"
                onClick={() => exportDocumentsToCsv(documents)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Buku Agenda (.CSV)</span>
              </button>
            </div>
          )}

          {isAdmin && (
            <div className={canExport ? 'pt-4 border-t border-slate-200' : ''}>
              <h3 className="text-xs font-semibold text-slate-800">
                Cadangan Lengkap & Pemulihan (JSON)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-2.5">
                Simpan atau pulihkan seluruh catatan arsip, disposisi, klasifikasi, dan profil lembaga.
              </p>

              {importError && (
                <p className="mb-2.5 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-md">
                  {importError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Cadangan (.JSON)</span>
                </button>

                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Impor Cadangan</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportJson}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="p-6 bg-slate-50">
            <h3 className="text-xs font-semibold text-slate-800">
              Pulihkan Data Contoh Bawaan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              Mengembalikan seluruh data arsip ke contoh awal tata usaha sekolah.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Atur Ulang Data Awal</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSeed();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
                >
                  Ya, Atur Ulang Sekarang
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
