import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  WalletCards,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  HandCoins,
  Clock,
  Banknote,
  ArrowLeftRight,
  CalendarDays,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useBank } from '../context/BankContext';
import { StatCard } from '../components/StatCard';
import { StatusText } from '../components/StatusText';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  todayISO,
} from '../utils/formatters';

const CHART_COLORS = ['#0F2547', '#1E4B8F', '#B8933A', '#157355'];

export function DashboardPage() {
  const { db, can } = useBank();
  const navigate = useNavigate();

  const metrics = useMemo(() => {
    if (!db) return null;
    const today = todayISO();
    const currentMonth = today.slice(0, 7);

    const totalCustomers = db.customers.length;
    const totalAccounts = db.accounts.length;
    const activeAccounts = db.accounts.filter((a) => a.status === 'Active').length;
    const totalDeposits = db.transactions
      .filter((t) => t.transactionType === 'Deposit' && t.status === 'Completed')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalWithdrawals = db.transactions
      .filter((t) => t.transactionType === 'Withdrawal' && t.status === 'Completed')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalLoans = db.loans.reduce((acc, l) => acc + l.loanAmount, 0);
    const pendingLoans = db.loans.filter((l) => l.status === 'Pending').length;
    const latestRegister = [...db.cashRegister].sort((a, b) =>
      b.registerDate.localeCompare(a.registerDate)
    )[0];
    const availableDemoCash = latestRegister?.actualClosingCash ?? 0;
    const todayTransactions = db.transactions.filter((t) => t.date === today).length;
    const monthlyTransactions = db.transactions.filter((t) =>
      t.date.startsWith(currentMonth)
    ).length;

    // Daily transaction volume (last 7 days)
    const dailyMap = new Map<string, { label: string; deposits: number; withdrawals: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      dailyMap.set(iso, {
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        deposits: 0,
        withdrawals: 0,
      });
    }
    db.transactions.forEach((t) => {
      const bucket = dailyMap.get(t.date);
      if (!bucket) return;
      if (t.transactionType === 'Deposit') bucket.deposits += t.amount;
      else if (t.transactionType === 'Withdrawal') bucket.withdrawals += t.amount;
    });

    // Monthly deposits (last 6 months)
    const monthlyMap = new Map<string, { month: string; deposits: number; transfers: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, {
        month: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        deposits: 0,
        transfers: 0,
      });
    }
    db.transactions.forEach((t) => {
      const key = t.date.slice(0, 7);
      const bucket = monthlyMap.get(key);
      if (!bucket) return;
      if (t.transactionType === 'Deposit') bucket.deposits += t.amount;
      if (t.transactionType === 'Internal Demo Transfer') bucket.transfers += t.amount;
    });

    // Account type distribution
    const types: Array<'Savings' | 'Current' | 'Fixed Deposit' | 'Recurring Deposit'> = [
      'Savings',
      'Current',
      'Fixed Deposit',
      'Recurring Deposit',
    ];
    const accountDistribution = types.map((type) => {
      const matching = db.accounts.filter((a) => a.accountType === type);
      return {
        name: type,
        count: matching.length,
        balance: matching.reduce((s, a) => s + a.currentBalance, 0),
      };
    });

    return {
      totalCustomers,
      totalAccounts,
      activeAccounts,
      totalDeposits,
      totalWithdrawals,
      totalLoans,
      pendingLoans,
      availableDemoCash,
      todayTransactions,
      monthlyTransactions,
      dailyChart: Array.from(dailyMap.values()),
      monthlyChart: Array.from(monthlyMap.values()),
      accountDistribution,
    };
  }, [db]);

  if (!db || !metrics) return null;
  const sym = db.appSettings.currencySymbol;
  const dateFmt = db.appSettings.dateFormat;

  return (
    <div className="space-y-6">
      {/* Branch intro + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {db.bankProfile.branchName} · {db.bankProfile.branchCode} · IFSC Demo:{' '}
            <span className="font-mono-num">{db.bankProfile.ifscDemoCode}</span>
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Branch Operations Overview
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can('customers.manage') && (
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add Customer
            </button>
          )}
          {can('accounts.manage') && (
            <button
              type="button"
              onClick={() => navigate('/accounts')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Open Account
            </button>
          )}
          {can('transactions.create') && (
            <button
              type="button"
              onClick={() => navigate('/transactions')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> New Transaction
            </button>
          )}
        </div>
      </div>

      {/* 10 Database-driven KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <StatCard
          label="Total Customers"
          value={metrics.totalCustomers}
          detail="Live branch registry"
          icon={<Users className="w-4 h-4" />}
          accent="primary"
          onClick={() => navigate('/customers')}
        />
        <StatCard
          label="Total Accounts"
          value={metrics.totalAccounts}
          detail="Savings, Current, FD, RD"
          icon={<WalletCards className="w-4 h-4" />}
          accent="primary"
          onClick={() => navigate('/accounts')}
        />
        <StatCard
          label="Active Accounts"
          value={metrics.activeAccounts}
          detail={`${Math.round((metrics.activeAccounts / Math.max(1, metrics.totalAccounts)) * 100)}% operational`}
          icon={<ShieldCheck className="w-4 h-4" />}
          accent="emerald"
          onClick={() => navigate('/accounts')}
        />
        <StatCard
          label="Total Deposits"
          value={formatCompactCurrency(metrics.totalDeposits, sym)}
          detail={formatCurrency(metrics.totalDeposits, sym)}
          icon={<TrendingUp className="w-4 h-4" />}
          accent="emerald"
          onClick={() => navigate('/transactions')}
        />
        <StatCard
          label="Total Withdrawals"
          value={formatCompactCurrency(metrics.totalWithdrawals, sym)}
          detail={formatCurrency(metrics.totalWithdrawals, sym)}
          icon={<TrendingDown className="w-4 h-4" />}
          accent="crimson"
          onClick={() => navigate('/transactions')}
        />
        <StatCard
          label="Total Loans"
          value={formatCompactCurrency(metrics.totalLoans, sym)}
          detail={`${db.loans.length} applications`}
          icon={<HandCoins className="w-4 h-4" />}
          accent="gold"
          onClick={() => navigate('/loans')}
        />
        <StatCard
          label="Pending Loans"
          value={metrics.pendingLoans}
          detail="Awaiting branch review"
          icon={<Clock className="w-4 h-4" />}
          accent="gold"
          onClick={() => navigate('/loans')}
        />
        <StatCard
          label="Available Demo Cash"
          value={formatCompactCurrency(metrics.availableDemoCash, sym)}
          detail="Latest cash register"
          icon={<Banknote className="w-4 h-4" />}
          accent="primary"
          onClick={() => navigate('/cash')}
        />
        <StatCard
          label="Today's Transactions"
          value={metrics.todayTransactions}
          detail={formatDate(todayISO(), dateFmt)}
          icon={<ArrowLeftRight className="w-4 h-4" />}
          onClick={() => navigate('/transactions')}
        />
        <StatCard
          label="Monthly Transactions"
          value={metrics.monthlyTransactions}
          detail="Current calendar month"
          icon={<CalendarDays className="w-4 h-4" />}
          onClick={() => navigate('/reports')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Daily Transaction Activity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deposits vs. withdrawals across the last 7 days
              </p>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.dailyChart} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactCurrency(Number(v), '')}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), sym)}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #334155',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="deposits" name="Deposits" fill="var(--idrisi-primary, #0F2547)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="withdrawals" name="Withdrawals" fill="var(--idrisi-accent, #B8933A)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Account Type Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Accounts by product category and balance share
          </p>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.accountDistribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {metrics.accountDistribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name) => [`${val} accounts`, name]}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #334155',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {metrics.accountDistribution.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-mono-num font-medium text-slate-900 dark:text-slate-100">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Deposits Chart */}
      <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Monthly Deposit Trend
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cumulative demo deposits recorded over the past 6 months
            </p>
          </div>
        </div>
        <div className="h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={metrics.monthlyChart}>
              <defs>
                <linearGradient id="idrisiDepositFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1E4B8F" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#1E4B8F" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactCurrency(Number(v), '')}
              />
              <Tooltip
                formatter={(val) => formatCurrency(Number(val), sym)}
                contentStyle={{
                  borderRadius: 8,
                  border: '1px solid #334155',
                  backgroundColor: '#0F172A',
                  color: '#F8FAFC',
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="deposits"
                name="Deposits"
                stroke="#1E4B8F"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#idrisiDepositFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Lists Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Recent Transactions */}
        <div className="xl:col-span-1 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Transactions
            </h3>
            <button
              type="button"
              onClick={() => navigate('/transactions')}
              className="text-xs font-medium text-[var(--idrisi-accent)] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {db.transactions.slice(0, 5).map((t) => (
              <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {t.accountHolderName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t.transactionType} · {formatDate(t.date, dateFmt)}
                  </p>
                </div>
                <span
                  className={`text-xs font-mono-num font-semibold shrink-0 ${
                    t.transactionType === 'Deposit'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {t.transactionType === 'Deposit' ? '+' : '-'}
                  {formatCompactCurrency(t.amount, sym)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Customers */}
        <div className="xl:col-span-1 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Customers
            </h3>
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="text-xs font-medium text-[var(--idrisi-accent)] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {db.customers.slice(0, 5).map((c) => (
              <div key={c.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {c.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {c.customerId} · {c.city}
                  </p>
                </div>
                <StatusText status={c.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Recent Loan Applications */}
        <div className="xl:col-span-1 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Loan Applications
            </h3>
            <button
              type="button"
              onClick={() => navigate('/loans')}
              className="text-xs font-medium text-[var(--idrisi-accent)] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {db.loans.slice(0, 5).map((l) => (
              <div key={l.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {l.customerName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {l.loanType} · {formatCompactCurrency(l.loanAmount, sym)}
                  </p>
                </div>
                <StatusText status={l.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
