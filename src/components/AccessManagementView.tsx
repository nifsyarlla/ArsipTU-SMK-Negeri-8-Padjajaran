import {
  CheckCircle2,
  Edit3,
  MailPlus,
  Shield,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { UNIT_PENGOLAH_OPTIONS } from '../constants/archiveData';
import {
  AccessInvite,
  AccessLogEntry,
  AccessRequest,
  SafeUser,
  UserPermissions,
  UserRole,
} from '../types/archive';
import {
  PRIMARY_ADMIN_EMAIL,
  ROLE_DEFAULT_PERMISSIONS,
  USERNAME_EMAIL_DOMAIN,
  approveAccessRequestCloud,
  createAccessInviteCloud,
  createStaffAccountCloud,
  deleteAccessInviteCloud,
  deleteUserCloud,
  fetchAccessDashboardCloud,
  rejectAccessRequestCloud,
  updateAccessInviteCloud,
  updateUserAccessCloud,
} from '../utils/firestoreService';
import { formatDateId } from '../utils/formatters';

interface AccessManagementViewProps {
  currentUser: SafeUser;
  onNotify: (msg: string) => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator Penuh',
  operator: 'Operator Tata Usaha',
  viewer: 'Pembaca / Pimpinan Unit',
};

const PERMISSION_ITEMS: { key: keyof UserPermissions; label: string }[] = [
  { key: 'canViewArchives', label: 'Melihat Buku Agenda & Lampiran' },
  { key: 'canCreateEditArchives', label: 'Menambah & Menyunting Arsip' },
  { key: 'canDeleteArchives', label: 'Menghapus Dokumen Arsip' },
  { key: 'canManageDispositions', label: 'Mengelola Disposisi & Status' },
  { key: 'canManageClassifications', label: 'Mengelola Kode Klasifikasi & JRA' },
  { key: 'canManageSettings', label: 'Mengubah Profil Lembaga & Pengaturan' },
  { key: 'canExportData', label: 'Mengekspor Data (CSV)' },
];

export function AccessManagementView({
  currentUser,
  onNotify,
}: AccessManagementViewProps) {
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [invites, setInvites] = useState<AccessInvite[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state: creating staff account, inviting email, editing invite, or editing user
  const [modalMode, setModalMode] = useState<
    'create_account' | 'create_invite' | 'edit_invite' | 'edit_user' | null
  >(null);
  const [editingUser, setEditingUser] = useState<SafeUser | null>(null);
  const [editingInvite, setEditingInvite] = useState<AccessInvite | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<SafeUser | null>(
    null,
  );

  // Form fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [unit, setUnit] = useState(UNIT_PENGOLAH_OPTIONS[0]);
  const [role, setRole] = useState<UserRole>('operator');
  const [active, setActive] = useState(true);
  const [permissions, setPermissions] = useState<UserPermissions>(
    ROLE_DEFAULT_PERMISSIONS.operator,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [processingReqUid, setProcessingReqUid] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAccessDashboardCloud();
      setUsers(res.users);
      setInvites(res.invites);
      setRequests(res.requests);
      setLogs(res.logs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data akses cloud.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateAccountModal = () => {
    setModalMode('create_account');
    setEditingUser(null);
    setEditingInvite(null);
    setName('');
    setUsername('');
    setEmail('');
    setInitialPassword('');
    setUnit(UNIT_PENGOLAH_OPTIONS[0]);
    setRole('operator');
    setActive(true);
    setPermissions({ ...ROLE_DEFAULT_PERMISSIONS.operator });
    setFormError(null);
  };

  const openCreateInviteModal = () => {
    setModalMode('create_invite');
    setEditingUser(null);
    setEditingInvite(null);
    setName('');
    setUsername('');
    setEmail('');
    setInitialPassword('');
    setUnit(UNIT_PENGOLAH_OPTIONS[0]);
    setRole('operator');
    setActive(true);
    setPermissions({ ...ROLE_DEFAULT_PERMISSIONS.operator });
    setFormError(null);
  };

  const openEditUserModal = (user: SafeUser) => {
    setModalMode('edit_user');
    setEditingUser(user);
    setEditingInvite(null);
    setName(user.name);
    setUsername(user.username || user.email.split('@')[0]);
    setEmail(user.email);
    setInitialPassword('');
    setUnit(user.unit);
    setRole(user.role);
    setActive(user.active);
    setPermissions({ ...user.permissions });
    setFormError(null);
  };

  const openEditInviteModal = (inv: AccessInvite) => {
    setModalMode('edit_invite');
    setEditingInvite(inv);
    setEditingUser(null);
    setName(inv.name);
    setUsername('');
    setEmail(inv.email);
    setInitialPassword('');
    setUnit(inv.unit);
    setRole(inv.role);
    setActive(inv.active);
    setPermissions({ ...inv.permissions });
    setFormError(null);
  };

  const handleRoleSelect = (nextRole: UserRole) => {
    setRole(nextRole);
    setPermissions({ ...ROLE_DEFAULT_PERMISSIONS[nextRole] });
  };

  const togglePermission = (key: keyof UserPermissions) => {
    if (role === 'admin') return;
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (modalMode === 'create_account') {
        const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
        const resolvedEmail =
          email.trim().toLowerCase() ||
          (cleanUser ? `${cleanUser}@${USERNAME_EMAIL_DOMAIN}` : '');
        if (!cleanUser && !resolvedEmail.includes('@')) {
          setFormError('Masukkan username atau alamat email yang valid.');
          setSaving(false);
          return;
        }
        if (initialPassword.length < 6) {
          setFormError('Kata sandi awal minimal 6 karakter.');
          setSaving(false);
          return;
        }
        await createStaffAccountCloud(
          {
            username: cleanUser || resolvedEmail.split('@')[0],
            email: resolvedEmail,
            password: initialPassword,
            name,
            unit,
            role,
            active,
            permissions,
          },
          currentUser,
        );
        onNotify(
          `Akun ${cleanUser || resolvedEmail} berhasil dibuat dan dapat langsung login.`,
        );
      } else if (modalMode === 'create_invite') {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail.includes('@')) {
          setFormError('Masukkan alamat email Google yang valid.');
          setSaving(false);
          return;
        }
        await createAccessInviteCloud(
          {
            email: cleanEmail,
            name,
            unit,
            role,
            active,
            permissions,
          },
          currentUser,
        );
        onNotify(`Undangan akses untuk ${cleanEmail} berhasil ditambahkan.`);
      } else if (modalMode === 'edit_invite' && editingInvite) {
        await updateAccessInviteCloud(
          editingInvite.id,
          { name, unit, role, active, permissions },
          currentUser,
        );
        onNotify(`Undangan ${editingInvite.email} berhasil diperbarui.`);
      } else if (modalMode === 'edit_user' && editingUser) {
        await updateUserAccessCloud(
          editingUser,
          { username, name, unit, role, active, permissions },
          currentUser,
        );
        onNotify(`Hak akses ${editingUser.email} berhasil diperbarui.`);
      }
      setModalMode(null);
      await loadData();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation'
      ) {
        setFormError(
          'Penyedia Email/Password belum aktif di Firebase Console. Aktifkan di Firebase Console > Authentication > Sign-in method > Email/Password, atau gunakan tombol "Undang Email Google".',
        );
      } else if (code === 'auth/email-already-in-use') {
        setFormError('Username atau email tersebut sudah terdaftar di sistem autentikasi.');
      } else {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan pengaturan akses.',
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleUser = async (user: SafeUser) => {
    if (user.uid === currentUser.uid) return;
    setError(null);
    try {
      await updateUserAccessCloud(
        user,
        {
          name: user.name,
          unit: user.unit,
          role: user.role,
          active: !user.active,
          permissions: user.permissions,
        },
        currentUser,
      );
      onNotify(
        `Akses ${user.email} ${!user.active ? 'diaktifkan' : 'dinonaktifkan'}.`,
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengubah status akses.',
      );
    }
  };

  const handleDeleteUser = async (user: SafeUser) => {
    setError(null);
    try {
      await deleteUserCloud(user, currentUser);
      setConfirmDeleteUser(null);
      onNotify(`Akun ${user.email} telah dihapus.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus akun.',
      );
    }
  };

  const handleApproveRequest = async (
    reqItem: AccessRequest,
    assignRole: UserRole,
  ) => {
    if (processingReqUid) return;
    setError(null);
    setProcessingReqUid(reqItem.uid);
    try {
      await approveAccessRequestCloud(
        reqItem,
        {
          role: assignRole,
          permissions: ROLE_DEFAULT_PERMISSIONS[assignRole],
        },
        currentUser,
      );
      onNotify(`${reqItem.email} disetujui sebagai ${ROLE_LABELS[assignRole]}.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyetujui permintaan.',
      );
    } finally {
      setProcessingReqUid(null);
    }
  };

  const handleRejectRequest = async (reqItem: AccessRequest) => {
    if (processingReqUid) return;
    setError(null);
    setProcessingReqUid(reqItem.uid);
    try {
      await rejectAccessRequestCloud(reqItem, currentUser);
      onNotify(`Permintaan ${reqItem.email} ditolak.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menolak permintaan.',
      );
    } finally {
      setProcessingReqUid(null);
    }
  };

  const handleDeleteInvite = async (inv: AccessInvite) => {
    setError(null);
    try {
      await deleteAccessInviteCloud(inv, currentUser);
      onNotify(`Undangan untuk ${inv.email} dicabut.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mencabut undangan.',
      );
    }
  };

  const summarizePermissions = (
    r: UserRole,
    perms: UserPermissions,
  ): string => {
    if (r === 'admin') return 'Akses Penuh (Semua Modul & Pengaturan)';
    const items: string[] = [];
    if (perms.canViewArchives) items.push('Lihat');
    if (perms.canCreateEditArchives) items.push('Sunting');
    if (perms.canManageDispositions) items.push('Disposisi');
    if (perms.canDeleteArchives) items.push('Hapus');
    if (perms.canManageClassifications) items.push('JRA');
    if (perms.canManageSettings) items.push('Profil');
    return items.length > 0 ? items.join(' · ') : 'Tanpa Hak Modul';
  };

  return (
    <div className="space-y-8">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Pengguna & Kontrol Akses SMK Negeri 8 Padjajaran
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Buat akun username/password staf TU, undang email Google, setujui permintaan masuk, dan atur izin per modul
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCreateAccountModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#172E4D] transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Buat Akun Username & Password</span>
          </button>
          <button
            type="button"
            onClick={openCreateInviteModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <MailPlus className="w-4 h-4" />
            <span>Undang Email Google</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="text-xs text-red-800 bg-red-50 border border-red-200 px-4 py-3 rounded-lg"
        >
          {error}
        </div>
      )}

      {/* Pending Access Requests */}
      {requests.length > 0 && (
        <section className="bg-amber-50/70 border border-amber-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-amber-200">
            <h3 className="font-display text-sm font-semibold text-amber-950">
              Permintaan Akses Menunggu Persetujuan ({requests.length})
            </h3>
          </div>
          <ul className="divide-y divide-amber-200/70">
            {requests.map((reqItem) => (
              <li
                key={reqItem.uid}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {reqItem.name}{' '}
                    <span className="font-mono text-xs font-normal text-slate-600">
                      ({reqItem.email})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Unit: {reqItem.unit}
                    {reqItem.note ? ` · "${reqItem.note}"` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={processingReqUid === reqItem.uid}
                    onClick={() => handleApproveRequest(reqItem, 'operator')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#172E4D] disabled:opacity-60"
                  >
                    Setujui (Operator TU)
                  </button>
                  <button
                    type="button"
                    disabled={processingReqUid === reqItem.uid}
                    onClick={() => handleApproveRequest(reqItem, 'viewer')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-60"
                  >
                    Setujui (Pembaca)
                  </button>
                  <button
                    type="button"
                    disabled={processingReqUid === reqItem.uid}
                    onClick={() => handleRejectRequest(reqItem)}
                    className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-60"
                  >
                    Tolak
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {confirmDeleteUser && (
        <div
          role="alertdialog"
          className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-red-900">
              Hapus akses akun {confirmDeleteUser.name} ({confirmDeleteUser.email})?
            </p>
            <p className="text-xs text-red-700 mt-0.5">
              Pengguna tersebut tidak akan bisa mengakses data cloud ArsipTU lagi.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDeleteUser(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleDeleteUser(confirmDeleteUser)}
              className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
            >
              Ya, Hapus Akun
            </button>
          </div>
        </div>
      )}

      {/* Registered Users Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-xs font-semibold text-slate-700">
            Pengguna Terdaftar ({users.length})
          </h3>
        </div>
        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-4 w-48 bg-slate-100 rounded" />
            <div className="h-10 w-full bg-slate-100 rounded" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4">Nama & Email Google</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Peran</th>
                  <th className="py-2.5 px-4">Izin Modul</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status Akses</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Masuk Terakhir</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Pengaturan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {users.map((user) => {
                  const isSelf = user.uid === currentUser.uid;
                  const isPrimary =
                    user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
                  return (
                    <tr key={user.uid} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {user.name}
                          {isSelf && (
                            <span className="ml-2 text-xs text-blue-800 font-normal">
                              (Anda)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {user.username && (
                            <>
                              <span className="font-mono text-slate-700">
                                @{user.username}
                              </span>{' '}
                              ·{' '}
                            </>
                          )}
                          <span className="font-mono">{user.email}</span> ·{' '}
                          {user.unit}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                        {ROLE_LABELS[user.role]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                        {summarizePermissions(user.role, user.permissions)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleQuickToggleUser(user)}
                          disabled={isSelf || isPrimary}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium disabled:opacity-60 ${
                            user.active ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {user.active ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Diizinkan</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Dicabut</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums text-slate-500 whitespace-nowrap">
                        {user.lastLoginAt
                          ? formatDateId(user.lastLoginAt)
                          : 'Belum pernah'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditUserModal(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Atur Akses</span>
                          </button>
                          {!isSelf && !isPrimary && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUser(user)}
                              aria-label={`Hapus akun ${user.email}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pre-Authorized Email Invites */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-slate-700">
              Daftar Undangan Email (Pra-Otorisasi) ({invites.length})
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Pengguna dengan email di bawah otomatis mendapat akses saat pertama kali masuk dengan Google
            </p>
          </div>
        </div>
        {invites.length === 0 ? (
          <div className="px-5 py-6 text-xs text-slate-500 text-center">
            Belum ada undangan email. Klik &ldquo;Undang Email Pengguna&rdquo; untuk mendaftarkan staf sebelum mereka login.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4">Nama & Email Undangan</th>
                  <th className="py-2.5 px-4">Peran</th>
                  <th className="py-2.5 px-4">Izin Modul</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {invites.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{inv.name}</div>
                      <div className="font-mono text-slate-500">
                        {inv.email} · {inv.unit}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {ROLE_LABELS[inv.role]}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {summarizePermissions(inv.role, inv.permissions)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={
                          inv.active
                            ? 'text-emerald-700 font-medium'
                            : 'text-red-700 font-medium'
                        }
                      >
                        {inv.active ? 'Aktif' : 'Ditangguhkan'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditInviteModal(inv)}
                          className="px-2.5 py-1 text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInvite(inv)}
                          className="p-1 text-slate-500 hover:text-red-700 rounded hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audit Log */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Catatan Aktivitas Akses & Perubahan Cloud
          </h3>
        </div>

        {logs.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">
            Belum ada catatan aktivitas tersimpan di cloud.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap">Waktu</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Pengguna</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Aktivitas</th>
                  <th className="py-2.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {log.timestamp.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-900">
                        {log.actorName}
                      </span>{' '}
                      <span className="font-mono text-slate-500">
                        ({log.actorEmail})
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal: Invite / Edit Access */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setModalMode(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="access-modal-title"
            className="relative z-10 w-full max-w-2xl bg-white rounded-lg border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-900" />
                <h3
                  id="access-modal-title"
                  className="font-display text-base font-bold text-slate-900"
                >
                  {modalMode === 'create_account'
                    ? 'Buat Akun Login Staf (Username & Password)'
                    : modalMode === 'create_invite'
                      ? 'Undang Pengguna Baru (Email Google)'
                      : modalMode === 'edit_invite'
                        ? `Ubah Undangan: ${editingInvite?.email}`
                        : `Atur Akses: ${editingUser?.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Tutup jendela"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveModal}
              className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
            >
              {formError && (
                <div className="text-xs text-red-800 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-md">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap Staf *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                  />
                </div>

                {modalMode === 'create_account' || modalMode === 'edit_user' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Username Login {modalMode === 'create_account' ? '*' : ''}
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => {
                        const val = e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9._-]/g, '');
                        setUsername(val);
                        if (modalMode === 'create_account') {
                          setEmail(
                            val ? `${val}@${USERNAME_EMAIL_DOMAIN}` : '',
                          );
                        }
                      }}
                      placeholder="contoh: operator.tu"
                      required={modalMode === 'create_account'}
                      className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email Google Terdaftar *
                    </label>
                    <input
                      type="email"
                      value={email}
                      disabled={modalMode !== 'create_invite'}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@gmail.com"
                      required
                      className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                )}
              </div>

              {modalMode === 'create_account' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email Akun (Otomatis / Kustom) *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={`username@${USERNAME_EMAIL_DOMAIN}`}
                      required
                      className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kata Sandi Awal (min. 6 karakter) *
                    </label>
                    <input
                      type="password"
                      value={initialPassword}
                      onChange={(e) => setInitialPassword(e.target.value)}
                      minLength={6}
                      required
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit Kerja
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                  >
                    {UNIT_PENGOLAH_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status Izin Masuk
                  </label>
                  <select
                    value={active ? 'active' : 'inactive'}
                    onChange={(e) => setActive(e.target.value === 'active')}
                    disabled={
                      modalMode === 'edit_user' &&
                      editingUser?.uid === currentUser.uid
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50"
                  >
                    <option value="active">Diizinkan Masuk (Aktif)</option>
                    <option value="inactive">
                      Cabut Akses (Nonaktif / Diblokir)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Peran / Tingkat Kewenangan
                </label>
                <select
                  value={role}
                  onChange={(e) => handleRoleSelect(e.target.value as UserRole)}
                  disabled={
                    modalMode === 'edit_user' &&
                    editingUser?.uid === currentUser.uid
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800 disabled:bg-slate-50"
                >
                  {(modalMode === 'edit_user' || modalMode === 'create_account') && (
                    <option value="admin">
                      Administrator Penuh (Bisa atur akses & edit semua)
                    </option>
                  )}
                  <option value="operator">
                    Operator Tata Usaha (Kelola arsip & disposisi)
                  </option>
                  <option value="viewer">
                    Pembaca / Kepala Unit (Lihat & cetak saja)
                  </option>
                </select>
                {modalMode === 'create_invite' && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Untuk menunjuk Administrator baru via undangan Google,
                    undang sebagai Operator terlebih dahulu lalu ubah perannya
                    menjadi Administrator setelah ia login.
                  </p>
                )}
              </div>

              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Rincian Izin Bagian Dalam Web
                  </span>
                  {role === 'admin' && (
                    <span className="text-xs text-blue-900 font-medium">
                      Administrator memiliki seluruh izin otomatis
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PERMISSION_ITEMS.map((item) => (
                    <label
                      key={item.key}
                      className={`flex items-center gap-2.5 text-xs ${
                        role === 'admin'
                          ? 'text-slate-500 cursor-not-allowed'
                          : 'text-slate-800 cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={
                          role === 'admin' ? true : permissions[item.key]
                        }
                        disabled={role === 'admin'}
                        onChange={() => togglePermission(item.key)}
                        className="rounded border-slate-300 text-blue-900 focus:ring-blue-800"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Pengaturan Akses'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
