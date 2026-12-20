import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer, Search } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { BrandLogo } from '../components/BrandLogo';
import {
  downloadCSV,
  downloadExcel,
  downloadPDFReport,
  formatCurrency,
  formatDate,
} from '../utils/formatters';

type ReportId =
  | 'customer'
  | 'account'
  | 'deposit'
  | 'withdrawal'
  | 'transaction'
  | 'loan'
  | 'cash'
  | 'employee'
  | 'daily'
  | 'monthly'
  | 'yearly';

const REPORT_LIST: Array<{ id: ReportId; label: string }> = [
  { id: 'customer', label: 'Customer Report' },
  { id: 'account', label: 'Account Report' },
  { id: 'deposit', label: 'Deposit Report' },
  { id: 'withdrawal', label: 'Withdrawal Report' },
  { id: 'transaction', label: 'Transaction Report' },
  { id: 'loan', label: 'Loan Report' },
  { id: 'cash', label: 'Cash Report' },
  { id: 'employee', label: 'Employee Report' },
  { id: 'daily', label: 'Daily Report' },
  { id: 'monthly', label: 'Monthly Report' },
  { id: 'yearly', label: 'Yearly Summary' },
];

export function ReportsPage() {
  const { db, notify } = useBank();
  const [activeReport, setActiveReport] = useState<ReportId>('transaction');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState('');

  const reportData = useMemo(() => {
    if (!db) return { title: '', headers: [] as string[], rows: [] as (string | number)[][], summary: '' };
    const sym = db.appSettings.currencySymbol;
    const inRange = (d?: string) => {
      if (!d) return true;
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    };
    const matchQ = (row: (string | number)[]) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return row.join(' ').toLowerCase().includes(q);
    };

    let title = '';
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let summary = '';

    switch (activeReport) {
      case 'customer':
        title = 'Customer Report';
        headers = ['Customer ID', 'Full Name', 'Mobile', 'Email', 'City', 'Occupation', 'Registered', 'Status'];
        rows = db.customers
          .filter((c) => inRange(c.registrationDate))
          .map((c) => [c.customerId, c.fullName, c.mobileNumber, c.email, c.city, c.occupation, c.registrationDate, c.status]);
        summary = `Total Customers: ${rows.filter(matchQ).length}`;
        break;
      case 'account': {
        title = 'Account Report';
        headers = ['Account No', 'Customer ID', 'Holder', 'Type', 'Opened', 'Demo Balance', 'Rate (%)', 'Status'];
        const list = db.accounts.filter((a) => inRange(a.openingDate));
        rows = list.map((a) => [a.accountNumber, a.customerId, a.accountHolderName, a.accountType, a.openingDate, a.currentBalance, a.interestRate, a.status]);
        summary = `Total Combined Balance: ${formatCurrency(list.reduce((s, a) => s + a.currentBalance, 0), sym)}`;
        break;
      }
      case 'deposit': {
        title = 'Deposit Report';
        headers = ['Reference', 'Date', 'Account', 'Holder', 'Amount', 'Closing Balance', 'Performed By'];
        const list = db.transactions.filter((t) => t.transactionType === 'Deposit' && inRange(t.date));
        rows = list.map((t) => [t.referenceId, t.date, t.accountNumber, t.accountHolderName, t.amount, t.balanceAfter, t.performedBy]);
        summary = `Total Deposits: ${formatCurrency(list.reduce((s, t) => s + t.amount, 0), sym)}`;
        break;
      }
      case 'withdrawal': {
        title = 'Withdrawal Report';
        headers = ['Reference', 'Date', 'Account', 'Holder', 'Amount', 'Closing Balance', 'Performed By'];
        const list = db.transactions.filter((t) => t.transactionType === 'Withdrawal' && inRange(t.date));
        rows = list.map((t) => [t.referenceId, t.date, t.accountNumber, t.accountHolderName, t.amount, t.balanceAfter, t.performedBy]);
        summary = `Total Withdrawals: ${formatCurrency(list.reduce((s, t) => s + t.amount, 0), sym)}`;
        break;
      }
      case 'transaction': {
        title = 'Transaction Report';
        headers = ['Reference', 'Date', 'Time', 'Account', 'Holder', 'Type', 'Amount', 'Status'];
        const list = db.transactions.filter((t) => inRange(t.date));
        rows = list.map((t) => [t.referenceId, t.date, t.time, t.accountNumber, t.accountHolderName, t.transactionType, t.amount, t.status]);
        summary = `Transactions: ${list.length} · Volume: ${formatCurrency(list.reduce((s, t) => s + t.amount, 0), sym)}`;
        break;
      }
      case 'loan': {
        title = 'Loan Report';
        headers = ['Loan ID', 'Customer', 'Type', 'Amount', 'Rate (%)', 'Months', 'EMI', 'Status'];
        const list = db.loans.filter((l) => inRange(l.applicationDate));
        rows = list.map((l) => [l.loanId, l.customerName, l.loanType, l.loanAmount, l.interestRate, l.durationMonths, l.emi, l.status]);
        summary = `Total Loan Portfolio: ${formatCurrency(list.reduce((s, l) => s + l.loanAmount, 0), sym)}`;
        break;
      }
      case 'cash':
        title = 'Cash Register Report';
        headers = ['Date', 'Opening', 'Deposits', 'Withdrawals', 'Expected', 'Actual', 'Variance', 'Status'];
        rows = db.cashRegister
          .filter((c) => inRange(c.registerDate))
          .map((c) => [c.registerDate, c.openingCash, c.cashDeposits, c.cashWithdrawals, c.expectedClosingCash, c.actualClosingCash, c.difference, c.status]);
        summary = `Entries: ${rows.length}`;
        break;
      case 'employee':
        title = 'Employee Report';
        headers = ['Employee ID', 'Name', 'Designation', 'Department', 'Mobile', 'Joining Date', 'Salary Demo', 'Status'];
        rows = db.employees.map((e) => [e.employeeId, e.name, e.designation, e.department, e.mobile, e.joiningDate, e.salaryDemo, e.status]);
        summary = `Staff Count: ${rows.length} · Monthly Payroll: ${formatCurrency(db.employees.reduce((s, e) => s + e.salaryDemo, 0), sym)}`;
        break;
      case 'daily': {
        title = 'Daily Transaction Summary';
        headers = ['Date', 'Txn Count', 'Deposits', 'Withdrawals', 'Transfers'];
        const map = new Map<string, { count: number; dep: number; wdr: number; trf: number }>();
        db.transactions.filter((t) => inRange(t.date)).forEach((t) => {
          const cur = map.get(t.date) ?? { count: 0, dep: 0, wdr: 0, trf: 0 };
          cur.count += 1;
          if (t.transactionType === 'Deposit') cur.dep += t.amount;
          if (t.transactionType === 'Withdrawal') cur.wdr += t.amount;
          if (t.transactionType === 'Internal Demo Transfer') cur.trf += t.amount;
          map.set(t.date, cur);
        });
        rows = Array.from(map.entries())
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([d, v]) => [d, v.count, v.dep, v.wdr, v.trf]);
        summary = `Active Days: ${rows.length}`;
        break;
      }
      case 'monthly': {
        title = 'Monthly Summary Report';
        headers = ['Month', 'Txn Count', 'Total Deposits', 'Total Withdrawals', 'Net Flow'];
        const map = new Map<string, { count: number; dep: number; wdr: number }>();
        db.transactions.filter((t) => inRange(t.date)).forEach((t) => {
          const m = t.date.slice(0, 7);
          const cur = map.get(m) ?? { count: 0, dep: 0, wdr: 0 };
          cur.count += 1;
          if (t.transactionType === 'Deposit') cur.dep += t.amount;
          if (t.transactionType === 'Withdrawal') cur.wdr += t.amount;
          map.set(m, cur);
        });
        rows = Array.from(map.entries())
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([m, v]) => [m, v.count, v.dep, v.wdr, v.dep - v.wdr]);
        summary = `Months Covered: ${rows.length}`;
        break;
      }
      case 'yearly': {
        title = 'Yearly Summary Report';
        headers = ['Year', 'Txn Count', 'Total Deposits', 'Total Withdrawals', 'Net Flow'];
        const map = new Map<string, { count: number; dep: number; wdr: number }>();
        db.transactions.forEach((t) => {
          const y = t.date.slice(0, 4);
          const cur = map.get(y) ?? { count: 0, dep: 0, wdr: 0 };
          cur.count += 1;
          if (t.transactionType === 'Deposit') cur.dep += t.amount;
          if (t.transactionType === 'Withdrawal') cur.wdr += t.amount;
          map.set(y, cur);
        });
        rows = Array.from(map.entries())
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([y, v]) => [y, v.count, v.dep, v.wdr, v.dep - v.wdr]);
        summary = `Years Covered: ${rows.length}`;
        break;
      }
    }

    return { title, headers, rows: rows.filter(matchQ), summary };
  }, [db, activeReport, fromDate, toDate, query]);

  if (!db) return null;

  const handleExportCSV = () => {
    downloadCSV(`idrisi-${activeReport}-report`, reportData.headers, reportData.rows);
    notify('success', 'CSV exported', `${reportData.title} downloaded.`);
  };

  const handleExportExcel = () => {
    downloadExcel(
      `idrisi-${activeReport}-report`,
      reportData.title,
      reportData.headers,
      reportData.rows
    );
    notify('success', 'Excel exported', `${reportData.title}.xlsx downloaded.`);
  };

  const handleExportPDF = () => {
    downloadPDFReport(
      `idrisi-${activeReport}-report`,
      reportData.title,
      db.bankProfile,
      reportData.headers,
      reportData.rows,
      reportData.summary
    );
    notify('success', 'PDF exported', `${reportData.title}.pdf downloaded.`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Report Selector */}
        <div className="lg:col-span-3 no-print">
          <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-2 space-y-0.5">
            <p className="px-3 py-2 text-xs font-semibold text-slate-500">Available Reports</p>
            {REPORT_LIST.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveReport(r.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeReport === r.id
                    ? 'bg-[var(--idrisi-primary)] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Report Body */}
        <div className="lg:col-span-9 space-y-4">
          <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-4 flex flex-col xl:flex-row xl:items-end justify-between gap-3 no-print">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Search</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter report rows..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1627]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1627]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1627]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button type="button" onClick={handleExportExcel} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
              <button type="button" onClick={handleExportPDF} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>

          {/* Printable Report Card with Bank/Branch Letterhead */}
          <div className="print-area rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandLogo logoDataUrl={db.bankProfile.logoDataUrl} size={40} />
                <div>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {db.bankProfile.bankName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {db.bankProfile.branchName} ({db.bankProfile.branchCode}) · IFSC Demo:{' '}
                    {db.bankProfile.ifscDemoCode}
                  </p>
                </div>
              </div>
              <div className="sm:text-right text-xs text-slate-500">
                <p className="font-semibold text-slate-900 dark:text-slate-100">{reportData.title}</p>
                <p>Generated: {formatDate(new Date().toISOString(), db.appSettings.dateFormat)}</p>
                <p className="text-amber-700 dark:text-amber-400 font-medium">DEMO REPORT — FICTIONAL DATA</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-[#0D1627] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    {reportData.headers.map((h) => (
                      <th key={h} className="px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={reportData.headers.length} className="px-4 py-10 text-center text-slate-500">
                        No records match the current report filters.
                      </td>
                    </tr>
                  ) : (
                    reportData.rows.map((row, idx) => (
                      <tr key={idx}>
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={`px-4 py-2 whitespace-nowrap ${
                              typeof cell === 'number' ? 'font-mono-num' : ''
                            }`}
                          >
                            {typeof cell === 'number' &&
                            /balance|amount|emi|opening|deposit|withdrawal|expected|actual|variance|salary|flow/i.test(
                              reportData.headers[ci]
                            )
                              ? formatCurrency(cell, db.appSettings.currencySymbol)
                              : String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1627] flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium">{reportData.summary}</span>
              <span className="tabular-nums">{reportData.rows.length} rows</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
