import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { AuditLogRecord } from '../types';
import { downloadCSV, formatDateTime } from '../utils/formatters';

export function AuditLogsPage() {
  const { db } = useBank();
  const [moduleFilter, setModuleFilter] = useState('All');

  const modules = useMemo(() => {
    if (!db) return ['All'];
    return ['All', ...Array.from(new Set(db.auditLogs.map((l) => l.module)))];
  }, [db]);

  const filtered = useMemo(() => {
    if (!db) return [];
    if (moduleFilter === 'All') return db.auditLogs;
    return db.auditLogs.filter((l) => l.module === moduleFilter);
  }, [db, moduleFilter]);

  if (!db) return null;

  const columns: ColumnDef<AuditLogRecord>[] = [
    {
      key: 'ts',
      header: 'Timestamp',
      sortValue: (r) => r.timestamp,
      render: (r) => <span className="font-mono-num text-xs">{formatDateTime(r.timestamp)}</span>,
    },
    {
      key: 'user',
      header: 'Actor',
      sortValue: (r) => r.username,
      render: (r) => (
        <span className="text-xs">
          <strong>{r.username}</strong> · <span className="text-slate-500">{r.roleId.replace(/_/g, ' ')}</span>
        </span>
      ),
    },
    {
      key: 'module',
      header: 'Module',
      sortValue: (r) => r.module,
      render: (r) => <span className="text-xs">{r.module}</span>,
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => <span className="font-mono-num text-[11px] font-medium">{r.action}</span>,
    },
    {
      key: 'entity',
      header: 'Entity ID',
      render: (r) => <span className="font-mono-num text-xs text-slate-500">{r.entityId ?? '—'}</span>,
    },
    {
      key: 'details',
      header: 'Details',
      render: (r) => <span className="text-xs whitespace-normal block max-w-md">{r.details}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Immutable Audit Logs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filtered.length} append-only activity records across branch modules
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCSV(
              'idrisi-audit-logs',
              ['Timestamp', 'Username', 'Role', 'Module', 'Action', 'Entity ID', 'Details'],
              filtered.map((l) => [l.timestamp, l.username, l.roleId, l.module, l.action, l.entityId ?? '', l.details])
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Audit CSV
        </button>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search action, user, entity, or details..."
        searchFn={(r, q) =>
          [r.username, r.roleId, r.module, r.action, r.entityId ?? '', r.details]
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        toolbarExtra={
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627]"
          >
            {modules.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        }
      />
    </div>
  );
}
