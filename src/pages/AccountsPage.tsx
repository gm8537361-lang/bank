import React, { useMemo, useState } from 'react';
import { Plus, FileText, Pencil, XCircle, Printer, Download } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { AccountRecord, AccountStatus, AccountType } from '../types';
import { closeAccount, openAccount, updateAccount } from '../services/bankStore';
import {
  downloadCSV,
  formatCurrency,
  formatDate,
  todayISO,
} from '../utils/formatters';

const DEFAULT_RATES: Record<AccountType, number> = {
  Savings: 4.0,
  Current: 0.0,
  'Fixed Deposit': 7.25,
  'Recurring Deposit': 6.5,
};

export function AccountsPage() {
  const { db, session, can, updateDb, notify, askConfirm } = useBank();
  const [typeFilter, setTypeFilter] = useState<'All' | AccountType>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AccountRecord | null>(null);
  const [statementAcc, setStatementAcc] = useState<AccountRecord | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('Savings');
  const [openingDate, setOpeningDate] = useState(todayISO());
  const [openingBalance, setOpeningBalance] = useState('10000');
  const [interestRate, setInterestRate] = useState('4');
  const [status, setStatus] = useState<AccountStatus>('Active');

  const filtered = useMemo(() => {
    if (!db) return [];
    if (typeFilter === 'All') return db.accounts;
    return db.accounts.filter((a) => a.accountType === typeFilter);
  }, [db, typeFilter]);

  if (!db) return null;
  const canManage = can('accounts.manage');
  const canClose = can('accounts.close');
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  const openAdd = () => {
    setEditing(null);
    setCustomerId(db.customers[0]?.customerId ?? '');
    setAccountType('Savings');
    setOpeningDate(todayISO());
    setOpeningBalance('10000');
    setInterestRate('4');
    setStatus('Active');
    setModalOpen(true);
  };

  const openEdit = (acc: AccountRecord) => {
    setEditing(acc);
    setCustomerId(acc.customerId);
    setAccountType(acc.accountType);
    setOpeningDate(acc.openingDate);
    setOpeningBalance(String(acc.openingBalance));
    setInterestRate(String(acc.interestRate));
    setStatus(acc.status);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        updateDb(
          updateAccount(db, session, editing.id, {
            accountType,
            status,
            interestRate: Number(interestRate) || 0,
          })
        );
        notify('success', 'Account updated', editing.accountNumber);
      } else {
        const res = openAccount(db, session, {
          customerId,
          accountType,
          openingDate,
          openingBalance: Number(openingBalance),
          interestRate: Number(interestRate) || 0,
          status,
        });
        updateDb(res.nextDb);
        notify('success', 'Demo account opened', `Account No: ${res.account.accountNumber}`);
      }
      setModalOpen(false);
    } catch (err) {
      notify('error', 'Account action failed', err instanceof Error ? err.message : 'Error.');
    }
  };

  const handleCloseAccount = (acc: AccountRecord) => {
    askConfirm({
      title: 'Close Account',
      message: `Close demo account ${acc.accountNumber} (${acc.accountHolderName})? Accounts with a balance greater than ₹0.00 cannot be closed.`,
      confirmLabel: 'Close Account',
      danger: true,
      onConfirm: () => {
        try {
          updateDb(closeAccount(db, session, acc.id));
          notify('success', 'Account closed', acc.accountNumber);
        } catch (err) {
          notify('error', 'Cannot close account', err instanceof Error ? err.message : 'Failed.');
        }
      },
    });
  };

  const statementTxns = useMemo(() => {
    if (!statementAcc) return [];
    return db.transactions.filter(
      (t) =>
        t.accountNumber === statementAcc.accountNumber ||
        t.toAccountNumber === statementAcc.accountNumber
    );
  }, [db.transactions, statementAcc]);

  const columns: ColumnDef<AccountRecord>[] = [
    {
      key: 'accountNumber',
      header: 'Account Number',
      sortValue: (r) => r.accountNumber,
      render: (r) => <span className="font-mono-num text-xs font-medium">{r.accountNumber}</span>,
    },
    {
      key: 'holder',
      header: 'Account Holder',
      sortValue: (r) => r.accountHolderName,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{r.accountHolderName}</p>
          <p className="text-[11px] font-mono-num text-slate-500">{r.customerId}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortValue: (r) => r.accountType,
      render: (r) => (
        <span className="text-xs">
          {r.accountType} · <span className="font-mono-num">{r.interestRate}%</span>
        </span>
      ),
    },
    {
      key: 'openingDate',
      header: 'Opened',
      sortValue: (r) => r.openingDate,
      render: (r) => <span className="text-xs font-mono-num">{formatDate(r.openingDate, dateFmt)}</span>,
    },
    {
      key: 'balance',
      header: 'Demo Balance',
      align: 'right',
      sortValue: (r) => r.currentBalance,
      render: (r) => (
        <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
          {formatCurrency(r.currentBalance, sym)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusText status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setStatementAcc(r)}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Account Statement"
          >
            <FileText className="w-4 h-4" />
          </button>
          {canManage && r.status !== 'Closed' && (
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="p-1.5 rounded-md text-slate-500 hover:text-[var(--idrisi-secondary)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Edit Account"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {canClose && r.status !== 'Closed' && (
            <button
              type="button"
              onClick={() => handleCloseAccount(r)}
              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              title="Close Account"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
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
            Account Registry
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {db.accounts.length} demo accounts · Total Balance:{' '}
            <span className="font-mono-num font-medium text-slate-700 dark:text-slate-200">
              {formatCurrency(
                db.accounts.reduce((s, a) => s + a.currentBalance, 0),
                sym
              )}
            </span>
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Open Account
          </button>
        )}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        searchPlaceholder="Search account number, holder, or ID..."
        searchFn={(r, q) =>
          [r.accountNumber, r.accountHolderName, r.customerId, r.accountType]
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D1627]">
            {(['All', 'Savings', 'Current', 'Fixed Deposit', 'Recurring Deposit'] as const).map(
              (tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTypeFilter(tp)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    typeFilter === tp
                      ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tp}
                </button>
              )
            )}
          </div>
        }
      />

      {/* Open / Edit Account Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Account — ${editing.accountNumber}` : 'Open New Demo Account'}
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
              form="account-form"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Open Account'}
            </button>
          </>
        }
      >
        <form id="account-form" onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Customer
              </label>
              <select
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className={inputCls}
              >
                {db.customers.map((c) => (
                  <option key={c.id} value={c.customerId}>
                    {c.customerId} — {c.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Account Type
              </label>
              <select
                value={accountType}
                onChange={(e) => {
                  const next = e.target.value as AccountType;
                  setAccountType(next);
                  setInterestRate(String(DEFAULT_RATES[next]));
                }}
                className={inputCls}
              >
                <option>Savings</option>
                <option>Current</option>
                <option>Fixed Deposit</option>
                <option>Recurring Deposit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Interest Rate (% p.a.)
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className={`${inputCls} font-mono-num`}
              />
            </div>
          </div>

          {!editing && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Opening Date
                </label>
                <input
                  type="date"
                  required
                  value={openingDate}
                  onChange={(e) => setOpeningDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Opening Demo Balance ({sym})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  className={`${inputCls} font-mono-num`}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Account Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
              className={inputCls}
            >
              <option>Active</option>
              <option>Dormant</option>
              <option>Frozen</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Account Statement Modal */}
      <Modal
        open={Boolean(statementAcc)}
        onClose={() => setStatementAcc(null)}
        title="Account Statement"
        subtitle={
          statementAcc
            ? `${statementAcc.accountNumber} · ${statementAcc.accountHolderName}`
            : ''
        }
        maxWidthClass="max-w-3xl"
        footer={
          statementAcc && (
            <>
              <button
                type="button"
                onClick={() =>
                  downloadCSV(
                    `statement-${statementAcc.accountNumber}`,
                    ['Ref ID', 'Date', 'Time', 'Type', 'Description', 'Amount', 'Balance After'],
                    statementTxns.map((t) => [
                      t.referenceId,
                      t.date,
                      t.time,
                      t.transactionType,
                      t.description,
                      t.amount,
                      t.balanceAfter,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Statement
              </button>
            </>
          )
        }
      >
        {statementAcc && (
          <div className="print-area space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-3.5 rounded-lg bg-slate-50 dark:bg-[#0D1627] border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-slate-500">Product</p>
                <p className="font-semibold">{statementAcc.accountType}</p>
              </div>
              <div>
                <p className="text-slate-500">Branch</p>
                <p className="font-semibold">{statementAcc.branchCode}</p>
              </div>
              <div>
                <p className="text-slate-500">Opening Balance</p>
                <p className="font-mono-num font-semibold">
                  {formatCurrency(statementAcc.openingBalance, sym)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Current Demo Balance</p>
                <p className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(statementAcc.currentBalance, sym)}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#0D1627] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Reference</th>
                    <th className="px-3 py-2 font-semibold">Type</th>
                    <th className="px-3 py-2 font-semibold">Description</th>
                    <th className="px-3 py-2 font-semibold text-right">Amount</th>
                    <th className="px-3 py-2 font-semibold text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {statementTxns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                        No transactions recorded for this account.
                      </td>
                    </tr>
                  ) : (
                    statementTxns.map((t) => (
                      <tr key={t.id}>
                        <td className="px-3 py-2 font-mono-num whitespace-nowrap">
                          {formatDate(t.date, dateFmt)}
                        </td>
                        <td className="px-3 py-2 font-mono-num whitespace-nowrap">{t.referenceId}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{t.transactionType}</td>
                        <td className="px-3 py-2">{t.description}</td>
                        <td className="px-3 py-2 font-mono-num text-right whitespace-nowrap">
                          {formatCurrency(t.amount, sym)}
                        </td>
                        <td className="px-3 py-2 font-mono-num text-right font-medium whitespace-nowrap">
                          {formatCurrency(t.balanceAfter, sym)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
