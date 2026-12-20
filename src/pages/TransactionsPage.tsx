import React, { useMemo, useState } from 'react';
import { Plus, Receipt, Download, ShieldAlert } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { ReceiptModal } from '../components/ReceiptModal';
import { TransactionRecord, TransactionType } from '../types';
import { executeTransaction } from '../services/bankStore';
import { downloadCSV, formatCurrency, formatDate } from '../utils/formatters';

export function TransactionsPage() {
  const { db, session, can, updateDb, notify } = useBank();
  const [typeFilter, setTypeFilter] = useState<'All' | TransactionType>('All');
  const [accountFilter, setAccountFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [receiptTxn, setReceiptTxn] = useState<TransactionRecord | null>(null);

  const [txnType, setTxnType] = useState<TransactionType>('Deposit');
  const [accountNumber, setAccountNumber] = useState('');
  const [toAccountNumber, setToAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const activeAccounts = useMemo(
    () => (db ? db.accounts.filter((a) => a.status === 'Active') : []),
    [db]
  );

  const filtered = useMemo(() => {
    if (!db) return [];
    return db.transactions.filter((t) => {
      if (typeFilter !== 'All' && t.transactionType !== typeFilter) return false;
      if (accountFilter && t.accountNumber !== accountFilter && t.toAccountNumber !== accountFilter)
        return false;
      if (fromDate && t.date < fromDate) return false;
      if (toDate && t.date > toDate) return false;
      return true;
    });
  }, [db, typeFilter, accountFilter, fromDate, toDate]);

  if (!db) return null;
  const canCreate = can('transactions.create');
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  const selectedSource = db.accounts.find((a) => a.accountNumber === accountNumber);

  const openNew = () => {
    setTxnType('Deposit');
    setAccountNumber(activeAccounts[0]?.accountNumber ?? '');
    setToAccountNumber(activeAccounts[1]?.accountNumber ?? '');
    setAmount('');
    setDescription('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = executeTransaction(db, session, {
        accountNumber,
        toAccountNumber: txnType === 'Internal Demo Transfer' ? toAccountNumber : undefined,
        transactionType: txnType,
        amount: Number(amount),
        description,
      });
      updateDb(res.nextDb);
      setModalOpen(false);
      setReceiptTxn(res.transaction);
      notify(
        'success',
        `Demo ${res.transaction.transactionType} Completed`,
        `Ref: ${res.transaction.referenceId} · ${formatCurrency(res.transaction.amount, sym)}`
      );
    } catch (err) {
      notify('error', 'Transaction blocked', err instanceof Error ? err.message : 'Failed.');
    }
  };

  const handleExportCSV = () => {
    downloadCSV(
      'idrisi-demo-transactions',
      [
        'Reference ID',
        'Date',
        'Time',
        'Account Number',
        'To Account',
        'Account Holder',
        'Type',
        'Amount',
        'Balance Before',
        'Balance After',
        'Performed By',
        'Status',
        'Description',
      ],
      filtered.map((t) => [
        t.referenceId,
        t.date,
        t.time,
        t.accountNumber,
        t.toAccountNumber ?? '',
        t.accountHolderName,
        t.transactionType,
        t.amount,
        t.balanceBefore,
        t.balanceAfter,
        t.performedBy,
        t.status,
        t.description,
      ])
    );
  };

  const columns: ColumnDef<TransactionRecord>[] = [
    {
      key: 'ref',
      header: 'Reference ID',
      sortValue: (r) => r.referenceId,
      render: (r) => <span className="font-mono-num text-xs font-medium">{r.referenceId}</span>,
    },
    {
      key: 'datetime',
      header: 'Date & Time',
      sortValue: (r) => `${r.date} ${r.time}`,
      render: (r) => (
        <span className="font-mono-num text-xs">
          {formatDate(r.date, dateFmt)} · {r.time}
        </span>
      ),
    },
    {
      key: 'account',
      header: 'Account',
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
            {r.accountHolderName}
          </p>
          <p className="text-[11px] font-mono-num text-slate-500">
            {r.accountNumber}
            {r.toAccountNumber ? ` → ${r.toAccountNumber}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortValue: (r) => r.transactionType,
      render: (r) => <span className="text-xs">{r.transactionType}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (r) => r.amount,
      render: (r) => (
        <span
          className={`font-mono-num font-semibold text-xs ${
            r.transactionType === 'Deposit'
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {r.transactionType === 'Deposit' ? '+' : '-'}
          {formatCurrency(r.amount, sym)}
        </span>
      ),
    },
    {
      key: 'after',
      header: 'Closing Balance',
      align: 'right',
      sortValue: (r) => r.balanceAfter,
      render: (r) => (
        <span className="font-mono-num text-xs text-slate-600 dark:text-slate-300">
          {formatCurrency(r.balanceAfter, sym)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusText status={r.status} />,
    },
    {
      key: 'receipt',
      header: 'Receipt',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => setReceiptTxn(r)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Receipt className="w-3.5 h-3.5" /> Receipt
        </button>
      ),
    },
  ];

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]';

  return (
    <div className="space-y-5">
      {/* Mandatory visible demo notice */}
      <div className="rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900/60 px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>DEMO TRANSACTION – NO REAL MONEY MOVED</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Transaction Ledger
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable history · Atomic demo balance validation · {filtered.length} matching records
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> New Transaction
            </button>
          )}
        </div>
      </div>

      {/* Filters bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-4">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Type</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | TransactionType)}
            className={inputCls}
          >
            <option value="All">All Types</option>
            <option value="Deposit">Deposit</option>
            <option value="Withdrawal">Withdrawal</option>
            <option value="Internal Demo Transfer">Internal Demo Transfer</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Account</label>
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className={inputCls}
          >
            <option value="">All Accounts</option>
            {db.accounts.map((a) => (
              <option key={a.id} value={a.accountNumber}>
                {a.accountNumber} — {a.accountHolderName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={inputCls} />
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search reference ID, name, account, or remarks..."
        searchFn={(r, q) =>
          [r.referenceId, r.accountNumber, r.accountHolderName, r.description, r.performedBy]
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
      />

      {/* New Transaction Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Post Demo Transaction"
        subtitle="DEMO TRANSACTION – NO REAL MONEY MOVED"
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
              form="txn-form"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer"
            >
              Confirm Demo Transaction
            </button>
          </>
        }
      >
        <form id="txn-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#0D1627]">
            {(['Deposit', 'Withdrawal', 'Internal Demo Transfer'] as TransactionType[]).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTxnType(type)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    txnType === type
                      ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {type === 'Internal Demo Transfer' ? 'Transfer' : type}
                </button>
              )
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {txnType === 'Internal Demo Transfer' ? 'Source Account' : 'Account'}
            </label>
            <select
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className={inputCls}
            >
              {activeAccounts.map((a) => (
                <option key={a.id} value={a.accountNumber}>
                  {a.accountNumber} — {a.accountHolderName} ({formatCurrency(a.currentBalance, sym)})
                </option>
              ))}
            </select>
            {selectedSource && (
              <p className="mt-1 text-xs text-slate-500 font-mono-num">
                Available Demo Balance: {formatCurrency(selectedSource.currentBalance, sym)}
              </p>
            )}
          </div>

          {txnType === 'Internal Demo Transfer' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Destination Account
              </label>
              <select
                required
                value={toAccountNumber}
                onChange={(e) => setToAccountNumber(e.target.value)}
                className={inputCls}
              >
                {activeAccounts
                  .filter((a) => a.accountNumber !== accountNumber)
                  .map((a) => (
                    <option key={a.id} value={a.accountNumber}>
                      {a.accountNumber} — {a.accountHolderName}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Amount ({sym})
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className={`${inputCls} font-mono-num text-base font-semibold`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Remarks / Narration
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Counter cash deposit, invoice settlement..."
              className={inputCls}
            />
          </div>
        </form>
      </Modal>

      <ReceiptModal
        open={Boolean(receiptTxn)}
        onClose={() => setReceiptTxn(null)}
        transaction={receiptTxn}
        bankProfile={db.bankProfile}
        dateFormat={dateFmt}
        currencySymbol={sym}
      />
    </div>
  );
}
