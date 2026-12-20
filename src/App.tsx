import { onAuthStateChanged, signOut } from 'firebase/auth';
import { FilePlus2, Menu } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AccessManagementView } from './components/AccessManagementView';
import { ArchiveTable } from './components/ArchiveTable';
import { ClassificationsView } from './components/ClassificationsView';
import { DispositionsView } from './components/DispositionsView';
import { DocumentDetailDrawer } from './components/DocumentDetailDrawer';
import { DocumentFormModal } from './components/DocumentFormModal';
import {
  DocumentPreviewModal,
  PreviewTarget,
} from './components/DocumentPreviewModal';
import { LoginGate } from './components/LoginGate';
import { NotificationBell } from './components/NotificationBell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PrintDispositionSheet } from './components/PrintDispositionSheet';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import {
  DEFAULT_CLASSIFICATIONS,
  DEFAULT_INSTITUTION_SETTINGS,
} from './constants/archiveData';
import { auth } from './firebase';
import {
  AccessRequest,
  ActiveNavSection,
  ArchiveDocument,
  ClassificationCode,
  DispositionEntry,
  DocumentAttachment,
  DocumentCategory,
  DocumentStatus,
  InstitutionSettings,
  SafeUser,
  UnitNotification,
} from './types/archive';
import {
  AuthResolutionResult,
  addClassificationCloud,
  bulkDeleteArchivesCloud,
  bulkUpdateArchiveStatusCloud,
  createArchiveCloud,
  deleteArchiveCloud,
  deleteClassificationCloud,
  importBackupCloud,
  logActivityCloud,
  markAllNotificationsReadCloud,
  markNotificationReadCloud,
  resetSeedCloud,
  resolveAuthenticatedUser,
  resolvePreviewTargetCloud,
  saveSettingsCloud,
  seedSampleArchivesCloud,
  subscribeArchivesCloud,
  subscribeClassificationsCloud,
  subscribeNotificationsCloud,
  subscribeSettingsCloud,
  updateArchiveCloud,
} from './utils/firestoreService';
import { formatDateId } from './utils/formatters';
import { triggerDataUrlDownload } from './utils/pdfGenerator';

const SECTION_TITLES: Record<ActiveNavSection, string> = {
  dashboard: 'Beranda',
  archives: 'Buku Agenda & Daftar Arsip',
  dispositions: 'Antrean Disposisi Surat',
  classifications: 'Klasifikasi & Jadwal Retensi',
  access: 'Pengguna & Hak Akses',
  settings: 'Profil Lembaga & Cadangan',
};

