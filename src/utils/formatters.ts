import { CATEGORY_LABELS } from '../constants/archiveData';
import { ArchiveDocument, DocumentStatus, DocumentUrgency } from '../types/archive';

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDateId(isoDate: string, fullMonth = false): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return isoDate;
  const monthName = fullMonth ? MONTHS_FULL_ID[monthIdx] : MONTHS_ID[monthIdx];
  return `${day} ${monthName} ${year}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function generateNextAgendaNumber(docs: ArchiveDocument[]): string {
  const year = new Date().getFullYear();
  const prefix = `AGD/${year}/`;
  let maxSeq = 0;
  for (const doc of docs) {
    if (doc.agendaNumber.startsWith(prefix)) {
      const num = parseInt(doc.agendaNumber.slice(prefix.length), 10);
      if (!Number.isNaN(num) && num > maxSeq) maxSeq = num;
    }
  }
  const next = String(maxSeq + 1).padStart(4, '0');
  return `${prefix}${next}`;
}

export function getStatusTextClass(status: DocumentStatus): string {
  switch (status) {
    case 'Menunggu Disposisi':
      return 'text-amber-700';
    case 'Dalam Proses':
      return 'text-blue-700';
    case 'Selesai':
    case 'Terarsip Permanen':
      return 'text-emerald-700';
    default:
      return 'text-slate-700';
  }
}

export function getUrgencyTextClass(urgency: DocumentUrgency): string {
  switch (urgency) {
    case 'Segera':
      return 'text-red-700 font-semibold';
    case 'Penting':
      return 'text-amber-700 font-medium';
    case 'Rahasia':
      return 'text-slate-900 font-semibold';
    default:
      return 'text-slate-600';
  }
}

export function exportDocumentsToCsv(docs: ArchiveDocument[], filenamePrefix = 'buku-agenda-tu'): void {
  const headers = [
    'Nomor Agenda',
    'Nomor Surat',
    'Kategori',
    'Kode Klasifikasi',
    'Perihal',
    'Asal / Tujuan',
    'Tanggal Surat',
    'Tanggal Arsip',
    'Tahun Ajaran',
    'Sifat',
    'Status',
    'Unit Pengolah',
    'Lokasi Fisik',
    'Retensi (Tahun)',
    'Ringkasan',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = docs.map((d) =>
    [
      d.agendaNumber,
      d.letterNumber,
      CATEGORY_LABELS[d.category] || d.category,
      d.classificationCode,
      d.subject,
      d.senderOrRecipient,
      d.documentDate,
      d.archivedDate,
      d.academicYear,
      d.urgency,
      d.status,
      d.unitPengolah,
      d.physicalLocation,
      d.retentionYears,
      d.summary,
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
