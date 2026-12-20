import {
  Archive,
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import {
  ActiveNavSection,
  InstitutionSettings,
  SafeUser,
} from '../types/archive';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeSection: ActiveNavSection;
  onNavigate: (section: ActiveNavSection) => void;
  pendingDispositionsCount: number;
  totalDocumentsCount: number;
  settings: InstitutionSettings;
  currentUser: SafeUser;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ROLE_SHORT_LABELS: Record<SafeUser['role'], string> = {
  admin: 'Administrator',
  operator: 'Operator TU',
  viewer: 'Pembaca',
};

interface NavEntry {
  id: ActiveNavSection;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
  visible: boolean;
  group: 'main' | 'system';
}

export function Sidebar({
  activeSection,
  onNavigate,
  pendingDispositionsCount,
  totalDocumentsCount,
  settings,
  currentUser,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const canManageSettings =
    currentUser.role === 'admin' || currentUser.permissions.canManageSettings;

  const navItems: NavEntry[] = [
    {
      id: 'dashboard',
      label: 'Beranda',
      icon: LayoutDashboard,
      visible: true,
      group: 'main',
    },
    {
      id: 'archives',
      label: 'Buku Agenda & Arsip',
      icon: Archive,
      count: totalDocumentsCount,
      visible:
        currentUser.role === 'admin' ||
        currentUser.permissions.canViewArchives,
      group: 'main',
    },
    {
      id: 'dispositions',
      label: 'Antrean Disposisi',
      icon: ClipboardCheck,
      count: pendingDispositionsCount,
      visible:
        currentUser.role === 'admin' ||
        currentUser.permissions.canViewArchives,
      group: 'main',
    },
    {
      id: 'classifications',
      label: 'Klasifikasi & Retensi',
      icon: BookOpen,
      visible: true,
      group: 'system',
    },
    {
      id: 'access',
      label: 'Pengguna & Akses',
      icon: Shield,
      visible: currentUser.role === 'admin',
      group: 'system',
    },
    {
      id: 'settings',
      label: 'Profil & Cadangan',
      icon: Settings,
      visible: canManageSettings || currentUser.permissions.canExportData,
      group: 'system',
    },
  ];

  const mainItems = navItems.filter((i) => i.visible && i.group === 'main');
  const systemItems = navItems.filter((i) => i.visible && i.group === 'system');

  const handleSelect = (id: ActiveNavSection) => {
    onNavigate(id);
    onCloseMobile();
  };

  const renderNavButton = (item: NavEntry) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelect(item.id)}
        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-400 ${
          isActive
            ? 'bg-white/14 text-white shadow-xs'
            : 'text-slate-300 hover:bg-white/8 hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isActive ? 'text-amber-300' : 'text-slate-400'
            }`}
          />
          <span className="truncate">{item.label}</span>
        </span>
        {typeof item.count === 'number' && (
          <span
            className={`font-mono text-xs tabular-nums shrink-0 ${
              isActive ? 'text-amber-200 font-semibold' : 'text-slate-400'
            }`}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#10233D] text-slate-100">
      <div className="overflow-y-auto">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              ArsipTU
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-2 -mr-2 text-slate-300 hover:text-white rounded-md hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Organized Navigation Groups */}
        <nav aria-label="Menu utama Tata Usaha" className="px-3.5 py-5 space-y-6">
          <div>
            <p className="px-3.5 mb-2 text-xs font-semibold text-slate-400">
              Menu Utama
            </p>
            <div className="space-y-1">{mainItems.map(renderNavButton)}</div>
          </div>

          {systemItems.length > 0 && (
            <div>
              <p className="px-3.5 mb-2 text-xs font-semibold text-slate-400">
                Pengelolaan Sistem
              </p>
              <div className="space-y-1">
                {systemItems.map(renderNavButton)}
              </div>
            </div>
          )}
        </nav>
      </div>

      {/* Bottom User & School Card */}
      <div className="border-t border-white/10 bg-[#0C1B30]">
        <div className="px-5 py-4 border-b border-white/10">
          <p className="text-sm font-semibold text-white truncate">
            {currentUser.name}
          </p>
          <p className="text-xs text-slate-300 mt-0.5 truncate">
            {ROLE_SHORT_LABELS[currentUser.role]} · {currentUser.unit}
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar dari Sistem</span>
          </button>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-xs font-medium text-slate-200 truncate">
            {settings.schoolName}
          </p>
          <p className="text-xs text-slate-400 tabular-nums truncate mt-0.5">
            NPSN {settings.npsn}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
