import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Eye,
  EyeOff,
  LogOut,
  MailCheck,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import React, { useState } from 'react';
import { UNIT_PENGOLAH_OPTIONS } from '../constants/archiveData';
import { auth, googleProvider } from '../firebase';
import { AccessRequest } from '../types/archive';
import {
  AuthResolutionResult,
  PRIMARY_ADMIN_EMAIL,
  resolveLoginIdentifier,
  submitAccessRequestCloud,
} from '../utils/firestoreService';
import { BrandLogo } from './BrandLogo';

interface LoginGateProps {
  authState:
    | { phase: 'signed_out' }
    | { phase: 'checking' }
    | { phase: 'deactivated'; email: string }
    | {
        phase: 'unauthorized';
        info: Extract<AuthResolutionResult, { status: 'unauthorized' }>;
      };
  authError: string | null;
  onRecheckSession: () => Promise<void>;
  onRequestSubmitted: (req: AccessRequest) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/admin-restricted-operation'
  ) {
    return 'Metode masuk ini belum diaktifkan pada Firebase Console.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Email atau kata sandi tidak cocok. Periksa kembali dan coba lagi.';
  }
  if (code === 'auth/invalid-email') {
    return 'Format email tidak valid.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Jendela masuk Google ditutup sebelum selesai.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Permintaan masuk Google dibatalkan.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up browser diblokir. Izinkan pop-up untuk masuk dengan Google.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain ini belum diotorisasi pada Firebase Authentication.';
  }
  return err instanceof Error
    ? err.message
    : 'Gagal masuk ke sistem. Coba beberapa saat lagi.';
}

