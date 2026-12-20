import { ArrowUpRight, CheckCircle2, Clock, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_LABELS, UNIT_PENGOLAH_OPTIONS } from '../constants/archiveData';
import { ArchiveDocument, DispositionEntry } from '../types/archive';
import { formatDateId, getUrgencyTextClass } from '../utils/formatters';

interface DispositionsViewProps {
  documents: ArchiveDocument[];
  canManageDispositions: boolean;
  onSelectDocument: (doc: ArchiveDocument) => void;
  onToggleDisposition: (docId: string, dispId: string) => void;
  onCopyReminder?: (doc: ArchiveDocument, disp: DispositionEntry) => void;
}

interface FlattenedDisposition {
  doc: ArchiveDocument;
  disp: DispositionEntry;
}

export function DispositionsView({
  documents,
  canManageDispositions,
  onSelectDocument,
  onToggleDisposition,
  onCopyReminder,
}: DispositionsViewProps) {
  const [filterTab, setFilterTab] = useState<'pending' | 'completed' | 'all'>('pending');
  const [unitFilter, setUnitFilter] = useState<string>('all');

  const items = useMemo<FlattenedDisposition[]>(() => {
    const list: FlattenedDisposition[] = [];
    for (const doc of documents) {
      for (const disp of doc.dispositions) {
        list.push({ doc, disp });
      }
    }
    return list
      .filter((item) => {
        if (filterTab === 'pending' && item.disp.completed) return false;
        if (filterTab === 'completed' && !item.disp.completed) return false;
        if (unitFilter !== 'all' && item.disp.toUnit !== unitFilter) return false;
        return true;
      })
      .sort((a, b) => b.disp.date.localeCompare(a.disp.date));
  }, [documents, filterTab, unitFilter]);

  const docsWithoutDisposition = useMemo(
    () =>
      documents.filter(
        (d) =>
          d.status === 'Menunggu Disposisi' && d.dispositions.length === 0,
      ),
    [documents],
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1.5 bg-white border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] self-start">
          <button
            type="button"
            onClick={() => setFilterTab('pending')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterTab === 'pending'
                ? 'bg-[#1E3A5F] text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Belum Selesai
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('completed')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterTab === 'completed'
                ? 'bg-[#1E3A5F] text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Sudah Selesai
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterTab === 'all'
                ? 'bg-[#1E3A5F] text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Semua Riwayat
          </button>
        </div>

        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          aria-label="Filter unit tujuan disposisi"
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-800"
        >
          <option value="all">Semua Unit Tujuan</option>
          {UNIT_PENGOLAH_OPTIONS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </div>

      {/* Documents awaiting initial disposition */}
      {docsWithoutDisposition.length > 0 && filterTab !== 'completed' && (
        <section className="bg-amber-50/60 border border-amber-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-amber-200">
            <h2 className="font-display text-sm font-semibold text-amber-950">
              Dokumen Belum Memiliki Lembar Disposisi ({docsWithoutDisposition.length})
            </h2>
          </div>
          <ul className="divide-y divide-amber-200/70">
            {docsWithoutDisposition.map((doc) => (
              <li
                key={doc.id}
                className="px-5 py-3 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs font-mono tabular-nums text-amber-900">
                    {doc.agendaNumber} · {doc.letterNumber}
                  </p>
                  <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                    {doc.subject}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDocument(doc)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-amber-950 bg-white border border-amber-300 rounded-md hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  <span>Buat Disposisi</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Disposition List */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        {items.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              Tidak ada catatan disposisi pada kategori ini
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Pilih dokumen dari Buku Agenda untuk menambahkan instruksi disposisi baru.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {items.map(({ doc, disp }) => (
              <li
                key={disp.id}
                className="px-5 py-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-semibold text-slate-800">
                      {doc.agendaNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_LABELS[doc.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={getUrgencyTextClass(doc.urgency)}>
                      {doc.urgency}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Disposisi {formatDateId(disp.date)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDocument(doc)}
                    className="text-left font-medium text-sm text-slate-900 hover:text-blue-900 hover:underline block"
                  >
                    {doc.subject}
                  </button>

                  <div className="text-xs text-slate-600 pt-0.5">
                    <span className="font-medium text-slate-800">
                      {disp.fromRole}
                    </span>{' '}
                    -&gt;{' '}
                    <span className="font-semibold text-blue-900">
                      {disp.toUnit}
                    </span>
                    : <span>{disp.instruction}</span>
                  </div>

                  {disp.notes && (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Catatan: {disp.notes}
                    </p>
                  )}

                  {disp.deadline && (
                    <p className="text-xs text-amber-700 tabular-nums">
                      Batas tindak lanjut: {formatDateId(disp.deadline)}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canManageDispositions ? (
                    <button
                      type="button"
                      onClick={() => onToggleDisposition(doc.id, disp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap transition-colors ${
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

                  {onCopyReminder && (
                    <button
                      type="button"
                      onClick={() => onCopyReminder(doc, disp)}
                      title="Salin ringkasan disposisi untuk koordinasi ke unit tujuan"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Info</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectDocument(doc)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                  >
                    Buka Berkas
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
