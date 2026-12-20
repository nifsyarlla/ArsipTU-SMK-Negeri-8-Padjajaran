export type DocumentCategory =
  | 'surat_masuk'
  | 'surat_keluar'
  | 'kepegawaian'
  | 'keuangan'
  | 'kesiswaan'
  | 'sarpras';

export type DocumentUrgency = 'Biasa' | 'Penting' | 'Segera' | 'Rahasia';

export type DocumentStatus =
  | 'Menunggu Disposisi'
  | 'Dalam Proses'
  | 'Selesai'
  | 'Terarsip Permanen';

export type RetentionDisposition = 'Permanen' | 'Musnah' | 'Dinilai Kembali';

export interface ClassificationCode {
  code: string;
  title: string;
  activeYears: number;
  inactiveYears: number;
  finalAction: RetentionDisposition;
  description: string;
}

export interface DispositionEntry {
  id: string;
  date: string;
  fromRole: string;
  toUnit: string;
  instruction: string;
  deadline?: string;
  notes: string;
  completed: boolean;
  completedAt?: string;
}

export interface DocumentAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ArchiveDocument {
  id: string;
  agendaNumber: string;
  letterNumber: string;
  category: DocumentCategory;
  classificationCode: string;
  subject: string;
  senderOrRecipient: string;
  documentDate: string;
  archivedDate: string;
  academicYear: string;
  urgency: DocumentUrgency;
  status: DocumentStatus;
  physicalLocation: string;
  unitPengolah: string;
  summary: string;
  retentionYears: number;
  dispositions: DispositionEntry[];
  attachments: DocumentAttachment[];
  createdBy: string;
  createdByUid?: string;
  updatedAt: string;
}

export interface InstitutionSettings {
  schoolName: string;
  npsn: string;
  address: string;
  phone: string;
  email: string;
  principalName: string;
  principalNip: string;
  headOfTuName: string;
  headOfTuNip: string;
}

export type UserRole = 'admin' | 'operator' | 'viewer';

export interface UserPermissions {
  canViewArchives: boolean;
  canCreateEditArchives: boolean;
  canDeleteArchives: boolean;
  canManageDispositions: boolean;
  canManageClassifications: boolean;
  canManageSettings: boolean;
  canExportData: boolean;
}

export interface SafeUser {
  uid: string;
  username?: string;
  name: string;
  email: string;
  unit: string;
  role: UserRole;
  active: boolean;
  permissions: UserPermissions;
  inviteId?: string;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface AccessInvite {
  id: string;
  email: string;
  name: string;
  unit: string;
  role: UserRole;
  active: boolean;
  permissions: UserPermissions;
  invitedByUid: string;
  createdAt?: string;
}

export interface AccessRequest {
  uid: string;
  name: string;
  email: string;
  unit: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: string;
}

export interface AccessLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface UnitNotification {
  id: string;
  documentId: string;
  agendaNumber: string;
  subject: string;
  targetUnit: string;
  instruction: string;
  deadline?: string;
  urgency: DocumentUrgency;
  createdBy: string;
  createdByUid: string;
  readByUids: string[];
  createdAt: string;
}

export type ActiveNavSection =
  | 'dashboard'
  | 'archives'
  | 'dispositions'
  | 'classifications'
  | 'access'
  | 'settings';