export function LoginGate({
  authState,
  authError,
  onRecheckSession,
  onRequestSubmitted,
}: LoginGateProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [unit, setUnit] = useState(UNIT_PENGOLAH_OPTIONS[0]);
  const [note, setNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);

    const resolved = resolveLoginIdentifier(identifier);
    if (!resolved.email) {
      setLocalError('Masukkan alamat email Anda.');
      return;
    }
    if (!password) {
      setLocalError('Masukkan kata sandi Anda.');
      return;
    }

    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, resolved.email, password);
    } catch (err) {
      setLocalError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setNotice(null);
    setGoogleBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setLocalError(mapFirebaseAuthError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setLocalError(null);
    setNotice(null);
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setNotice('Email verifikasi telah dikirim ulang.');
    } catch (err) {
      setLocalError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRecheckVerification = async () => {
    setLocalError(null);
    setNotice(null);
    setBusy(true);
    try {
      await onRecheckSession();
    } catch (err) {
      setLocalError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setLocalError(null);
    setNotice(null);
    await signOut(auth);
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authState.phase !== 'unauthorized') return;
    setLocalError(null);
    setSubmittingReq(true);
    try {
      const created = await submitAccessRequestCloud({
        uid: authState.info.uid,
        name: authState.info.name,
        email: authState.info.email,
        unit,
        note,
      });
      onRequestSubmitted(created);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal mengirim permintaan akses.',
      );
    } finally {
      setSubmittingReq(false);
    }
  };

  const displayError = localError || authError;
  const anyBusy = busy || googleBusy;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0B1B33] flex items-center justify-center p-4 sm:p-6">
      {/* Layered Dark Blue Architectural Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.22),transparent_50%),radial-gradient(circle_at_85%_80%,rgba(30,64,175,0.28),transparent_55%),linear-gradient(155deg,#09172B_0%,#102544_52%,#0B1C36_100%)]" />
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.14]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="arsip-grid"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#93C5FD"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#arsip-grid)" />
        </svg>
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full border border-blue-300/10" />
        <div className="absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full border border-blue-300/10" />
      </div>

      {/* Soft Blue Login Card */}
      <div className="relative z-10 w-full max-w-[420px] bg-[#EAF2FC] border border-[#C6DAF4] rounded-2xl p-7 sm:p-9 shadow-[0_28px_64px_-16px_rgba(4,12,28,0.65)]">
        {/* Clean Minimal Brand Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <BrandLogo size="lg" />
          <h1 className="mt-3.5 font-display text-2xl font-bold text-[#0E2240] tracking-tight">
            ArsipTU
          </h1>
          <p className="mt-1 text-sm font-medium text-[#3B5578]">
            SMK Negeri 8 Padjajaran
          </p>
        </div>

        {authState.phase === 'checking' ? (
          <div className="py-6 flex flex-col items-center text-center space-y-3">
            <RefreshCw className="w-6 h-6 text-[#102544] animate-spin" />
            <p className="text-sm font-medium text-[#1E3A5F]">
              Memeriksa akses akun...
            </p>
          </div>
        ) : authState.phase === 'deactivated' ? (
          <div className="space-y-4 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-100 text-red-700 mx-auto">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0E2240]">
                Akses Akun Dinonaktifkan
              </h2>
              <p className="mt-1.5 text-sm text-[#334E72] leading-relaxed">
                Akun <span className="font-mono text-[#0E2240]">{authState.email}</span> sedang dinonaktifkan oleh Administrator ({PRIMARY_ADMIN_EMAIL}).
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#102544] rounded-lg hover:bg-[#17345E] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Kembali ke Halaman Login</span>
            </button>
          </div>
        ) : authState.phase === 'unauthorized' ? (
          <div className="space-y-4">
            <div className="p-3.5 bg-white/90 border border-[#C2D6F0] rounded-lg text-xs text-[#2B4365] space-y-1">
              <p className="font-semibold text-[#0E2240]">
                {!authState.info.emailVerified
                  ? 'Email Belum Diverifikasi'
                  : 'Akun Belum Terdaftar di Sistem'}
              </p>
              <p className="font-mono text-[#3B5578]">{authState.info.email}</p>
            </div>

            {displayError && (
              <div className="text-xs text-red-800 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-lg">
                {displayError}
              </div>
            )}

            {notice && (
              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-lg">
                {notice}
              </div>
            )}

            {!authState.info.emailVerified ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleRecheckVerification}
                  disabled={anyBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#102544] rounded-lg hover:bg-[#17345E] disabled:opacity-60"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Periksa Ulang Verifikasi</span>
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={anyBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1E3A5F] bg-white border border-[#BED3EE] rounded-lg hover:bg-blue-50/70"
                >
                  <MailCheck className="w-4 h-4" />
                  <span>Kirim Ulang Email Verifikasi</span>
                </button>
              </div>
            ) : authState.info.existingRequest ? (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-slate-700 space-y-1">
                <p className="font-semibold text-slate-900">
                  Permintaan akses sedang menunggu persetujuan Administrator.
                </p>
                <p>Unit: {authState.info.existingRequest.unit}</p>
              </div>
            ) : (
              <form onSubmit={handleSendRequest} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">
                    Unit Kerja
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#BED3EE] rounded-lg text-slate-900 focus:outline-none focus:border-[#102544]"
                  >
                    {UNIT_PENGOLAH_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">
                    Keterangan
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Staf Tata Usaha"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#BED3EE] rounded-lg text-slate-900 focus:outline-none focus:border-[#102544]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReq}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#102544] rounded-lg hover:bg-[#17345E] disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submittingReq ? 'Mengirim...' : 'Ajukan Akses ke Admin'}
                  </span>
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium text-[#3B5578] hover:text-[#0E2240]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Ganti Akun</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              {displayError && (
                <div
                  role="alert"
                  className="text-xs text-red-800 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-lg leading-relaxed"
                >
                  {displayError}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#163056] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@smkn8padjajaran.sch.id"
                  required
                  disabled={anyBusy}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-[#BDD2EE] rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#102544] disabled:opacity-60 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#163056] mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    required
                    disabled={anyBusy}
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm text-slate-900 bg-white border border-[#BDD2EE] rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#102544] disabled:opacity-60 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-[#0E2240] rounded-md"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={anyBusy}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#102544] rounded-lg hover:bg-[#17345E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102544] disabled:opacity-60 transition-colors"
              >
                {busy ? 'Memeriksa...' : 'Masuk'}
              </button>
            </form>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#C4D8F2]" />
              <span className="text-xs font-medium text-[#4A6488]">atau</span>
              <div className="h-px flex-1 bg-[#C4D8F2]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={anyBusy}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-semibold text-[#0E2240] bg-white border border-[#BDD2EE] rounded-lg hover:bg-[#F5F9FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102544] disabled:opacity-60 transition-colors"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="w-4 h-4 shrink-0"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {googleBusy ? 'Menghubungkan Google...' : 'Masuk dengan Google'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