type GateState =
  | { phase: 'signed_out' }
  | { phase: 'checking' }
  | { phase: 'deactivated'; email: string }
  | {
      phase: 'unauthorized';
      info: Extract<AuthResolutionResult, { status: 'unauthorized' }>;
    };

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(null);
  const [gateState, setGateState] = useState<GateState>({ phase: 'checking' });
  const [authError, setAuthError] = useState<string | null>(null);

  const [documents, setDocuments] = useState<ArchiveDocument[]>([]);
  const [notifications, setNotifications] = useState<UnitNotification[]>([]);
  const [classifications, setClassifications] = useState<ClassificationCode[]>(
    DEFAULT_CLASSIFICATIONS,
  );
  const [settings, setSettings] = useState<InstitutionSettings>(
    DEFAULT_INSTITUTION_SETTINGS,
  );

  const [activeSection, setActiveSection] =
    useState<ActiveNavSection>('dashboard');
  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | 'all'>(
    'all',
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingDocument, setEditingDocument] =
    useState<ArchiveDocument | null>(null);
  const [defaultFormCategory, setDefaultFormCategory] =
    useState<DocumentCategory>('surat_masuk');
  const [printingDocument, setPrintingDocument] =
    useState<ArchiveDocument | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setAuthError(null);
      if (!fbUser) {
        setCurrentUser(null);
        setDocuments([]);
        setNotifications([]);
        setGateState({ phase: 'signed_out' });
        setAuthReady(true);
        return;
      }

      setGateState({ phase: 'checking' });
      try {
        const res = await resolveAuthenticatedUser(fbUser);
        if (res.status === 'authorized') {
          setCurrentUser(res.user);
        } else if (res.status === 'deactivated') {
          setCurrentUser(null);
          setGateState({ phase: 'deactivated', email: res.user.email });
        } else {
          setCurrentUser(null);
          setGateState({ phase: 'unauthorized', info: res });
        }
      } catch (err) {
        setCurrentUser(null);
        setGateState({ phase: 'signed_out' });
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Gagal memverifikasi akses akun Firebase.',
        );
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const currentUid = currentUser?.uid || null;
  const canViewArchives =
    currentUser?.role === 'admin' ||
    Boolean(currentUser?.permissions.canViewArchives);

  // Real-time Firestore Subscriptions (strictly gated on authReady & active user)
  useEffect(() => {
    if (!authReady || !currentUid) return;

    const unsubClassifications = subscribeClassificationsCloud(
      (list) => setClassifications(list),
      (err) => showToast(err.message),
    );
    const unsubSettings = subscribeSettingsCloud(
      (s) => setSettings(s),
      (err) => showToast(err.message),
    );
    const unsubArchives = canViewArchives
      ? subscribeArchivesCloud(
          (docs) => setDocuments(docs),
          (err) => showToast(err.message),
        )
      : () => {};
    const unsubNotifications = canViewArchives
      ? subscribeNotificationsCloud(
          (list) => setNotifications(list),
          (err) => showToast(err.message),
        )
      : () => {};

    return () => {
      unsubClassifications();
      unsubSettings();
      unsubArchives();
      unsubNotifications();
    };
  }, [authReady, currentUid, canViewArchives]);

  const handleLogout = async () => {
    if (currentUser) {
      await logActivityCloud(
        currentUser,
        'Keluar Sistem',
        'Pengguna keluar dari sesi cloud ArsipTU.',
      );
    }
    await signOut(auth);
    setSelectedDocId(null);
    setNotifications([]);
    setIsFormModalOpen(false);
    setPrintingDocument(null);
    setPreviewTarget(null);
    setActiveSection('dashboard');
  };

  const handleRecheckSession = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) return;
    await fbUser.reload();
    setGateState({ phase: 'checking' });
    const res = await resolveAuthenticatedUser(fbUser);
    if (res.status === 'authorized') {
      setCurrentUser(res.user);
    } else if (res.status === 'deactivated') {
      setCurrentUser(null);
      setGateState({ phase: 'deactivated', email: res.user.email });
    } else {
      setCurrentUser(null);
      setGateState({ phase: 'unauthorized', info: res });
    }
  };

  const handleRequestSubmitted = (req: AccessRequest) => {
    if (gateState.phase === 'unauthorized') {
      setGateState({
        phase: 'unauthorized',
        info: { ...gateState.info, existingRequest: req },
      });
    }
  };

  const selectedDocument = useMemo(
    () => documents.find((d) => d.id === selectedDocId) || null,
    [documents, selectedDocId],
  );

  const pendingDispositionsCount = useMemo(
    () =>
      documents.filter(
        (d) =>
          d.status === 'Menunggu Disposisi' ||
          d.status === 'Dalam Proses' ||
          d.dispositions.some((disp) => !disp.completed),
      ).length,
    [documents],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1B33] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-sm font-semibold text-white">
            Menyiapkan Sistem ArsipTU...
          </p>
          <p className="text-xs text-blue-200/80">
            Bagian Tata Usaha · SMK Negeri 8 Padjajaran
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginGate
        authState={gateState}
        authError={authError}
        onRecheckSession={handleRecheckSession}
        onRequestSubmitted={handleRequestSubmitted}
      />
    );
  }

  const canCreateEditArchives =
    currentUser.role === 'admin' ||
    currentUser.permissions.canCreateEditArchives;
  const canDeleteArchives =
    currentUser.role === 'admin' || currentUser.permissions.canDeleteArchives;
  const canManageDispositions =
    currentUser.role === 'admin' ||
    currentUser.permissions.canManageDispositions;
  const canManageClassifications =
    currentUser.role === 'admin' ||
    currentUser.permissions.canManageClassifications;
  const canExportData =
    currentUser.role === 'admin' || currentUser.permissions.canExportData;

  const handleNavigate = (
    section: ActiveNavSection,
    catFilter?: DocumentCategory | 'all',
  ) => {
    if (section === 'access' && currentUser.role !== 'admin') return;
    setActiveSection(section);
    if (catFilter) {
      setCategoryFilter(catFilter);
    }
  };

  const handleOpenNewModal = (initialCat: DocumentCategory = 'surat_masuk') => {
    if (!canCreateEditArchives) return;
    setEditingDocument(null);
    setDefaultFormCategory(initialCat);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (doc: ArchiveDocument) => {
    if (!canCreateEditArchives) return;
    setEditingDocument(doc);
    setIsFormModalOpen(true);
  };

  const handleSaveDocument = async (docItem: ArchiveDocument, isEdit: boolean) => {
    try {
      if (isEdit) {
        await updateArchiveCloud(docItem, currentUser);
        showToast(`Arsip ${docItem.agendaNumber} diperbarui di cloud.`);
      } else {
        const created = await createArchiveCloud(docItem, currentUser);
        setSelectedDocId(created.id);
        showToast(`Dokumen ${created.agendaNumber} tersimpan ke cloud.`);
      }
      setIsFormModalOpen(false);
      setEditingDocument(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan arsip.');
    }
  };

  const handleUpdateDocument = async (updated: ArchiveDocument) => {
    try {
      await updateArchiveCloud(updated, currentUser);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memperbarui dokumen.',
      );
    }
  };

  const handleDeleteDocument = async (id: string) => {
    const target = documents.find((d) => d.id === id);
    if (!target) return;
    try {
      await deleteArchiveCloud(target, currentUser);
      if (selectedDocId === id) {
        setSelectedDocId(null);
      }
      showToast('Catatan arsip dihapus dari cloud.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus arsip.');
    }
  };

  const handleBulkUpdateStatus = async (ids: string[], status: DocumentStatus) => {
    try {
      await bulkUpdateArchiveStatusCloud(ids, status, currentUser);
      showToast(`${ids.length} dokumen diperbarui ke status "${status}".`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memperbarui status.',
      );
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    const toDelete = documents.filter((d) => ids.includes(d.id));
    try {
      await bulkDeleteArchivesCloud(toDelete, currentUser);
      if (selectedDocId && ids.includes(selectedDocId)) {
        setSelectedDocId(null);
      }
      showToast(`${ids.length} dokumen dihapus dari cloud.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus arsip.');
    }
  };

  const handleToggleDisposition = async (docId: string, dispId: string) => {
    const target = documents.find((d) => d.id === docId);
    if (!target) return;
    const updatedDisps = target.dispositions.map((d) =>
      d.id === dispId
        ? {
            ...d,
            completed: !d.completed,
            completedAt: !d.completed
              ? new Date().toISOString().slice(0, 10)
              : undefined,
          }
        : d,
    );
    const allDone =
      updatedDisps.length > 0 && updatedDisps.every((d) => d.completed);
    await handleUpdateDocument({
      ...target,
      status:
        allDone && target.status === 'Dalam Proses' ? 'Selesai' : target.status,
      dispositions: updatedDisps,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddClassification = async (cls: ClassificationCode) => {
    try {
      await addClassificationCloud(cls, currentUser);
      showToast(`Kode klasifikasi ${cls.code} ditambahkan ke cloud.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menambah klasifikasi.',
      );
    }
  };

  const handleDeleteClassification = async (code: string) => {
    try {
      await deleteClassificationCloud(code, currentUser);
      showToast(`Kode klasifikasi ${code} dihapus.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menghapus klasifikasi.',
      );
    }
  };

  const handleSaveSettings = async (updated: InstitutionSettings) => {
    try {
      await saveSettingsCloud(updated, currentUser);
      showToast('Profil lembaga tersimpan di cloud.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menyimpan profil lembaga.',
      );
    }
  };

  const handleImportBackup = async (data: {
    documents: ArchiveDocument[];
    classifications?: ClassificationCode[];
    settings?: InstitutionSettings;
  }) => {
    try {
      await importBackupCloud(data, currentUser);
      showToast(`Berhasil mengimpor ${data.documents.length} arsip ke cloud.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengimpor cadangan data.',
      );
    }
  };

  const handleResetSeed = async () => {
    try {
      await resetSeedCloud(documents, currentUser, settings);
      setSelectedDocId(null);
      showToast('Data cloud dikembalikan ke contoh awal.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mereset data.');
    }
  };

  const handleSeedSamples = async () => {
    try {
      await seedSampleArchivesCloud(currentUser, settings);
      showToast('8 contoh arsip Tata Usaha beserta berkas PDF berhasil dimuat ke cloud.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat contoh.');
    }
  };

  const handlePreviewDocument = async (
    docItem: ArchiveDocument,
    att?: DocumentAttachment,
  ) => {
    try {
      const target = await resolvePreviewTargetCloud(docItem, settings, att);
      setPreviewTarget(target);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal membuka pratinjau dokumen.',
      );
    }
  };

  const handleDownloadDocument = async (
    docItem: ArchiveDocument,
    att?: DocumentAttachment,
  ) => {
    try {
      const target = await resolvePreviewTargetCloud(docItem, settings, att);
      triggerDataUrlDownload(target.dataUrl, target.name);
      showToast(`Mengunduh berkas ${target.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengunduh berkas arsip.',
      );
    }
  };

  const handleCopyDispositionReminder = async (
    docItem: ArchiveDocument,
    disp: DispositionEntry,
  ) => {
    const lines = [
      `[DISPOSISI ARSIPTU · ${settings.schoolName.toUpperCase()}]`,
      `No. Agenda: ${docItem.agendaNumber} (${docItem.letterNumber})`,
      `Perihal: ${docItem.subject}`,
      `Unit Tujuan: ${disp.toUnit}`,
      `Instruksi: ${disp.instruction}`,
      disp.deadline ? `Batas Waktu: ${formatDateId(disp.deadline)}` : '',
      disp.notes ? `Catatan: ${disp.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      showToast(`Info disposisi untuk ${disp.toUnit} disalin ke papan klip.`);
    } catch {
      showToast('Tidak dapat menyalin otomatis di browser ini.');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F3F5F8] text-slate-800">
      <Sidebar
        activeSection={activeSection}
        onNavigate={(sec) => handleNavigate(sec)}
        pendingDispositionsCount={pendingDispositionsCount}
        totalDocumentsCount={documents.length}
        settings={settings}
        currentUser={currentUser}
        onLogout={handleLogout}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-sm whitespace-nowrap"
            >
              <span className="text-slate-500 truncate max-w-[160px] sm:max-w-none">
                Tata Usaha
              </span>
              <span className="text-slate-400" aria-hidden="true">
                /
              </span>
              <span className="text-slate-900 font-semibold truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {canViewArchives && (
              <NotificationBell
                notifications={notifications}
                currentUser={currentUser}
                onOpenDocument={(docId) => setSelectedDocId(docId)}
                onMarkRead={(notifId) =>
                  void markNotificationReadCloud(notifId, currentUser.uid)
                }
                onMarkAllRead={() =>
                  void markAllNotificationsReadCloud(
                    notifications,
                    currentUser.uid,
                  )
                }
              />
            )}
            {canCreateEditArchives && (
              <button
                type="button"
                onClick={() => handleOpenNewModal('surat_masuk')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Tambah Arsip</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-7 max-w-[1360px] w-full mx-auto no-print">
          {activeSection !== 'dashboard' && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <OverviewDashboard
              userName={currentUser.name}
              settings={settings}
              documents={documents}
              classifications={classifications}
              canCreateArchive={canCreateEditArchives}
              onSelectDocument={(doc) => setSelectedDocId(doc.id)}
              onPreviewDocument={(doc) => handlePreviewDocument(doc)}
              onDownloadDocument={(doc) => handleDownloadDocument(doc)}
              onQuickCreateCategory={(cat) => handleOpenNewModal(cat)}
              onNavigate={handleNavigate}
              onSeedSamples={handleSeedSamples}
            />
          )}

          {activeSection === 'archives' && canViewArchives && (
            <ArchiveTable
              documents={documents}
              categoryFilter={categoryFilter}
              canCreateEdit={canCreateEditArchives}
              canDelete={canDeleteArchives}
              canManageDispositions={canManageDispositions}
              canExport={canExportData}
              onCategoryChange={setCategoryFilter}
              onSelectDocument={(doc) => setSelectedDocId(doc.id)}
              onPreviewDocument={(doc) => handlePreviewDocument(doc)}
              onDownloadDocument={(doc) => handleDownloadDocument(doc)}
              onOpenNewModal={() => handleOpenNewModal('surat_masuk')}
              onSeedSamples={handleSeedSamples}
              onBulkUpdateStatus={handleBulkUpdateStatus}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeSection === 'dispositions' && canViewArchives && (
            <DispositionsView
              documents={documents}
              canManageDispositions={canManageDispositions}
              onSelectDocument={(doc) => setSelectedDocId(doc.id)}
              onToggleDisposition={handleToggleDisposition}
              onCopyReminder={handleCopyDispositionReminder}
            />
          )}

          {activeSection === 'classifications' && (
            <ClassificationsView
              classifications={classifications}
              documents={documents}
              canManageClassifications={canManageClassifications}
              onAddClassification={handleAddClassification}
              onDeleteClassification={handleDeleteClassification}
            />
          )}

          {activeSection === 'access' && currentUser.role === 'admin' && (
            <AccessManagementView
              currentUser={currentUser}
              onNotify={showToast}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              currentUser={currentUser}
              settings={settings}
              documents={documents}
              classifications={classifications}
              onSaveSettings={handleSaveSettings}
              onImportBackup={handleImportBackup}
              onResetSeed={handleResetSeed}
            />
          )}
        </main>
      </div>

      {/* Document Detail Slide-over Drawer */}
      <DocumentDetailDrawer
        document={selectedDocument}
        currentUser={currentUser}
        onClose={() => setSelectedDocId(null)}
        onEdit={handleOpenEditModal}
        onDelete={handleDeleteDocument}
        onUpdateDocument={handleUpdateDocument}
        onPrintDisposition={(doc) => setPrintingDocument(doc)}
        onPreviewDocument={handlePreviewDocument}
        onDownloadDocument={handleDownloadDocument}
        onNotify={showToast}
      />

      {/* Create / Edit Document Modal */}
      <DocumentFormModal
        isOpen={isFormModalOpen}
        editingDocument={editingDocument}
        defaultCategory={defaultFormCategory}
        existingDocuments={documents}
        classifications={classifications}
        settings={settings}
        defaultOperatorName={currentUser.name}
        actorUid={currentUser.uid}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingDocument(null);
        }}
        onSave={handleSaveDocument}
        onPreviewTarget={(target) => setPreviewTarget(target)}
      />

      {/* Fullscreen Document Preview & Download Modal */}
      <DocumentPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      {/* Printable Official Disposition Sheet */}
      <PrintDispositionSheet
        document={printingDocument}
        settings={settings}
        onClose={() => setPrintingDocument(null)}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg border border-slate-700 no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
