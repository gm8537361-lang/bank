import { useMemo, useState } from 'react';
import { CheckCheck, Trash2 } from 'lucide-react';
import { useBank } from '../context/BankContext';
import {
  clearReadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/bankStore';
import { NotificationCategory } from '../types';
import { formatDateTime } from '../utils/formatters';

const CATEGORIES: Array<'All' | NotificationCategory> = [
  'All',
  'Customer',
  'Account',
  'Transaction',
  'Loan',
  'Cash',
  'System',
];

export function NotificationsPage() {
  const { db, updateDb, notify } = useBank();
  const [catFilter, setCatFilter] = useState<'All' | NotificationCategory>('All');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');

  const items = useMemo(() => {
    if (!db) return [];
    return db.notifications.filter((n) => {
      if (catFilter !== 'All' && n.category !== catFilter) return false;
      if (readFilter === 'unread' && n.read) return false;
      if (readFilter === 'read' && !n.read) return false;
      return true;
    });
  }, [db, catFilter, readFilter]);

  if (!db) return null;
  const unreadCount = db.notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Notification Center
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {unreadCount} unread · {db.notifications.length} total notifications
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              updateDb(markAllNotificationsRead(db));
              notify('success', 'All notifications marked read');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </button>
          <button
            type="button"
            onClick={() => {
              updateDb(clearReadNotifications(db));
              notify('info', 'Read notifications cleared');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Read
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0D1627]">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                catFilter === c
                  ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0D1627]">
          {(['all', 'unread', 'read'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReadFilter(r)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                readFilter === r
                  ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No notifications match your selected filters.
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`px-5 py-4 flex items-start justify-between gap-4 ${
                !n.read ? 'bg-[var(--idrisi-accent-soft)]/35' : ''
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{n.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(n.createdAt)}</span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[var(--idrisi-accent)]">Unread</span>
                    </>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => updateDb(markNotificationRead(db, n.id))}
                  className="px-3 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
