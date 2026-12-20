import React, { useMemo, useState } from 'react';
import { Banknote, TrendingUp, TrendingDown, Scale, Plus } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { StatCard } from '../components/StatCard';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { CashRegisterEntry } from '../types';
import { upsertCashRegister } from '../services/bankStore';
import { formatCurrency, formatDate, todayISO } from '../utils/formatters';

export function CashManagementPage() {
  const { db, session, can, updateDb, notify } = useBank();
  const [modalOpen, setModalOpen] = useState(false);

  const [registerDate, setRegisterDate] = useState(todayISO());
  const [openingCash, setOpeningCash] = useState('1500000');
  const [cashDeposits, setCashDeposits] = useState('0');
  const [cashWithdrawals, setCashWithdrawals] = useState('0');
  const [actualClosingCash, setActualClosingCash] = useState('1500000');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<CashRegisterEntry['status']>('Reconciled');

  const sortedRegister = useMemo(() => {
    if (!db) return [];
    return [...db.cashRegister].sort((a, b) => b.registerDate.localeCompare(a.registerDate));
  }, [db]);

  if (!db) return null;
  const canManage = can('cash.manage');
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  const latest = sortedRegister[0];
  const expectedPreview =
    (Number(openingCash) || 0) + (Number(cashDeposits) || 0) - (Number(cashWithdrawals) || 0);
  const diffPreview = (Number(actualClosingCash) || 0) - expectedPreview;

  const openEntry = (existing?: CashRegisterEntry) => {
    if (existing) {
      setRegisterDate(existing.registerDate);
      setOpeningCash(String(existing.openingCash));
      setCashDeposits(String(existing.cashDeposits));
      setCashWithdrawals(String(existing.cashWithdrawals));
      setActualClosingCash(String(existing.actualClosingCash));
      setNotes(existing.notes);
      setStatus(existing.status);
    } else {
      const base = latest?.actualClosingCash ?? 1500000;
      const tDate = todayISO();
      const dayDep = db.transactions
        .filter((t) => t.date === tDate && t.transactionType === 'Deposit')
        .reduce((s, t) => s + t.amount, 0);
      const dayWdr = db.transactions
        .filter((t) => t.date === tDate && t.transactionType === 'Withdrawal')
        .reduce((s, t) => s + t.amount, 0);
      setRegisterDate(tDate);
      setOpeningCash(String(base));
      setCashDeposits(String(dayDep));
      setCashWithdrawals(String(dayWdr));
      setActualClosingCash(String(base + dayDep - dayWdr));
      setNotes('');
      setStatus('Open');
    }
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      updateDb(
        upsertCashRegister(db, session, {
          registerDate,
          openingCash: Number(openingCash) || 0,
          cashDeposits: Number(cashDeposits) || 0,
          cashWithdrawals: Number(cashWithdrawals) || 0,
          actualClosingCash: Number(actualClosingCash) || 0,
          notes,
          status,
        })
      );
      setModalOpen(false);
      notify('success', 'Cash register saved', `Register date: ${formatDate(registerDate, dateFmt)}`);
    } catch (err) {
      notify('error', 'Failed to save register', err instanceof Error ? err.message : 'Error.');
    }
  };

  const totalVariance = sortedRegister.reduce((s, r) => s + r.difference, 0);

  const columns: ColumnDef<CashRegisterEntry>[] = [
    {
      key: 'date',
      header: 'Register Date',
      sortValue: (r) => r.registerDate,
      render: (r) => <span className="font-mono-num text-xs font-medium">{formatDate(r.registerDate, dateFmt)}</span>,
    },
    {
      key: 'opening',
      header: 'Opening Cash',
      align: 'right',
      sortValue: (r) => r.openingCash,
      render: (r) => <span className="font-mono-num text-xs">{formatCurrency(r.openingCash, sym)}</span>,
    },
    {
      key: 'deposits',
      header: 'Cash Deposits',
      align: 'right',
      sortValue: (r) => r.cashDeposits,
      render: (r) => (
        <span className="font-mono-num text-xs text-emerald-700 dark:text-emerald-400">
          +{formatCurrency(r.cashDeposits, sym)}
        </span>
      ),
    },
    {
      key: 'withdrawals',
      header: 'Cash Withdrawals',
      align: 'right',
      sortValue: (r) => r.cashWithdrawals,
      render: (r) => (
        <span className="font-mono-num text-xs text-red-700 dark:text-red-400">
          -{formatCurrency(r.cashWithdrawals, sym)}
        </span>
      ),
    },
    {
      key: 'expected',
      header: 'Expected Closing',
      align: 'right',
      render: (r) => <span className="font-mono-num text-xs">{formatCurrency(r.expectedClosingCash, sym)}</span>,
    },
    {
      key: 'actual',
      header: 'Actual Closing',
      align: 'right',
      render: (r) => <span className="font-mono-num text-xs font-semibold">{formatCurrency(r.actualClosingCash, sym)}</span>,
    },
    {
      key: 'diff',
      header: 'Difference',
      align: 'right',
      sortValue: (r) => r.difference,
      render: (r) => (
        <span
          className={`font-mono-num text-xs font-semibold ${
            r.difference === 0
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-red-700 dark:text-red-400'
          }`}
        >
          {formatCurrency(r.difference, sym)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusText status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (r) =>
        canManage ? (
          <button
            type="button"
            onClick={() => openEntry(r)}
            className="text-xs font-medium text-[var(--idrisi-secondary)] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Reconcile
          </button>
        ) : (
          <span className="text-xs text-slate-400">View only</span>
        ),
    },
  ];

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Cash Management & Vault Register
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Opening cash, teller inflows/outflows, closing cash, and variance reconciliation (demo values)
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => openEntry()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Log / Reconcile Day
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Opening Cash (Latest)"
          value={formatCurrency(latest?.openingCash ?? 0, sym)}
          detail={latest ? formatDate(latest.registerDate, dateFmt) : '—'}
          icon={<Banknote className="w-4 h-4" />}
          accent="primary"
        />
        <StatCard
          label="Cash Deposits (Latest)"
          value={formatCurrency(latest?.cashDeposits ?? 0, sym)}
          detail="Demo teller inflows"
          icon={<TrendingUp className="w-4 h-4" />}
          accent="emerald"
        />
        <StatCard
          label="Cash Withdrawals (Latest)"
          value={formatCurrency(latest?.cashWithdrawals ?? 0, sym)}
          detail="Demo teller outflows"
          icon={<TrendingDown className="w-4 h-4" />}
          accent="crimson"
        />
        <StatCard
          label="Closing Cash (Net Variance)"
          value={formatCurrency(latest?.actualClosingCash ?? 0, sym)}
          detail={`Cumulative variance: ${formatCurrency(totalVariance, sym)}`}
          icon={<Scale className="w-4 h-4" />}
          accent="gold"
        />
      </div>

      <DataTable
        data={sortedRegister}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by date, verifier, or notes..."
        searchFn={(r, q) =>
          [r.registerDate, r.verifiedBy, r.notes, r.status].join(' ').toLowerCase().includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Daily Cash Register & Reconciliation"
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="cash-form"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer"
            >
              Save Cash Entry
            </button>
          </>
        }
      >
        <form id="cash-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Register Date</label>
              <input type="date" required value={registerDate} onChange={(e) => setRegisterDate(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as CashRegisterEntry['status'])} className={inputCls}>
                <option value="Open">Open</option>
                <option value="Reconciled">Close & Reconcile</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Opening ({sym})</label>
              <input type="number" step="0.01" min="0" required value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Deposits ({sym})</label>
              <input type="number" step="0.01" min="0" required value={cashDeposits} onChange={(e) => setCashDeposits(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Withdrawals ({sym})</label>
              <input type="number" step="0.01" min="0" required value={cashWithdrawals} onChange={(e) => setCashWithdrawals(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Actual Physical Demo Closing Cash ({sym})
            </label>
            <input type="number" step="0.01" min="0" required value={actualClosingCash} onChange={(e) => setActualClosingCash(e.target.value)} className={`${inputCls} font-mono-num font-semibold`} />
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-[#0D1627] border border-slate-200 dark:border-slate-800 p-3 text-xs flex items-center justify-between">
            <span>
              Expected Closing: <strong className="font-mono-num">{formatCurrency(expectedPreview, sym)}</strong>
            </span>
            <span className={diffPreview === 0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-red-700 dark:text-red-400 font-semibold'}>
              Difference: <span className="font-mono-num">{formatCurrency(diffPreview, sym)}</span>
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Vault count notes or variance explanation..." className={inputCls} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
