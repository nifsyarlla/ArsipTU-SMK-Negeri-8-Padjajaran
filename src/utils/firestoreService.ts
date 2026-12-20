import {
  Timestamp,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import type { PreviewTarget } from '../components/DocumentPreviewModal';
import {
  DEFAULT_CLASSIFICATIONS,
  DEFAULT_INSTITUTION_SETTINGS,
  SEED_DOCUMENTS,
} from '../constants/archiveData';
import {
  OperationType,
  createAuthUserViaSecondaryApp,
  db,
  handleFirestoreError,
} from '../firebase';
import {
  AccessInvite,
  AccessLogEntry,
  AccessRequest,
  ArchiveDocument,
  ClassificationCode,
  DocumentAttachment,
  InstitutionSettings,
  SafeUser,
  UnitNotification,
  UserPermissions,
  UserRole,
} from '../types/archive';
import {
  buildOfficialArchivePdfDataUrl,
  buildSampleAttachmentFilename,
  dataUrlToBlob,
} from './pdfGenerator';

export const PRIMARY_ADMIN_EMAIL = 'nurnifsya@gmail.com';
export const USERNAME_EMAIL_DOMAIN = 'smkn8padjajaran.sch.id';

export function resolveLoginIdentifier(identifier: string): {
  email: string;
  isUsernameInput: boolean;
  usernamePart: string;
} {
  const cleaned = identifier.trim().toLowerCase();
  if (cleaned.includes('@')) {
    return {
      email: cleaned,
      isUsernameInput: false,
      usernamePart: cleaned.split('@')[0],
    };
  }
  const normalizedUser = cleaned.replace(/[^a-z0-9._-]/g, '');
  return {
    email: normalizedUser ? `${normalizedUser}@${USERNAME_EMAIL_DOMAIN}` : '',
    isUsernameInput: true,
    usernamePart: normalizedUser,
  };
}

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, UserPermissions> = {
  admin: {
    canViewArchives: true,
    canCreateEditArchives: true,
    canDeleteArchives: true,
    canManageDispositions: true,
    canManageClassifications: true,
    canManageSettings: true,
    canExportData: true,
  },
  operator: {
    canViewArchives: true,
    canCreateEditArchives: true,
    canDeleteArchives: false,
    canManageDispositions: true,
    canManageClassifications: false,
    canManageSettings: false,
    canExportData: true,
  },
  viewer: {
    canViewArchives: true,
    canCreateEditArchives: false,
    canDeleteArchives: false,
    canManageDispositions: false,
    canManageClassifications: false,
    canManageSettings: false,
    canExportData: true,
  },
};

function clip(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function safeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
}

function formatFirestoreTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function sanitizePermissions(
  role: UserRole,
  raw?: Partial<UserPermissions>,
): UserPermissions {
  if (role === 'admin') return { ...ROLE_DEFAULT_PERMISSIONS.admin };
  const base = ROLE_DEFAULT_PERMISSIONS[role];
  return {
    canViewArchives:
      typeof raw?.canViewArchives === 'boolean'
        ? raw.canViewArchives
        : base.canViewArchives,
    canCreateEditArchives:
      typeof raw?.canCreateEditArchives === 'boolean'
        ? raw.canCreateEditArchives
        : base.canCreateEditArchives,
    canDeleteArchives:
      typeof raw?.canDeleteArchives === 'boolean'
        ? raw.canDeleteArchives
        : base.canDeleteArchives,
    canManageDispositions:
      typeof raw?.canManageDispositions === 'boolean'
        ? raw.canManageDispositions
        : base.canManageDispositions,
    canManageClassifications:
      typeof raw?.canManageClassifications === 'boolean'
        ? raw.canManageClassifications
        : base.canManageClassifications,
    canManageSettings:
      typeof raw?.canManageSettings === 'boolean'
        ? raw.canManageSettings
        : base.canManageSettings,
    canExportData:
      typeof raw?.canExportData === 'boolean'
        ? raw.canExportData
        : base.canExportData,
  };
}

export type AuthResolutionResult =
  | { status: 'authorized'; user: SafeUser }
  | { status: 'deactivated'; user: SafeUser }
  | {
      status: 'unauthorized';
      email: string;
      emailVerified: boolean;
      name: string;
      uid: string;
      existingRequest: AccessRequest | null;
    };

export async function logActivityCloud(
  actor: Pick<SafeUser, 'uid' | 'name' | 'email'>,
  action: string,
  detail: string,
): Promise<void> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `access_logs/${logId}`;
  try {
    await setDoc(doc(db, 'access_logs', logId), {
      id: logId,
      actorUid: actor.uid,
      actorName: clip(actor.name, 100) || 'Pengguna',
      actorEmail: clip(actor.email, 120),
      action: clip(action, 80),
      detail: clip(detail, 400),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    // Non-blocking for normal user actions unless permission denied needs surfacing
    console.warn('Gagal mencatat log aktivitas:', error);
  }
}

export async function resolveAuthenticatedUser(
  fbUser: FirebaseUser,
): Promise<AuthResolutionResult> {
  const uid = fbUser.uid;
  const email = (fbUser.email || '').toLowerCase();
  const displayName = clip(fbUser.displayName || email.split('@')[0], 100) || 'Pengguna';

  const userRef = doc(db, 'users', uid);
  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  // Primary bootstrap admin
  if (email === PRIMARY_ADMIN_EMAIL && fbUser.emailVerified) {
    const adminRef = doc(db, 'admins', uid);
    try {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid,
          email,
          grantedBy: uid,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${uid}`);
    }

    if (!userSnap.exists()) {
      const profilePayload = {
        uid,
        name: displayName,
        email,
        unit: 'Tata Usaha Umum',
        role: 'admin' as UserRole,
        active: true,
        permissions: ROLE_DEFAULT_PERMISSIONS.admin,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      };
      try {
        await setDoc(userRef, profilePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
      }
      const createdUser: SafeUser = {
        uid,
        name: displayName,
        email,
        unit: 'Tata Usaha Umum',
        role: 'admin',
        active: true,
        permissions: ROLE_DEFAULT_PERMISSIONS.admin,
      };
      await ensureBaseInstitutionalDefaults(createdUser);
      await logActivityCloud(
        createdUser,
        'Login Administrator',
        'Administrator utama masuk ke sistem ArsipTU.',
      );
      return { status: 'authorized', user: createdUser };
    } else {
      const data = userSnap.data();
      try {
        await updateDoc(userRef, {
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
      const userObj: SafeUser = {
        uid,
        username: data.username || email.split('@')[0],
        name: data.name || displayName,
        email: data.email || email,
        unit: data.unit || 'Tata Usaha Umum',
        role: 'admin',
        active: true,
        permissions: ROLE_DEFAULT_PERMISSIONS.admin,
        createdAt: formatFirestoreTimestamp(data.createdAt),
        lastLoginAt: new Date().toISOString(),
      };
      await ensureBaseInstitutionalDefaults(userObj);
      await logActivityCloud(
        userObj,
        'Login Berhasil',
        'Masuk sebagai Administrator SMK Negeri 8 Padjajaran.',
      );
      return { status: 'authorized', user: userObj };
    }
  }

  // Existing registered user (including Admin-provisioned Username/Password accounts)
  if (userSnap.exists()) {
    const data = userSnap.data();
    const userObj: SafeUser = {
      uid,
      username: data.username,
      name: data.name || displayName,
      email: data.email || email,
      unit: data.unit || 'Tata Usaha Umum',
      role: (data.role as UserRole) || 'viewer',
      active: Boolean(data.active),
      permissions: sanitizePermissions(
        (data.role as UserRole) || 'viewer',
        data.permissions,
      ),
      inviteId: data.inviteId,
      createdAt: formatFirestoreTimestamp(data.createdAt),
      lastLoginAt: new Date().toISOString(),
    };

    if (!userObj.active) {
      return { status: 'deactivated', user: userObj };
    }

    try {
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
    await logActivityCloud(
      userObj,
      'Login Berhasil',
      `Masuk ke sistem sebagai ${userObj.role}.`,
    );
    return { status: 'authorized', user: userObj };
  }

  // Email-based invite & access request lookup require verified email
  if (!fbUser.emailVerified) {
    return {
      status: 'unauthorized',
      email,
      emailVerified: false,
      name: displayName,
      uid,
      existingRequest: null,
    };
  }

  // Check if invited by email in access_invites
  try {
    const invQ = query(
      collection(db, 'access_invites'),
      where('email', '==', email),
      limit(1),
    );
    const invSnap = await getDocs(invQ);
    if (!invSnap.empty) {
      const invDoc = invSnap.docs[0];
      const inv = invDoc.data();
      if (inv.active === true) {
        const invRole = (inv.role as UserRole) || 'operator';
        const invPerms = sanitizePermissions(invRole, inv.permissions);
        const newProfile = {
          uid,
          username: email.split('@')[0],
          name: clip(inv.name || displayName, 100),
          email,
          unit: clip(inv.unit || 'Tata Usaha Umum', 80),
          role: invRole,
          active: true,
          permissions: invPerms,
          inviteId: invDoc.id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        };
        try {
          await setDoc(userRef, newProfile);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
        }
        const safeUser: SafeUser = {
          uid,
          username: newProfile.username,
          name: newProfile.name,
          email,
          unit: newProfile.unit,
          role: invRole,
          active: true,
          permissions: invPerms,
          inviteId: invDoc.id,
        };
        await logActivityCloud(
          safeUser,
          'Aktivasi Undangan',
          `Akun diaktifkan melalui undangan Administrator (${invRole}).`,
        );
        return { status: 'authorized', user: safeUser };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'access_invites');
  }

  // Not invited: check if user already submitted an access request
  let existingRequest: AccessRequest | null = null;
  try {
    const reqSnap = await getDoc(doc(db, 'access_requests', uid));
    if (reqSnap.exists()) {
      const r = reqSnap.data();
      existingRequest = {
        uid: r.uid,
        name: r.name,
        email: r.email,
        unit: r.unit,
        note: r.note,
        status: r.status,
        createdAt: formatFirestoreTimestamp(r.createdAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `access_requests/${uid}`);
  }

  return {
    status: 'unauthorized',
    email,
    emailVerified: true,
    name: displayName,
    uid,
    existingRequest,
  };
}

export async function submitAccessRequestCloud(params: {
  uid: string;
  name: string;
  email: string;
  unit: string;
  note: string;
}): Promise<AccessRequest> {
  const path = `access_requests/${params.uid}`;
  try {
    await setDoc(doc(db, 'access_requests', params.uid), {
      uid: params.uid,
      name: clip(params.name, 100) || 'Pemohon',
      email: clip(params.email.toLowerCase(), 120),
      unit: clip(params.unit, 80) || 'Tata Usaha Umum',
      note: clip(params.note, 300),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid: params.uid,
      name: clip(params.name, 100),
      email: clip(params.email.toLowerCase(), 120),
      unit: clip(params.unit, 80),
      note: clip(params.note, 300),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function ensureBaseInstitutionalDefaults(user: SafeUser): Promise<void> {
  if (user.role !== 'admin') return;
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'institution'));
    if (!settingsSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'settings', 'institution'), {
        ...DEFAULT_INSTITUTION_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      for (const cls of DEFAULT_CLASSIFICATIONS) {
        batch.set(doc(db, 'classifications', cls.code), {
          ...cls,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } else if (settingsSnap.data().schoolName === 'SMA Negeri 1 Nusantara') {
      await updateDoc(doc(db, 'settings', 'institution'), {
        ...DEFAULT_INSTITUTION_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/institution');
  }
}

function buildSeedDocumentWithAttachments(
  item: ArchiveDocument,
  settings: InstitutionSettings,
  stamp: number,
  index: number,
): {
  docPayload: ArchiveDocument;
  attachmentRecord: {
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  };
} {
  const filename =
    item.attachments[0]?.name || buildSampleAttachmentFilename(item);
  const dataUrl = buildOfficialArchivePdfDataUrl(item, settings);
  const sizeBytes = dataUrlToBlob(dataUrl).size;
  const attId = `att-seed-${index + 1}-${stamp}`;

  const docPayload: ArchiveDocument = {
    ...item,
    attachments: [
      {
        id: attId,
        name: filename,
        mimeType: 'application/pdf',
        sizeBytes,
        uploadedAt: item.archivedDate || new Date().toISOString().slice(0, 10),
      },
    ],
  };

  return {
    docPayload,
    attachmentRecord: {
      id: attId,
      name: filename,
      mimeType: 'application/pdf',
      sizeBytes,
      dataUrl,
    },
  };
}

export async function seedSampleArchivesCloud(
  user: SafeUser,
  settings: InstitutionSettings = DEFAULT_INSTITUTION_SETTINGS,
): Promise<void> {
  try {
    const stamp = Date.now();
    const batch = writeBatch(db);
    SEED_DOCUMENTS.forEach((item, index) => {
      const { docPayload, attachmentRecord } = buildSeedDocumentWithAttachments(
        item,
        settings,
        stamp,
        index,
      );
      batch.set(doc(db, 'archives', item.id), {
        ...docPayload,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'attachments', attachmentRecord.id), {
        id: attachmentRecord.id,
        name: attachmentRecord.name,
        mimeType: attachmentRecord.mimeType,
        sizeBytes: attachmentRecord.sizeBytes,
        dataUrl: attachmentRecord.dataUrl,
        uploadedByUid: user.uid,
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();
    await logActivityCloud(
      user,
      'Muat Data Contoh',
      `Mengisi ${SEED_DOCUMENTS.length} contoh arsip Tata Usaha beserta berkas PDF ke Firestore.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'archives');
  }
}

// --- Real-time Subscriptions ---

export function subscribeArchivesCloud(
  onData: (docs: ArchiveDocument[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, 'archives'),
    orderBy('archivedDate', 'desc'),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ArchiveDocument[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          agendaNumber: data.agendaNumber || '',
          letterNumber: data.letterNumber || '',
          category: data.category || 'surat_masuk',
          classificationCode: data.classificationCode || '421',
          subject: data.subject || '',
          senderOrRecipient: data.senderOrRecipient || '',
          documentDate: data.documentDate || '',
          archivedDate: data.archivedDate || '',
          academicYear: data.academicYear || '2026/2027',
          urgency: data.urgency || 'Biasa',
          status: data.status || 'Menunggu Disposisi',
          physicalLocation: data.physicalLocation || '',
          unitPengolah: data.unitPengolah || 'Tata Usaha Umum',
          summary: data.summary || '',
          retentionYears: Number(data.retentionYears) || 5,
          dispositions: Array.isArray(data.dispositions) ? data.dispositions : [],
          attachments: Array.isArray(data.attachments) ? data.attachments : [],
          createdBy: data.createdBy || '',
          createdByUid: data.createdByUid,
          updatedAt: formatFirestoreTimestamp(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'archives');
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeClassificationsCloud(
  onData: (list: ClassificationCode[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'classifications'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_CLASSIFICATIONS);
        return;
      }
      const list: ClassificationCode[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            code: d.id,
            title: data.title || '',
            activeYears: Number(data.activeYears) || 2,
            inactiveYears: Number(data.inactiveYears) || 3,
            finalAction: data.finalAction || 'Dinilai Kembali',
            description: data.description || '',
          };
        })
        .sort((a, b) => a.code.localeCompare(b.code));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'classifications');
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeSettingsCloud(
  onData: (settings: InstitutionSettings) => void,
  onError: (err: Error) => void,
): () => void {
  return onSnapshot(
    doc(db, 'settings', 'institution'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_INSTITUTION_SETTINGS);
        return;
      }
      const data = snap.data();
      onData({
        schoolName: data.schoolName || DEFAULT_INSTITUTION_SETTINGS.schoolName,
        npsn: data.npsn || DEFAULT_INSTITUTION_SETTINGS.npsn,
        address: data.address || DEFAULT_INSTITUTION_SETTINGS.address,
        phone: data.phone || DEFAULT_INSTITUTION_SETTINGS.phone,
        email: data.email || DEFAULT_INSTITUTION_SETTINGS.email,
        principalName:
          data.principalName || DEFAULT_INSTITUTION_SETTINGS.principalName,
        principalNip:
          data.principalNip || DEFAULT_INSTITUTION_SETTINGS.principalNip,
        headOfTuName:
          data.headOfTuName || DEFAULT_INSTITUTION_SETTINGS.headOfTuName,
        headOfTuNip:
          data.headOfTuNip || DEFAULT_INSTITUTION_SETTINGS.headOfTuNip,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'settings/institution');
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

// --- Archive Mutations ---

export async function createArchiveCloud(
  archive: ArchiveDocument,
  actor: SafeUser,
): Promise<ArchiveDocument> {
  const id = safeId(archive.id, 'doc');
  const path = `archives/${id}`;
  const payload = {
    id,
    agendaNumber: clip(archive.agendaNumber, 60) || `AGD/${new Date().getFullYear()}/0001`,
    letterNumber: clip(archive.letterNumber, 100),
    category: archive.category,
    classificationCode: clip(archive.classificationCode, 20) || '421',
    subject: clip(archive.subject, 300),
    senderOrRecipient: clip(archive.senderOrRecipient, 150),
    documentDate: clip(archive.documentDate, 20),
    archivedDate: clip(archive.archivedDate, 20),
    academicYear: clip(archive.academicYear, 20) || '2026/2027',
    urgency: archive.urgency,
    status: archive.status,
    physicalLocation: clip(archive.physicalLocation, 160),
    unitPengolah: clip(archive.unitPengolah, 100),
    summary: clip(archive.summary, 2000),
    retentionYears: Math.max(1, Math.min(99, Number(archive.retentionYears) || 5)),
    dispositions: (archive.dispositions || []).slice(0, 50),
    attachments: (archive.attachments || []).slice(0, 20),
    createdBy: clip(archive.createdBy || actor.name, 100),
    createdByUid: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'archives', id), payload);
    if (payload.status === 'Menunggu Disposisi') {
      await createUnitNotificationCloud(
        {
          documentId: id,
          agendaNumber: payload.agendaNumber,
          subject: payload.subject,
          targetUnit: payload.unitPengolah,
          instruction: 'Surat baru dicatat dan menunggu disposisi / tindak lanjut unit',
          urgency: payload.urgency,
        },
        actor,
      );
    }
    await logActivityCloud(
      actor,
      'Tambah Arsip',
      `Mencatat dokumen ${payload.agendaNumber} (${payload.letterNumber}).`,
    );
    return { ...archive, id, createdByUid: actor.uid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateArchiveCloud(
  archive: ArchiveDocument,
  actor: SafeUser,
): Promise<void> {
  const path = `archives/${archive.id}`;
  const canEditAll =
    actor.role === 'admin' || actor.permissions.canCreateEditArchives;

  try {
    if (canEditAll) {
      await updateDoc(doc(db, 'archives', archive.id), {
        agendaNumber: clip(archive.agendaNumber, 60),
        letterNumber: clip(archive.letterNumber, 100),
        category: archive.category,
        classificationCode: clip(archive.classificationCode, 20),
        subject: clip(archive.subject, 300),
        senderOrRecipient: clip(archive.senderOrRecipient, 150),
        documentDate: clip(archive.documentDate, 20),
        archivedDate: clip(archive.archivedDate, 20),
        academicYear: clip(archive.academicYear, 20),
        urgency: archive.urgency,
        status: archive.status,
        physicalLocation: clip(archive.physicalLocation, 160),
        unitPengolah: clip(archive.unitPengolah, 100),
        summary: clip(archive.summary, 2000),
        retentionYears: Math.max(1, Math.min(99, Number(archive.retentionYears) || 5)),
        dispositions: (archive.dispositions || []).slice(0, 50),
        attachments: (archive.attachments || []).slice(0, 20),
        createdBy: clip(archive.createdBy, 100),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'archives', archive.id), {
        dispositions: (archive.dispositions || []).slice(0, 50),
        status: archive.status,
        updatedAt: serverTimestamp(),
      });
    }
    await logActivityCloud(
      actor,
      'Perbarui Dokumen',
      `Memperbarui arsip ${archive.agendaNumber}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteArchiveCloud(
  docItem: ArchiveDocument,
  actor: SafeUser,
): Promise<void> {
  const path = `archives/${docItem.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'archives', docItem.id));
    for (const att of docItem.attachments) {
      batch.delete(doc(db, 'attachments', att.id));
    }
    await batch.commit();
    await logActivityCloud(
      actor,
      'Hapus Arsip',
      `Menghapus arsip ${docItem.agendaNumber}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function bulkUpdateArchiveStatusCloud(
  ids: string[],
  status: ArchiveDocument['status'],
  actor: SafeUser,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const id of ids) {
      batch.update(doc(db, 'archives', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await logActivityCloud(
      actor,
      'Ubah Status Massal',
      `Mengubah ${ids.length} arsip menjadi status "${status}".`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'archives');
  }
}

export async function bulkDeleteArchivesCloud(
  docsToDelete: ArchiveDocument[],
  actor: SafeUser,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of docsToDelete) {
      batch.delete(doc(db, 'archives', item.id));
      for (const att of item.attachments) {
        batch.delete(doc(db, 'attachments', att.id));
      }
    }
    await batch.commit();
    await logActivityCloud(
      actor,
      'Hapus Arsip Massal',
      `Menghapus ${docsToDelete.length} arsip dokumen.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'archives');
  }
}

// --- Attachments (Firestore bounded <1MB) ---

export async function uploadAttachmentCloud(params: {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  actorUid: string;
}): Promise<void> {
  const id = safeId(params.id, 'att');
  const path = `attachments/${id}`;
  if (params.sizeBytes > 750000 || params.dataUrl.length > 980000) {
    throw new Error(
      'Ukuran lampiran melebihi batas penyimpanan dokumen cloud (maksimal ~700 KB per berkas).',
    );
  }
  try {
    await setDoc(doc(db, 'attachments', id), {
      id,
      name: clip(params.name, 200) || 'lampiran',
      mimeType: clip(params.mimeType, 120) || 'application/octet-stream',
      sizeBytes: params.sizeBytes,
      dataUrl: params.dataUrl,
      uploadedByUid: params.actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getAttachmentCloud(id: string): Promise<string | null> {
  const path = `attachments/${id}`;
  try {
    const snap = await getDoc(doc(db, 'attachments', id));
    if (!snap.exists()) return null;
    return (snap.data().dataUrl as string) || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteAttachmentCloud(id: string): Promise<void> {
  const path = `attachments/${id}`;
  try {
    await deleteDoc(doc(db, 'attachments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resolvePreviewTargetCloud(
  docItem: ArchiveDocument,
  settings: InstitutionSettings,
  preferredAttachment?: DocumentAttachment,
): Promise<PreviewTarget> {
  const targetAtt = preferredAttachment || docItem.attachments[0];

  if (targetAtt) {
    // Seed sample attachments always regenerate dynamically so upgraded Kop Surat & templates appear immediately
    if (!targetAtt.id.startsWith('att-seed-')) {
      let cloudDataUrl: string | null = null;
      try {
        cloudDataUrl = await getAttachmentCloud(targetAtt.id);
      } catch {
        cloudDataUrl = null;
      }
      if (cloudDataUrl) {
        return {
          name: targetAtt.name,
          mimeType: targetAtt.mimeType,
          sizeBytes: targetAtt.sizeBytes,
          uploadedAt: targetAtt.uploadedAt,
          dataUrl: cloudDataUrl,
          subtitle: `${docItem.agendaNumber} · ${docItem.letterNumber}`,
          archiveDoc: docItem,
          institutionSettings: settings,
          isGeneratedOfficial: false,
        };
      }
    }

    // Fallback: generate official PDF & HTML for seed items or missing attachment payloads
    const fallbackDataUrl = buildOfficialArchivePdfDataUrl(docItem, settings);
    return {
      name: targetAtt.name.toLowerCase().endsWith('.pdf')
        ? targetAtt.name
        : buildSampleAttachmentFilename(docItem),
      mimeType: 'application/pdf',
      sizeBytes: dataUrlToBlob(fallbackDataUrl).size,
      uploadedAt: targetAtt.uploadedAt || docItem.archivedDate,
      dataUrl: fallbackDataUrl,
      subtitle: `${docItem.agendaNumber} · ${docItem.letterNumber}`,
      archiveDoc: docItem,
      institutionSettings: settings,
      isGeneratedOfficial: true,
    };
  }

  const officialPdfDataUrl = buildOfficialArchivePdfDataUrl(docItem, settings);
  return {
    name: buildSampleAttachmentFilename(docItem),
    mimeType: 'application/pdf',
    sizeBytes: dataUrlToBlob(officialPdfDataUrl).size,
    uploadedAt: docItem.archivedDate,
    dataUrl: officialPdfDataUrl,
    subtitle: `${docItem.agendaNumber} · ${docItem.letterNumber}`,
    archiveDoc: docItem,
    institutionSettings: settings,
    isGeneratedOfficial: true,
  };
}

// --- Classifications & Settings ---

export async function addClassificationCloud(
  cls: ClassificationCode,
  actor: SafeUser,
): Promise<void> {
  const code = safeId(cls.code, 'cls').slice(0, 20);
  const path = `classifications/${code}`;
  try {
    await setDoc(doc(db, 'classifications', code), {
      code,
      title: clip(cls.title, 150),
      activeYears: Math.max(1, Math.min(99, Number(cls.activeYears) || 2)),
      inactiveYears: Math.max(0, Math.min(99, Number(cls.inactiveYears) || 3)),
      finalAction: cls.finalAction,
      description: clip(cls.description, 500),
      updatedAt: serverTimestamp(),
    });
    await logActivityCloud(
      actor,
      'Tambah Klasifikasi',
      `Menambahkan kode klasifikasi ${code} (${cls.title}).`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteClassificationCloud(
  code: string,
  actor: SafeUser,
): Promise<void> {
  const path = `classifications/${code}`;
  try {
    await deleteDoc(doc(db, 'classifications', code));
    await logActivityCloud(
      actor,
      'Hapus Klasifikasi',
      `Menghapus kode klasifikasi ${code}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSettingsCloud(
  settings: InstitutionSettings,
  actor: SafeUser,
): Promise<void> {
  const path = 'settings/institution';
  try {
    await setDoc(doc(db, 'settings', 'institution'), {
      schoolName: clip(settings.schoolName, 160) || 'Lembaga Pendidikan',
      npsn: clip(settings.npsn, 30),
      address: clip(settings.address, 250),
      phone: clip(settings.phone, 50),
      email: clip(settings.email, 120),
      principalName: clip(settings.principalName, 120),
      principalNip: clip(settings.principalNip, 60),
      headOfTuName: clip(settings.headOfTuName, 120),
      headOfTuNip: clip(settings.headOfTuNip, 60),
      updatedAt: serverTimestamp(),
    });
    await logActivityCloud(
      actor,
      'Ubah Profil Lembaga',
      `Memperbarui profil "${settings.schoolName}".`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function importBackupCloud(
  payload: {
    documents: ArchiveDocument[];
    classifications?: ClassificationCode[];
    settings?: InstitutionSettings;
  },
  actor: SafeUser,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of payload.documents.slice(0, 150)) {
      const id = safeId(item.id, 'doc');
      batch.set(doc(db, 'archives', id), {
        id,
        agendaNumber: clip(item.agendaNumber, 60),
        letterNumber: clip(item.letterNumber, 100),
        category: item.category || 'surat_masuk',
        classificationCode: clip(item.classificationCode, 20) || '421',
        subject: clip(item.subject, 300),
        senderOrRecipient: clip(item.senderOrRecipient, 150),
        documentDate: clip(item.documentDate, 20),
        archivedDate: clip(item.archivedDate, 20),
        academicYear: clip(item.academicYear, 20) || '2026/2027',
        urgency: item.urgency || 'Biasa',
        status: item.status || 'Menunggu Disposisi',
        physicalLocation: clip(item.physicalLocation, 160),
        unitPengolah: clip(item.unitPengolah, 100) || 'Tata Usaha Umum',
        summary: clip(item.summary, 2000),
        retentionYears: Math.max(1, Math.min(99, Number(item.retentionYears) || 5)),
        dispositions: (item.dispositions || []).slice(0, 50),
        attachments: (item.attachments || []).slice(0, 20),
        createdBy: clip(item.createdBy || actor.name, 100),
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (Array.isArray(payload.classifications)) {
      for (const cls of payload.classifications.slice(0, 50)) {
        const code = safeId(cls.code, 'cls').slice(0, 20);
        batch.set(doc(db, 'classifications', code), {
          code,
          title: clip(cls.title, 150),
          activeYears: Math.max(1, Math.min(99, Number(cls.activeYears) || 2)),
          inactiveYears: Math.max(0, Math.min(99, Number(cls.inactiveYears) || 3)),
          finalAction: cls.finalAction || 'Dinilai Kembali',
          description: clip(cls.description, 500),
          updatedAt: serverTimestamp(),
        });
      }
    }
    if (payload.settings) {
      batch.set(doc(db, 'settings', 'institution'), {
        schoolName: clip(payload.settings.schoolName, 160) || 'Lembaga Pendidikan',
        npsn: clip(payload.settings.npsn, 30),
        address: clip(payload.settings.address, 250),
        phone: clip(payload.settings.phone, 50),
        email: clip(payload.settings.email, 120),
        principalName: clip(payload.settings.principalName, 120),
        principalNip: clip(payload.settings.principalNip, 60),
        headOfTuName: clip(payload.settings.headOfTuName, 120),
        headOfTuNip: clip(payload.settings.headOfTuNip, 60),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await logActivityCloud(
      actor,
      'Impor Cadangan',
      `Memulihkan ${payload.documents.length} arsip ke Firestore.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'archives');
  }
}

export async function resetSeedCloud(
  currentDocs: ArchiveDocument[],
  actor: SafeUser,
  settings: InstitutionSettings = DEFAULT_INSTITUTION_SETTINGS,
): Promise<void> {
  try {
    // Batch 1: Delete existing archives & their attachments before writing fresh documents
    if (currentDocs.length > 0) {
      let deleteBatch = writeBatch(db);
      let ops = 0;
      for (const oldDoc of currentDocs) {
        deleteBatch.delete(doc(db, 'archives', oldDoc.id));
        ops++;
        for (const att of oldDoc.attachments) {
          deleteBatch.delete(doc(db, 'attachments', att.id));
          ops++;
          if (ops >= 400) {
            await deleteBatch.commit();
            deleteBatch = writeBatch(db);
            ops = 0;
          }
        }
        if (ops >= 400) {
          await deleteBatch.commit();
          deleteBatch = writeBatch(db);
          ops = 0;
        }
      }
      if (ops > 0) {
        await deleteBatch.commit();
      }
    }

    // Batch 2: Write fresh seed archives, generated PDF attachments, classifications & settings
    const stamp = Date.now();
    const seedBatch = writeBatch(db);
    SEED_DOCUMENTS.forEach((seed, index) => {
      const { docPayload, attachmentRecord } = buildSeedDocumentWithAttachments(
        seed,
        DEFAULT_INSTITUTION_SETTINGS,
        stamp,
        index,
      );
      seedBatch.set(doc(db, 'archives', seed.id), {
        ...docPayload,
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      seedBatch.set(doc(db, 'attachments', attachmentRecord.id), {
        id: attachmentRecord.id,
        name: attachmentRecord.name,
        mimeType: attachmentRecord.mimeType,
        sizeBytes: attachmentRecord.sizeBytes,
        dataUrl: attachmentRecord.dataUrl,
        uploadedByUid: actor.uid,
        createdAt: serverTimestamp(),
      });
    });
    for (const cls of DEFAULT_CLASSIFICATIONS) {
      seedBatch.set(doc(db, 'classifications', cls.code), {
        ...cls,
        updatedAt: serverTimestamp(),
      });
    }
    seedBatch.set(doc(db, 'settings', 'institution'), {
      ...DEFAULT_INSTITUTION_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await seedBatch.commit();
    await logActivityCloud(
      actor,
      'Reset Data Awal',
      `Mengembalikan data cloud ke contoh awal Tata Usaha (${settings.schoolName}).`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'archives');
  }
}

// --- Admin Access Management ---

export async function fetchAccessDashboardCloud(): Promise<{
  users: SafeUser[];
  invites: AccessInvite[];
  requests: AccessRequest[];
  logs: AccessLogEntry[];
}> {
  try {
    const [usersSnap, invitesSnap, reqsSnap, logsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'access_invites'), limit(100))),
      getDocs(query(collection(db, 'access_requests'), limit(50))),
      getDocs(
        query(
          collection(db, 'access_logs'),
          orderBy('timestamp', 'desc'),
          limit(30),
        ),
      ),
    ]);

    const users: SafeUser[] = usersSnap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        username: data.username,
        name: data.name || '',
        email: data.email || '',
        unit: data.unit || '',
        role: data.role || 'viewer',
        active: Boolean(data.active),
        permissions: sanitizePermissions(data.role || 'viewer', data.permissions),
        inviteId: data.inviteId,
        createdAt: formatFirestoreTimestamp(data.createdAt),
        lastLoginAt: data.lastLoginAt
          ? formatFirestoreTimestamp(data.lastLoginAt)
          : undefined,
      };
    });

    const invites: AccessInvite[] = invitesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: data.email || '',
        name: data.name || '',
        unit: data.unit || '',
        role: data.role || 'operator',
        active: Boolean(data.active),
        permissions: sanitizePermissions(data.role || 'operator', data.permissions),
        invitedByUid: data.invitedByUid || '',
        createdAt: formatFirestoreTimestamp(data.createdAt),
      };
    });

    const requests: AccessRequest[] = reqsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          name: data.name || '',
          email: data.email || '',
          unit: data.unit || '',
          note: data.note || '',
          status: data.status || 'pending',
          createdAt: formatFirestoreTimestamp(data.createdAt),
        };
      })
      .filter((r) => r.status === 'pending');

    const logs: AccessLogEntry[] = logsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: data.actorUid || '',
        actorName: data.actorName || '',
        actorEmail: data.actorEmail || '',
        action: data.action || '',
        detail: data.detail || '',
        timestamp: formatFirestoreTimestamp(data.timestamp),
      };
    });

    return { users, invites, requests, logs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function createAccessInviteCloud(
  payload: {
    email: string;
    name: string;
    unit: string;
    role: UserRole;
    active: boolean;
    permissions: UserPermissions;
  },
  actor: SafeUser,
): Promise<void> {
  const email = clip(payload.email.toLowerCase(), 120);
  const id = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `access_invites/${id}`;
  try {
    await setDoc(doc(db, 'access_invites', id), {
      id,
      email,
      name: clip(payload.name, 100),
      unit: clip(payload.unit, 80),
      role: payload.role,
      active: payload.active,
      permissions: sanitizePermissions(payload.role, payload.permissions),
      invitedByUid: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivityCloud(
      actor,
      'Undang Pengguna',
      `Memberikan izin akses "${payload.role}" untuk ${email}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccessInviteCloud(
  id: string,
  payload: {
    name: string;
    unit: string;
    role: UserRole;
    active: boolean;
    permissions: UserPermissions;
  },
  actor: SafeUser,
): Promise<void> {
  const path = `access_invites/${id}`;
  try {
    await updateDoc(doc(db, 'access_invites', id), {
      name: clip(payload.name, 100),
      unit: clip(payload.unit, 80),
      role: payload.role,
      active: payload.active,
      permissions: sanitizePermissions(payload.role, payload.permissions),
      updatedAt: serverTimestamp(),
    });
    await logActivityCloud(
      actor,
      'Ubah Undangan',
      `Memperbarui izin undangan ${payload.name}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccessInviteCloud(
  invite: AccessInvite,
  actor: SafeUser,
): Promise<void> {
  const path = `access_invites/${invite.id}`;
  try {
    await deleteDoc(doc(db, 'access_invites', invite.id));
    await logActivityCloud(
      actor,
      'Hapus Undangan',
      `Mencabut undangan akses untuk ${invite.email}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createStaffAccountCloud(
  payload: {
    username: string;
    email: string;
    password: string;
    name: string;
    unit: string;
    role: UserRole;
    active: boolean;
    permissions: UserPermissions;
  },
  actor: SafeUser,
): Promise<void> {
  const cleanEmail = clip(payload.email.toLowerCase(), 120);
  const cleanUsername = clip(
    payload.username.toLowerCase().replace(/[^a-z0-9._-]/g, ''),
    60,
  );
  const uid = await createAuthUserViaSecondaryApp(
    cleanEmail,
    payload.password,
    payload.name,
  );
  const cleanPerms = sanitizePermissions(payload.role, payload.permissions);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid), {
      uid,
      username: cleanUsername || cleanEmail.split('@')[0],
      name: clip(payload.name, 100),
      email: cleanEmail,
      unit: clip(payload.unit, 80) || 'Tata Usaha Umum',
      role: payload.role,
      active: payload.active,
      permissions: cleanPerms,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (payload.role === 'admin' && payload.active) {
      batch.set(doc(db, 'admins', uid), {
        uid,
        email: cleanEmail,
        grantedBy: actor.uid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await logActivityCloud(
      actor,
      'Buat Akun Staf',
      `Membuat akun login ${cleanUsername || cleanEmail} (${payload.role}).`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

export async function updateUserAccessCloud(
  targetUser: SafeUser,
  updates: {
    username?: string;
    name: string;
    unit: string;
    role: UserRole;
    active: boolean;
    permissions: UserPermissions;
  },
  actor: SafeUser,
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  const nextPerms = sanitizePermissions(updates.role, updates.permissions);
  try {
    const existingAdminSnap = await getDoc(doc(db, 'admins', targetUser.uid));
    const batch = writeBatch(db);
    const updatePayload: Record<string, unknown> = {
      name: clip(updates.name, 100) || targetUser.name || 'Staf Tata Usaha',
      unit: clip(updates.unit, 80) || targetUser.unit || 'Tata Usaha Umum',
      role: updates.role,
      active: updates.active,
      permissions: nextPerms,
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.username === 'string' && updates.username.trim()) {
      updatePayload.username = clip(
        updates.username.toLowerCase().replace(/[^a-z0-9._-]/g, ''),
        60,
      );
    }
    batch.update(doc(db, 'users', targetUser.uid), updatePayload);

    if (updates.role === 'admin' && updates.active) {
      if (!existingAdminSnap.exists()) {
        batch.set(doc(db, 'admins', targetUser.uid), {
          uid: targetUser.uid,
          email: targetUser.email,
          grantedBy: actor.uid,
          createdAt: serverTimestamp(),
        });
      }
    } else if (existingAdminSnap.exists() && targetUser.uid !== actor.uid) {
      batch.delete(doc(db, 'admins', targetUser.uid));
    }

    await batch.commit();
    await logActivityCloud(
      actor,
      'Ubah Akses Pengguna',
      `Mengubah peran ${targetUser.email} menjadi ${updates.role} (${
        updates.active ? 'Diizinkan' : 'Dinonaktifkan'
      }).`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserCloud(
  targetUser: SafeUser,
  actor: SafeUser,
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', targetUser.uid));
    batch.delete(doc(db, 'admins', targetUser.uid));
    await batch.commit();
    await logActivityCloud(
      actor,
      'Hapus Pengguna',
      `Menghapus akun akses ${targetUser.email}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function approveAccessRequestCloud(
  reqItem: AccessRequest,
  config: { role: UserRole; permissions: UserPermissions },
  actor: SafeUser,
): Promise<void> {
  const cleanPerms = sanitizePermissions(config.role, config.permissions);
  const cleanEmail =
    clip(reqItem.email.toLowerCase(), 120) || 'pengguna@smkn8padjajaran.sch.id';
  const cleanName = clip(reqItem.name, 100) || cleanEmail.split('@')[0] || 'Staf Tata Usaha';
  const cleanUnit = clip(reqItem.unit, 80) || 'Tata Usaha Umum';

  try {
    const [existingUserSnap, existingAdminSnap, existingReqSnap] =
      await Promise.all([
        getDoc(doc(db, 'users', reqItem.uid)),
        getDoc(doc(db, 'admins', reqItem.uid)),
        getDoc(doc(db, 'access_requests', reqItem.uid)),
      ]);

    const batch = writeBatch(db);
    if (existingUserSnap.exists()) {
      batch.update(doc(db, 'users', reqItem.uid), {
        name: cleanName,
        unit: cleanUnit,
        role: config.role,
        active: true,
        permissions: cleanPerms,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'users', reqItem.uid), {
        uid: reqItem.uid,
        username: cleanEmail.split('@')[0].slice(0, 60),
        name: cleanName,
        email: cleanEmail,
        unit: cleanUnit,
        role: config.role,
        active: true,
        permissions: cleanPerms,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (config.role === 'admin') {
      if (!existingAdminSnap.exists()) {
        batch.set(doc(db, 'admins', reqItem.uid), {
          uid: reqItem.uid,
          email: cleanEmail,
          grantedBy: actor.uid,
          createdAt: serverTimestamp(),
        });
      }
    } else if (existingAdminSnap.exists() && reqItem.uid !== actor.uid) {
      batch.delete(doc(db, 'admins', reqItem.uid));
    }

    if (existingReqSnap.exists()) {
      batch.update(doc(db, 'access_requests', reqItem.uid), {
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await logActivityCloud(
      actor,
      'Setujui Permintaan Akses',
      `Menyetujui ${cleanEmail} sebagai ${config.role}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${reqItem.uid}`);
  }
}

export async function rejectAccessRequestCloud(
  reqItem: AccessRequest,
  actor: SafeUser,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'access_requests', reqItem.uid), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
    await logActivityCloud(
      actor,
      'Tolak Permintaan Akses',
      `Menolak permintaan akses dari ${reqItem.email}.`,
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `access_requests/${reqItem.uid}`,
    );
  }
}

// --- Real-Time Unit & Disposition Notifications ---

export async function createUnitNotificationCloud(
  params: {
    documentId: string;
    agendaNumber: string;
    subject: string;
    targetUnit: string;
    instruction: string;
    deadline?: string;
    urgency: ArchiveDocument['urgency'];
  },
  actor: SafeUser,
): Promise<void> {
  const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      documentId: safeId(params.documentId, 'doc'),
      agendaNumber: clip(params.agendaNumber, 60) || 'AGD',
      subject: clip(params.subject, 300) || 'Dokumen Disposisi',
      targetUnit: clip(params.targetUnit, 100) || 'Tata Usaha Umum',
      instruction: clip(params.instruction, 200) || 'Tindak lanjuti surat',
      urgency: params.urgency || 'Biasa',
      createdBy: clip(actor.name, 100) || 'Tata Usaha',
      createdByUid: actor.uid,
      readByUids: [actor.uid],
      createdAt: serverTimestamp(),
    };
    if (params.deadline && params.deadline.trim()) {
      payload.deadline = clip(params.deadline, 20);
    }
    await setDoc(doc(db, 'notifications', id), payload);
  } catch (error) {
    console.warn('Gagal mengirim notifikasi unit:', error);
  }
}

export function subscribeNotificationsCloud(
  onData: (list: UnitNotification[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: UnitNotification[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          documentId: data.documentId || '',
          agendaNumber: data.agendaNumber || '',
          subject: data.subject || '',
          targetUnit: data.targetUnit || 'Tata Usaha Umum',
          instruction: data.instruction || '',
          deadline: data.deadline || undefined,
          urgency: data.urgency || 'Biasa',
          createdBy: data.createdBy || '',
          createdByUid: data.createdByUid || '',
          readByUids: Array.isArray(data.readByUids) ? data.readByUids : [],
          createdAt: formatFirestoreTimestamp(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function markNotificationReadCloud(
  notifId: string,
  uid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notifId), {
      readByUids: arrayUnion(uid),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export async function markAllNotificationsReadCloud(
  notifs: UnitNotification[],
  uid: string,
): Promise<void> {
  const unread = notifs.filter((n) => !n.readByUids.includes(uid));
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of unread.slice(0, 40)) {
      batch.update(doc(db, 'notifications', item.id), {
        readByUids: arrayUnion(uid),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}
