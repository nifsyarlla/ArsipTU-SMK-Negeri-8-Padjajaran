import { Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import {
  ArchiveDocument,
  ClassificationCode,
  RetentionDisposition,
} from '../types/archive';

interface ClassificationsViewProps {
  classifications: ClassificationCode[];
  documents: ArchiveDocument[];
  canManageClassifications: boolean;
  onAddClassification: (cls: ClassificationCode) => void;
  onDeleteClassification: (code: string) => void;
}

export function ClassificationsView({
  classifications,
  documents,
  canManageClassifications,
  onAddClassification,
  onDeleteClassification,
}: ClassificationsViewProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [activeYears, setActiveYears] = useState(2);
  const [inactiveYears, setInactiveYears] = useState(3);
  const [finalAction, setFinalAction] =
    useState<RetentionDisposition>('Dinilai Kembali');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedCode = code.trim();
    if (!trimmedCode || !title.trim()) {
      setError('Kode klasifikasi dan nama golongan arsip wajib diisi.');
      return;
    }
    if (classifications.some((c) => c.code === trimmedCode)) {
      setError(`Kode klasifikasi "${trimmedCode}" sudah terdaftar.`);
      return;
    }

    onAddClassification({
      code: trimmedCode,
      title: title.trim(),
      activeYears: Math.max(1, Number(activeYears) || 1),
      inactiveYears: Math.max(0, Number(inactiveYears) || 0),
      finalAction,
      description: description.trim(),
    });

    setCode('');
    setTitle('');
    setActiveYears(2);
    setInactiveYears(3);
    setFinalAction('Dinilai Kembali');
    setDescription('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Kode Klasifikasi & Jadwal Retensi Arsip (JRA)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pedoman penomoran kode arsip, masa simpan aktif/inaktif, dan penyusutan dokumen sekolah
          </p>
        </div>

        {canManageClassifications && (
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors"
          >
            {showAddForm ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Tutup Form</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kode Klasifikasi</span>
              </>
            )}
          </button>
        )}
      </div>

      {showAddForm && canManageClassifications && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          {error && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 px-3 py-2 rounded-md">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Klasifikasi *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Contoh: 423"
                required
                className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Golongan / Subjek Arsip *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kegiatan Ekstrakurikuler & OSIS"
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Masa Aktif (Tahun)
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={activeYears}
                onChange={(e) => setActiveYears(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Masa Inaktif (Tahun)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={inactiveYears}
                onChange={(e) => setInactiveYears(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nasib Akhir Arsip
              </label>
              <select
                value={finalAction}
                onChange={(e) =>
                  setFinalAction(e.target.value as RetentionDisposition)
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
              >
                <option value="Permanen">Permanen</option>
                <option value="Dinilai Kembali">Dinilai Kembali</option>
                <option value="Musnah">Musnah</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Keterangan Cakupan Dokumen
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jenis dokumen yang termasuk dalam klasifikasi ini..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800"
            >
              Simpan Kode Klasifikasi
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-700">
                <th className="py-2.5 px-4 whitespace-nowrap">Kode</th>
                <th className="py-2.5 px-4">Golongan & Cakupan Dokumen</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">
                  Aktif
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">
                  Inaktif
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap">Nasib Akhir</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">
                  Jumlah Berkas
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {classifications.map((cls) => {
                const count = documents.filter(
                  (d) => d.classificationCode === cls.code,
                ).length;
                return (
                  <tr key={cls.code} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-900 tabular-nums align-top">
                      {cls.code}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-medium text-slate-900">{cls.title}</div>
                      {cls.description && (
                        <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {cls.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700 text-right whitespace-nowrap align-top">
                      {cls.activeYears} thn
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700 text-right whitespace-nowrap align-top">
                      {cls.inactiveYears} thn
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap align-top">
                      <span
                        className={
                          cls.finalAction === 'Permanen'
                            ? 'text-emerald-700'
                            : cls.finalAction === 'Musnah'
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }
                      >
                        {cls.finalAction}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-800 text-right whitespace-nowrap align-top">
                      {count} berkas
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                      {!canManageClassifications ? (
                        <span className="text-xs text-slate-400">Terkunci</span>
                      ) : count === 0 ? (
                        <button
                          type="button"
                          onClick={() => onDeleteClassification(cls.code)}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded hover:bg-red-50"
                          title="Hapus kode klasifikasi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Digunakan</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
