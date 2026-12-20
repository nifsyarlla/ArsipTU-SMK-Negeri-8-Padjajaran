import { Bell, CheckCheck, Clock, Inbox } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SafeUser, UnitNotification } from '../types/archive';
import { formatDateId, getUrgencyTextClass } from '../utils/formatters';

interface NotificationBellProps {
  notifications: UnitNotification[];
  currentUser: SafeUser;
  onOpenDocument: (documentId: string) => void;
  onMarkRead: (notifId: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationBell({
  notifications,
  currentUser,
  onOpenDocument,
  onMarkRead,
  onMarkAllRead,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<'unit' | 'all'>(
    currentUser.role === 'admin' ? 'all' : 'unit',
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const myUnitNotifications = useMemo(
    () => notifications.filter((n) => n.targetUnit === currentUser.unit),
    [notifications, currentUser.unit],
  );

  const visibleList = useMemo(
    () => (scope === 'unit' ? myUnitNotifications : notifications),
    [scope, myUnitNotifications, notifications],
  );

  const relevantForBadge =
    currentUser.role === 'admin' ? notifications : myUnitNotifications;

  const unreadCount = useMemo(
    () =>
      relevantForBadge.filter((n) => !n.readByUids.includes(currentUser.uid))
        .length,
    [relevantForBadge, currentUser.uid],
  );

  const totalUnreadAll = useMemo(
    () =>
      notifications.filter((n) => !n.readByUids.includes(currentUser.uid))
        .length,
    [notifications, currentUser.uid],
  );

  const handleSelectItem = (notif: UnitNotification) => {
    if (!notif.readByUids.includes(currentUser.uid)) {
      onMarkRead(notif.id);
    }
    setOpen(false);
    onOpenDocument(notif.documentId);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifikasi unit (${unreadCount} belum dibaca)`}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#1E3A5F] hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-500 text-slate-950 text-[10px] font-bold tabular-nums flex items-center justify-center shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Daftar notifikasi disposisi unit"
          className="absolute right-0 mt-2 w-[340px] sm:w-[390px] bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#10233D] text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold truncate">
                Notifikasi Disposisi & Unit
              </h3>
              <p className="text-[11px] text-blue-200 truncate">
                Unit aktif: {currentUser.unit}
              </p>
            </div>
            {totalUnreadAll > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-100 hover:text-white bg-white/10 hover:bg-white/15 rounded-md whitespace-nowrap shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tandai Dibaca</span>
              </button>
            )}
          </div>

          {/* Scope Tabs */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScope('unit')}
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                scope === 'unit'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Unit Saya ({myUnitNotifications.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                scope === 'all'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Semua Unit ({notifications.length})
            </button>
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-200">
            {visibleList.length === 0 ? (
              <div className="py-10 px-6 text-center space-y-2">
                <Inbox className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Belum ada pemberitahuan disposisi
                </p>
                <p className="text-[11px] text-slate-500">
                  Notifikasi muncul otomatis saat surat baru menunggu disposisi atau
                  diteruskan ke unit tujuan.
                </p>
              </div>
            ) : (
              visibleList.map((notif) => {
                const isUnread = !notif.readByUids.includes(currentUser.uid);
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleSelectItem(notif)}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                      isUnread ? 'bg-[#EEF5FD]' : 'bg-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        isUnread ? 'bg-amber-500' : 'bg-transparent'
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#1E3A5F] truncate">
                          {notif.targetUnit}
                        </span>
                        <span
                          className={`font-semibold shrink-0 ${getUrgencyTextClass(
                            notif.urgency,
                          )}`}
                        >
                          {notif.urgency}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 line-clamp-1">
                        {notif.subject}
                      </p>
                      <p className="text-[11px] text-slate-600 line-clamp-2">
                        {notif.instruction}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 pt-0.5">
                        <span className="font-mono font-medium text-slate-700">
                          {notif.agendaNumber}
                        </span>
                        <span>·</span>
                        <span>Oleh {notif.createdBy}</span>
                        {notif.deadline && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-700 font-medium">
                              <Clock className="w-2.5 h-2.5" />
                              Batas {formatDateId(notif.deadline)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
