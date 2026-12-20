import React, { useMemo, useState } from 'react';
import { Plus, Calculator, Check, X, Eye, Pencil } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { LoanRecord, LoanType } from '../types';
import { createLoan, decideLoan, updateLoan } from '../services/bankStore';
import { calculateEMI, formatCurrency, formatDate } from '../utils/formatters';

const LOAN_TYPES: LoanType[] = [
  'Personal Loan',
  'Home Loan',
  'Education Loan',
  'Business Loan',
  'Vehicle Loan',
];

export function LoansPage() {
  const { db, session, can, updateDb, notify, askConfirm } = useBank();
  const [tab, setTab] = useState<'applications' | 'calculator'>('applications');
  const [statusFilter, setStatusFilter] = useState<'All' | LoanRecord['status']>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LoanRecord | null>(null);
  const [viewing, setViewing] = useState<LoanRecord | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [loanType, setLoanType] = useState<LoanType>('Personal Loan');
  const [loanAmount, setLoanAmount] = useState('500000');
  const [interestRate, setInterestRate] = useState('10.5');
  const [durationMonths, setDurationMonths] = useState('48');
  const [remarks, setRemarks] = useState('');

  // Standalone EMI Calculator state
  const [calcPrincipal, setCalcPrincipal] = useState(1500000);
  const [calcRate, setCalcRate] = useState(9.2);
  const [calcMonths, setCalcMonths] = useState(120);

  const calcResult = useMemo(
    () => calculateEMI(calcPrincipal, calcRate, calcMonths),
    [calcPrincipal, calcRate, calcMonths]
  );

  const filtered = useMemo(() => {
    if (!db) return [];
    if (statusFilter === 'All') return db.loans;
    return db.loans.filter((l) => l.status === statusFilter);
  }, [db, statusFilter]);

  if (!db) return null;
  const canCreate = can('loans.create');
  const canDecide = can('loans.decide');
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  const formEmiPreview = calculateEMI(
    Number(loanAmount) || 0,
    Number(interestRate) || 0,
    Number(durationMonths) || 1
  );

  const openNew = () => {
    setEditing(null);
    setCustomerId(db.customers[0]?.customerId ?? '');
    setLoanType('Personal Loan');
    setLoanAmount('500000');
    setInterestRate('10.5');
    setDurationMonths('48');
    setRemarks('');
    setModalOpen(true);
  };

  const openEdit = (l: LoanRecord) => {
    setEditing(l);
    setCustomerId(l.customerId);
    setLoanType(l.loanType);
    setLoanAmount(String(l.loanAmount));
    setInterestRate(String(l.interestRate));
    setDurationMonths(String(l.durationMonths));
    setRemarks(l.remarks);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        updateDb(
          updateLoan(db, session, editing.id, {
            loanType,
            loanAmount: Number(loanAmount),
            interestRate: Number(interestRate),
            durationMonths: Number(durationMonths),
            remarks,
          })
        );
        notify('success', 'Loan application updated', editing.loanId);
      } else {
        const res = createLoan(db, session, {
          customerId,
          loanType,
          loanAmount: Number(loanAmount),
          interestRate: Number(interestRate),
          durationMonths: Number(durationMonths),
          remarks,
        });
        updateDb(res.nextDb);
        notify('success', 'Demo loan application submitted', res.loan.loanId);
      }
      setModalOpen(false);
    } catch (err) {
      notify('error', 'Failed to save loan', err instanceof Error ? err.message : 'Error.');
    }
  };

  const handleDecision = (loan: LoanRecord, nextStatus: 'Approved' | 'Rejected') => {
    askConfirm({
      title: `${nextStatus === 'Approved' ? 'Approve' : 'Reject'} Demo Loan`,
      message: `Mark ${loan.loanId} (${loan.customerName} · ${formatCurrency(loan.loanAmount, sym)}) as ${nextStatus}?`,
      confirmLabel: nextStatus === 'Approved' ? 'Approve Demo Loan' : 'Reject Application',
      danger: nextStatus === 'Rejected',
      onConfirm: () => {
        try {
          updateDb(decideLoan(db, session, loan.id, nextStatus));
          notify('success', `Loan ${nextStatus}`, loan.loanId);
        } catch (err) {
          notify('error', 'Decision blocked', err instanceof Error ? err.message : 'Error.');
        }
      },
    });
  };

  const columns: ColumnDef<LoanRecord>[] = [
    {
      key: 'loanId',
      header: 'Loan ID',
      sortValue: (r) => r.loanId,
      render: (r) => <span className="font-mono-num text-xs font-medium">{r.loanId}</span>,
    },
    {
      key: 'customer',
      header: 'Applicant',
      sortValue: (r) => r.customerName,
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{r.customerName}</p>
          <p className="text-[11px] font-mono-num text-slate-500">{r.customerId}</p>
        </div>
      ),
    },
    {
      key: 'loanType',
      header: 'Loan Type',
      sortValue: (r) => r.loanType,
      render: (r) => <span className="text-xs">{r.loanType}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (r) => r.loanAmount,
      render: (r) => <span className="font-mono-num text-xs font-semibold">{formatCurrency(r.loanAmount, sym)}</span>,
    },
    {
      key: 'terms',
      header: 'Rate / Tenure',
      align: 'right',
      render: (r) => (
        <span className="font-mono-num text-xs">
          {r.interestRate}% · {r.durationMonths}m
        </span>
      ),
    },
    {
      key: 'emi',
      header: 'Monthly EMI',
      align: 'right',
      sortValue: (r) => r.emi,
      render: (r) => <span className="font-mono-num text-xs font-medium">{formatCurrency(r.emi, sym)}</span>,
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
            onClick={() => setViewing(r)}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="View Application"
          >
            <Eye className="w-4 h-4" />
          </button>
          {canCreate && r.status === 'Pending' && (
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Edit Application"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {canDecide && r.status === 'Pending' && (
            <>
              <button
                type="button"
                onClick={() => handleDecision(r, 'Approved')}
                className="p-1.5 rounded-md text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                title="Approve Demo Loan"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDecision(r, 'Rejected')}
                className="p-1.5 rounded-md text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                title="Reject Application"
              >
                <X className="w-4 h-4" />
              </button>
            </>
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
            Loan Management & EMI Desk
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Demo lending applications only · Standard reducing-balance EMI formula
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0D1627]">
            <button
              type="button"
              onClick={() => setTab('applications')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                tab === 'applications'
                  ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Applications
            </button>
            <button
              type="button"
              onClick={() => setTab('calculator')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                tab === 'calculator'
                  ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" /> EMI Calculator
            </button>
          </div>
          {canCreate && tab === 'applications' && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> New Application
            </button>
          )}
        </div>
      </div>

      {tab === 'applications' ? (
        <DataTable
          data={filtered}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search loan ID, applicant, or type..."
          searchFn={(r, q) =>
            [r.loanId, r.customerName, r.customerId, r.loanType, r.status]
              .join(' ')
              .toLowerCase()
              .includes(q)
          }
          toolbarExtra={
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D1627]">
              {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Interactive EMI Calculator
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label className="font-medium text-slate-600 dark:text-slate-300">Loan Principal ({sym})</label>
                <span className="font-mono-num font-semibold">{formatCurrency(calcPrincipal, sym)}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={10000000}
                step={25000}
                value={calcPrincipal}
                onChange={(e) => setCalcPrincipal(Number(e.target.value))}
                className="w-full accent-[var(--idrisi-primary)]"
              />
              <input
                type="number"
                min={10000}
                value={calcPrincipal}
                onChange={(e) => setCalcPrincipal(Number(e.target.value) || 0)}
                className={`${inputCls} font-mono-num`}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label className="font-medium text-slate-600 dark:text-slate-300">Annual Interest Rate (%)</label>
                <span className="font-mono-num font-semibold">{calcRate}% p.a.</span>
              </div>
              <input
                type="range"
                min={5}
                max={20}
                step={0.1}
                value={calcRate}
                onChange={(e) => setCalcRate(Number(e.target.value))}
                className="w-full accent-[var(--idrisi-primary)]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label className="font-medium text-slate-600 dark:text-slate-300">Tenure (Months)</label>
                <span className="font-mono-num font-semibold">
                  {calcMonths} months ({(calcMonths / 12).toFixed(1)} yrs)
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={360}
                step={6}
                value={calcMonths}
                onChange={(e) => setCalcMonths(Number(e.target.value))}
                className="w-full accent-[var(--idrisi-primary)]"
              />
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="text-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">Estimated Monthly EMI</p>
              <p className="mt-1 text-3xl font-bold font-mono-num text-[var(--idrisi-primary)] dark:text-blue-300">
                {formatCurrency(calcResult.emi, sym)}
              </p>
            </div>
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Principal', value: calcPrincipal },
                      { name: 'Total Interest', value: calcResult.totalInterest },
                    ]}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                  >
                    <Cell fill="#0F2547" />
                    <Cell fill="#B8933A" />
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v), sym)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Principal Amount</span>
                <span className="font-mono-num font-medium">{formatCurrency(calcPrincipal, sym)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Interest</span>
                <span className="font-mono-num font-medium text-amber-700 dark:text-amber-400">
                  {formatCurrency(calcResult.totalInterest, sym)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-semibold">
                <span>Total Payable</span>
                <span className="font-mono-num">{formatCurrency(calcResult.totalPayable, sym)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Loan Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Loan — ${editing.loanId}` : 'New Demo Loan Application'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" form="loan-form" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer">
              {editing ? 'Update Application' : 'Submit Application'}
            </button>
          </>
        }
      >
        <form id="loan-form" onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Customer</label>
              <select required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={inputCls}>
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
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Loan Type</label>
              <select value={loanType} onChange={(e) => setLoanType(e.target.value as LoanType)} className={inputCls}>
                {LOAN_TYPES.map((lt) => (
                  <option key={lt}>{lt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Loan Amount ({sym})</label>
              <input type="number" min="1000" required value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Interest Rate (% p.a.)</label>
              <input type="number" step="0.05" min="0" required value={interestRate} onChange={(e) => setInterestRate(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Duration (Months)</label>
              <input type="number" min="1" required value={durationMonths} onChange={(e) => setDurationMonths(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-[#0D1627] border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between text-xs">
            <span>Calculated Monthly EMI</span>
            <strong className="font-mono-num text-sm">{formatCurrency(formEmiPreview.emi, sym)}</strong>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Remarks</label>
            <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputCls} />
          </div>
        </form>
      </Modal>

      {/* View Loan Details */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Loan Application — ${viewing.loanId}` : ''}
        maxWidthClass="max-w-lg"
      >
        {viewing && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-xs text-slate-500">Customer</dt><dd className="font-medium">{viewing.customerName}</dd></div>
            <div><dt className="text-xs text-slate-500">Status</dt><dd className="mt-0.5"><StatusText status={viewing.status} /></dd></div>
            <div><dt className="text-xs text-slate-500">Loan Type</dt><dd>{viewing.loanType}</dd></div>
            <div><dt className="text-xs text-slate-500">Application Date</dt><dd className="font-mono-num">{formatDate(viewing.applicationDate, dateFmt)}</dd></div>
            <div><dt className="text-xs text-slate-500">Principal</dt><dd className="font-mono-num font-semibold">{formatCurrency(viewing.loanAmount, sym)}</dd></div>
            <div><dt className="text-xs text-slate-500">Interest Rate</dt><dd className="font-mono-num">{viewing.interestRate}% p.a.</dd></div>
            <div><dt className="text-xs text-slate-500">Monthly EMI</dt><dd className="font-mono-num font-semibold">{formatCurrency(viewing.emi, sym)}</dd></div>
            <div><dt className="text-xs text-slate-500">Total Payable</dt><dd className="font-mono-num">{formatCurrency(viewing.totalPayable, sym)}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-slate-500">Remarks</dt><dd className="text-xs mt-0.5">{viewing.remarks || '—'}</dd></div>
            {viewing.reviewedBy && (
              <div className="col-span-2"><dt className="text-xs text-slate-500">Reviewed By</dt><dd className="text-xs">{viewing.reviewedBy} · {formatDate(viewing.decisionDate, dateFmt)}</dd></div>
            )}
          </dl>
        )}
      </Modal>
    </div>
  );
}
