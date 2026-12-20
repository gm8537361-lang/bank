import {
  AccountRecord,
  AppSettings,
  AttendanceRecord,
  AuditLogRecord,
  AuthSession,
  BankDatabase,
  BankProfile,
  CashRegisterEntry,
  CustomerRecord,
  EmployeeRecord,
  LoanRecord,
  NotificationCategory,
  PermissionKey,
  RoleId,
  ThemeSettings,
  TransactionRecord,
  TransactionType,
  UserRecord,
} from '../types';
import { buildSeedDatabase } from './seedData';
import {
  calculateEMI,
  generateAccountNumber,
  generateCustomerId,
  generateEmployeeId,
  generateLoanId,
  generateSalt,
  generateTransactionRef,
  hashPassword,
  nowTimeHMS,
  todayISO,
  uid,
} from '../utils/formatters';

const DB_STORAGE_KEY = 'idrisi_bank_studio_db_v1';
const SESSION_STORAGE_KEY = 'idrisi_bank_studio_session_v1';

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export async function loadDatabase(): Promise<BankDatabase> {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BankDatabase;
      if (parsed && parsed.bankProfile && Array.isArray(parsed.customers) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to clean seed initialization if storage is corrupt
  }
  const seeded = await buildSeedDatabase();
  saveDatabase(seeded);
  return seeded;
}

export function saveDatabase(db: BankDatabase): void {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.userId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }
}

export function hasPermission(
  db: BankDatabase,
  roleId: RoleId | undefined,
  permission: PermissionKey
): boolean {
  if (!roleId) return false;
  if (roleId === 'super_admin') return true;
  const role = db.roles.find((r) => r.id === roleId);
  return Boolean(role?.permissions.includes(permission));
}

function assertPermission(
  db: BankDatabase,
  session: AuthSession | null,
  permission: PermissionKey
): AuthSession {
  if (!session) {
    throw new PermissionError('You must be signed in to perform this action.');
  }
  if (!hasPermission(db, session.roleId, permission)) {
    throw new PermissionError(
      `Access denied. Your role (${session.roleId.replace(/_/g, ' ')}) does not have "${permission}" permission.`
    );
  }
  return session;
}

function appendAudit(
  db: BankDatabase,
  session: AuthSession | null,
  action: string,
  module: string,
  details: string,
  entityId?: string
): AuditLogRecord[] {
  const entry: AuditLogRecord = {
    id: uid('aud'),
    timestamp: new Date().toISOString(),
    userId: session?.userId ?? 'system',
    username: session?.username ?? 'system',
    roleId: session?.roleId ?? 'super_admin',
    action,
    module,
    entityId,
    details,
  };
  return [entry, ...db.auditLogs].slice(0, 500);
}

function appendNotification(
  db: BankDatabase,
  category: NotificationCategory,
  title: string,
  message: string
) {
  return [
    {
      id: uid('notif'),
      category,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    },
    ...db.notifications,
  ].slice(0, 120);
}

export async function authenticateUser(
  db: BankDatabase,
  identifier: string,
  password: string
): Promise<{ session: AuthSession; nextDb: BankDatabase }> {
  const normalized = identifier.trim().toLowerCase();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === normalized || u.username.toLowerCase() === normalized
  );
  if (!user) {
    throw new Error('Invalid username/email or password.');
  }
  if (user.status !== 'Active') {
    throw new Error('This user account is deactivated. Contact a Super Admin.');
  }
  const computedHash = await hashPassword(password, user.passwordSalt);
  if (computedHash !== user.passwordHash) {
    const failedHistory = [
      {
        id: uid('lh'),
        userId: user.id,
        username: user.username,
        roleId: user.roleId,
        timestamp: new Date().toISOString(),
        event: 'Login' as const,
        status: 'Failed' as const,
      },
      ...db.loginHistory,
    ].slice(0, 200);
    const nextDb = { ...db, loginHistory: failedHistory };
    saveDatabase(nextDb);
    throw new Error('Invalid username/email or password.');
  }

  const now = new Date().toISOString();
  const session: AuthSession = {
    userId: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    roleId: user.roleId,
    department: user.department,
    loggedInAt: now,
  };

  const nextDb: BankDatabase = {
    ...db,
    users: db.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: now } : u)),
    loginHistory: [
      {
        id: uid('lh'),
        userId: user.id,
        username: user.username,
        roleId: user.roleId,
        timestamp: now,
        event: 'Login' as const,
        status: 'Success' as const,
      },
      ...db.loginHistory,
    ].slice(0, 200),
    auditLogs: appendAudit(db, session, 'USER_LOGIN', 'Authentication', `${user.fullName} signed in.`, user.id),
  };
  saveDatabase(nextDb);
  saveSession(session);
  return { session, nextDb };
}

export function requestPasswordReset(
  db: BankDatabase,
  identifier: string
): { resetCode: string; email: string; nextDb: BankDatabase } {
  const normalized = identifier.trim().toLowerCase();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === normalized || u.username.toLowerCase() === normalized
  );
  if (!user) {
    throw new Error('No account found with that email or username.');
  }
  const resetCode = String(Math.floor(100000 + Math.random() * 900000));
  const nextDb: BankDatabase = {
    ...db,
    users: db.users.map((u) => (u.id === user.id ? { ...u, resetCode, updatedAt: new Date().toISOString() } : u)),
    notifications: appendNotification(
      db,
      'System',
      'Demo Password Reset Code Generated',
      `Recovery code generated for ${user.username}. Check the login recovery panel.`
    ),
  };
  saveDatabase(nextDb);
  return { resetCode, email: user.email, nextDb };
}

export async function confirmPasswordReset(
  db: BankDatabase,
  identifier: string,
  code: string,
  newPassword: string
): Promise<BankDatabase> {
  if (newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
  const normalized = identifier.trim().toLowerCase();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === normalized || u.username.toLowerCase() === normalized
  );
  if (!user || !user.resetCode || user.resetCode !== code.trim()) {
    throw new Error('Invalid or expired recovery code.');
  }
  const salt = generateSalt();
  const hash = await hashPassword(newPassword, salt);
  const now = new Date().toISOString();
  const nextDb: BankDatabase = {
    ...db,
    users: db.users.map((u) =>
      u.id === user.id
        ? { ...u, passwordSalt: salt, passwordHash: hash, resetCode: undefined, updatedAt: now }
        : u
    ),
    loginHistory: [
      {
        id: uid('lh'),
        userId: user.id,
        username: user.username,
        roleId: user.roleId,
        timestamp: now,
        event: 'Password Reset' as const,
        status: 'Success' as const,
      },
      ...db.loginHistory,
    ].slice(0, 200),
    auditLogs: appendAudit(
      db,
      {
        userId: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roleId: user.roleId,
        department: user.department,
        loggedInAt: now,
      },
      'PASSWORD_RESET',
      'Authentication',
      `Password reset completed for ${user.username}.`,
      user.id
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export async function changeOwnPassword(
  db: BankDatabase,
  session: AuthSession,
  currentPassword: string,
  newPassword: string
): Promise<BankDatabase> {
  if (newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) throw new Error('User record not found.');
  const currentHash = await hashPassword(currentPassword, user.passwordSalt);
  if (currentHash !== user.passwordHash) {
    throw new Error('Current password is incorrect.');
  }
  const salt = generateSalt();
  const hash = await hashPassword(newPassword, salt);
  const now = new Date().toISOString();
  const nextDb: BankDatabase = {
    ...db,
    users: db.users.map((u) =>
      u.id === user.id ? { ...u, passwordSalt: salt, passwordHash: hash, updatedAt: now } : u
    ),
    loginHistory: [
      {
        id: uid('lh'),
        userId: user.id,
        username: user.username,
        roleId: user.roleId,
        timestamp: now,
        event: 'Password Changed' as const,
        status: 'Success' as const,
      },
      ...db.loginHistory,
    ].slice(0, 200),
    auditLogs: appendAudit(
      db,
      session,
      'PASSWORD_CHANGED',
      'Authentication',
      `${session.username} updated their password.`,
      user.id
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Bank Profile ----------
export function updateBankProfile(
  db: BankDatabase,
  session: AuthSession | null,
  patch: Partial<BankProfile>
): BankDatabase {
  const actor = assertPermission(db, session, 'bank_profile.manage');
  const nextProfile: BankProfile = {
    ...db.bankProfile,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  const nextDb: BankDatabase = {
    ...db,
    bankProfile: nextProfile,
    branches: db.branches.map((b, i) =>
      i === 0
        ? {
            ...b,
            branchCode: nextProfile.branchCode,
            branchName: nextProfile.branchName,
            ifscDemoCode: nextProfile.ifscDemoCode,
            city: nextProfile.city,
            state: nextProfile.state,
            managerName: nextProfile.managerName,
          }
        : b
    ),
    notifications: appendNotification(
      db,
      'System',
      'Bank Profile Updated',
      `${nextProfile.bankName} — ${nextProfile.branchName} profile details saved.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'BANK_PROFILE_UPDATED',
      'Bank Profile',
      `Updated bank profile (${nextProfile.bankName}, ${nextProfile.branchCode}).`,
      nextProfile.id
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Customers ----------
export function createCustomer(
  db: BankDatabase,
  session: AuthSession | null,
  data: Omit<CustomerRecord, 'id' | 'customerId' | 'createdAt' | 'updatedAt'>
): { customer: CustomerRecord; nextDb: BankDatabase } {
  const actor = assertPermission(db, session, 'customers.manage');
  const now = new Date().toISOString();
  const customerId = generateCustomerId(db.customers.length);
  const customer: CustomerRecord = {
    ...data,
    id: uid('cust'),
    customerId,
    createdAt: now,
    updatedAt: now,
  };
  const nextDb: BankDatabase = {
    ...db,
    customers: [customer, ...db.customers],
    notifications: appendNotification(
      db,
      'Customer',
      'New Customer Added',
      `${customer.fullName} (${customer.customerId}) registered from ${customer.city}.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'CUSTOMER_CREATED',
      'Customers',
      `Added customer ${customer.fullName} (${customer.customerId}).`,
      customer.customerId
    ),
  };
  saveDatabase(nextDb);
  return { customer, nextDb };
}

export function updateCustomer(
  db: BankDatabase,
  session: AuthSession | null,
  id: string,
  patch: Partial<CustomerRecord>
): BankDatabase {
  const actor = assertPermission(db, session, 'customers.manage');
  const target = db.customers.find((c) => c.id === id);
  if (!target) throw new Error('Customer record not found.');
  const now = new Date().toISOString();
  const nextName = patch.fullName ?? target.fullName;
  const nextDb: BankDatabase = {
    ...db,
    customers: db.customers.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now } : c)),
    accounts: db.accounts.map((a) =>
      a.customerId === target.customerId ? { ...a, accountHolderName: nextName, updatedAt: now } : a
    ),
    loans: db.loans.map((l) =>
      l.customerId === target.customerId ? { ...l, customerName: nextName, updatedAt: now } : l
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'CUSTOMER_UPDATED',
      'Customers',
      `Updated customer ${nextName} (${target.customerId}).`,
      target.customerId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function deleteCustomer(
  db: BankDatabase,
  session: AuthSession | null,
  id: string
): BankDatabase {
  const actor = assertPermission(db, session, 'customers.delete');
  const target = db.customers.find((c) => c.id === id);
  if (!target) throw new Error('Customer record not found.');

  const activeAccounts = db.accounts.filter(
    (a) => a.customerId === target.customerId && a.status !== 'Closed'
  );
  if (activeAccounts.length > 0) {
    throw new Error(
      `Cannot delete ${target.fullName}: ${activeAccounts.length} non-closed account(s) are still linked. Close those accounts first.`
    );
  }
  const activeLoans = db.loans.filter(
    (l) => l.customerId === target.customerId && (l.status === 'Pending' || l.status === 'Approved')
  );
  if (activeLoans.length > 0) {
    throw new Error(
      `Cannot delete ${target.fullName}: ${activeLoans.length} active or pending loan(s) exist.`
    );
  }

  const nextDb: BankDatabase = {
    ...db,
    customers: db.customers.filter((c) => c.id !== id),
    auditLogs: appendAudit(
      db,
      actor,
      'CUSTOMER_DELETED',
      'Customers',
      `Deleted customer ${target.fullName} (${target.customerId}).`,
      target.customerId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Accounts ----------
export function openAccount(
  db: BankDatabase,
  session: AuthSession | null,
  input: {
    customerId: string;
    accountType: AccountRecord['accountType'];
    openingDate: string;
    openingBalance: number;
    interestRate: number;
    status: AccountRecord['status'];
  }
): { account: AccountRecord; nextDb: BankDatabase } {
  const actor = assertPermission(db, session, 'accounts.manage');
  const customer = db.customers.find((c) => c.customerId === input.customerId);
  if (!customer) throw new Error('Selected customer does not exist.');
  if (input.openingBalance < 0) throw new Error('Opening balance cannot be negative.');

  const now = new Date().toISOString();
  const accountNumber = generateAccountNumber(db.accounts.length);
  const account: AccountRecord = {
    id: uid('acc'),
    accountNumber,
    customerId: customer.customerId,
    accountHolderName: customer.fullName,
    accountType: input.accountType,
    openingDate: input.openingDate || todayISO(),
    openingBalance: Number(input.openingBalance),
    currentBalance: Number(input.openingBalance),
    status: input.status,
    branchCode: db.bankProfile.branchCode,
    branchName: db.bankProfile.branchName,
    interestRate: Number(input.interestRate),
    createdAt: now,
    updatedAt: now,
  };

  let transactions = db.transactions;
  if (account.openingBalance > 0) {
    transactions = [
      {
        id: uid('txn'),
        referenceId: generateTransactionRef(),
        accountNumber: account.accountNumber,
        customerId: customer.customerId,
        accountHolderName: customer.fullName,
        transactionType: 'Deposit',
        amount: account.openingBalance,
        balanceBefore: 0,
        balanceAfter: account.openingBalance,
        description: `Opening demo balance (${account.accountType})`,
        channel: 'Branch Counter',
        performedBy: actor.fullName,
        performedByRole: actor.roleId,
        date: account.openingDate,
        time: nowTimeHMS(),
        status: 'Completed',
        createdAt: now,
      },
      ...transactions,
    ];
  }

  const nextDb: BankDatabase = {
    ...db,
    accounts: [account, ...db.accounts],
    transactions,
    notifications: appendNotification(
      db,
      'Account',
      'New Account Created',
      `${account.accountType} account ${account.accountNumber} opened for ${customer.fullName}.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'ACCOUNT_OPENED',
      'Accounts',
      `Opened ${account.accountType} account ${account.accountNumber} with ₹${account.openingBalance.toFixed(2)}.`,
      account.accountNumber
    ),
  };
  saveDatabase(nextDb);
  return { account, nextDb };
}

export function updateAccount(
  db: BankDatabase,
  session: AuthSession | null,
  id: string,
  patch: Partial<Pick<AccountRecord, 'accountType' | 'status' | 'interestRate'>>
): BankDatabase {
  const actor = assertPermission(db, session, 'accounts.manage');
  const target = db.accounts.find((a) => a.id === id);
  if (!target) throw new Error('Account not found.');
  if (patch.status === 'Closed') {
    return closeAccount(db, session, id);
  }
  const nextDb: BankDatabase = {
    ...db,
    accounts: db.accounts.map((a) =>
      a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'ACCOUNT_UPDATED',
      'Accounts',
      `Updated account ${target.accountNumber} details.`,
      target.accountNumber
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function closeAccount(
  db: BankDatabase,
  session: AuthSession | null,
  id: string
): BankDatabase {
  const actor = assertPermission(db, session, 'accounts.close');
  const target = db.accounts.find((a) => a.id === id);
  if (!target) throw new Error('Account not found.');
  if (target.status === 'Closed') throw new Error('Account is already closed.');
  if (target.currentBalance > 0) {
    throw new Error(
      `Cannot close account ${target.accountNumber}: current demo balance is ₹${target.currentBalance.toFixed(2)}. Withdraw or transfer the balance to ₹0.00 first.`
    );
  }
  const now = new Date().toISOString();
  const nextDb: BankDatabase = {
    ...db,
    accounts: db.accounts.map((a) => (a.id === id ? { ...a, status: 'Closed', updatedAt: now } : a)),
    notifications: appendNotification(
      db,
      'Account',
      'Account Closed',
      `Account ${target.accountNumber} (${target.accountHolderName}) has been closed.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'ACCOUNT_CLOSED',
      'Accounts',
      `Closed account ${target.accountNumber}.`,
      target.accountNumber
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Atomic Demo Transactions ----------
export function executeTransaction(
  db: BankDatabase,
  session: AuthSession | null,
  input: {
    accountNumber: string;
    toAccountNumber?: string;
    transactionType: TransactionType;
    amount: number;
    description: string;
  }
): { transaction: TransactionRecord; nextDb: BankDatabase } {
  const actor = assertPermission(db, session, 'transactions.create');
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Transaction amount must be a positive number greater than zero.');
  }

  const source = db.accounts.find((a) => a.accountNumber === input.accountNumber);
  if (!source) throw new Error('Source account not found.');
  if (source.status !== 'Active') {
    throw new Error(`Account ${source.accountNumber} is ${source.status}. Only Active accounts accept transactions.`);
  }

  const now = new Date().toISOString();
  const date = todayISO();
  const time = nowTimeHMS();
  const refId = generateTransactionRef();

  let updatedAccounts = [...db.accounts];
  let newTxns: TransactionRecord[] = [];
  let cashRegister = [...db.cashRegister];

  if (input.transactionType === 'Deposit') {
    const after = Math.round((source.currentBalance + amount) * 100) / 100;
    updatedAccounts = updatedAccounts.map((a) =>
      a.id === source.id ? { ...a, currentBalance: after, updatedAt: now } : a
    );
    const txn: TransactionRecord = {
      id: uid('txn'),
      referenceId: refId,
      accountNumber: source.accountNumber,
      customerId: source.customerId,
      accountHolderName: source.accountHolderName,
      transactionType: 'Deposit',
      amount,
      balanceBefore: source.currentBalance,
      balanceAfter: after,
      description: input.description.trim() || 'Branch counter demo deposit',
      channel: 'Branch Counter',
      performedBy: actor.fullName,
      performedByRole: actor.roleId,
      date,
      time,
      status: 'Completed',
      createdAt: now,
    };
    newTxns = [txn];
    cashRegister = syncCashRegister(cashRegister, date, amount, 0, actor.fullName);
  } else if (input.transactionType === 'Withdrawal') {
    if (amount > source.currentBalance) {
      throw new Error(
        `Insufficient demo balance. Available: ₹${source.currentBalance.toFixed(2)}, Requested: ₹${amount.toFixed(2)}.`
      );
    }
    const after = Math.round((source.currentBalance - amount) * 100) / 100;
    updatedAccounts = updatedAccounts.map((a) =>
      a.id === source.id ? { ...a, currentBalance: after, updatedAt: now } : a
    );
    const txn: TransactionRecord = {
      id: uid('txn'),
      referenceId: refId,
      accountNumber: source.accountNumber,
      customerId: source.customerId,
      accountHolderName: source.accountHolderName,
      transactionType: 'Withdrawal',
      amount,
      balanceBefore: source.currentBalance,
      balanceAfter: after,
      description: input.description.trim() || 'Branch counter demo withdrawal',
      channel: 'Teller Desk',
      performedBy: actor.fullName,
      performedByRole: actor.roleId,
      date,
      time,
      status: 'Completed',
      createdAt: now,
    };
    newTxns = [txn];
    cashRegister = syncCashRegister(cashRegister, date, 0, amount, actor.fullName);
  } else {
    // Internal Demo Transfer (atomic debit + credit)
    if (!input.toAccountNumber) {
      throw new Error('Select a destination account for Internal Demo Transfer.');
    }
    if (input.toAccountNumber === source.accountNumber) {
      throw new Error('Destination account must be different from source account.');
    }
    const target = db.accounts.find((a) => a.accountNumber === input.toAccountNumber);
    if (!target) throw new Error('Destination account not found.');
    if (target.status !== 'Active') {
      throw new Error(`Destination account ${target.accountNumber} is ${target.status}.`);
    }
    if (amount > source.currentBalance) {
      throw new Error(
        `Insufficient demo balance for transfer. Available: ₹${source.currentBalance.toFixed(2)}.`
      );
    }
    const srcAfter = Math.round((source.currentBalance - amount) * 100) / 100;
    const dstAfter = Math.round((target.currentBalance + amount) * 100) / 100;
    updatedAccounts = updatedAccounts.map((a) => {
      if (a.id === source.id) return { ...a, currentBalance: srcAfter, updatedAt: now };
      if (a.id === target.id) return { ...a, currentBalance: dstAfter, updatedAt: now };
      return a;
    });
    const debitTxn: TransactionRecord = {
      id: uid('txn'),
      referenceId: refId,
      accountNumber: source.accountNumber,
      toAccountNumber: target.accountNumber,
      customerId: source.customerId,
      accountHolderName: source.accountHolderName,
      transactionType: 'Internal Demo Transfer',
      amount,
      balanceBefore: source.currentBalance,
      balanceAfter: srcAfter,
      description: input.description.trim() || `Demo transfer to ${target.accountNumber} (${target.accountHolderName})`,
      channel: 'Internal Transfer',
      performedBy: actor.fullName,
      performedByRole: actor.roleId,
      date,
      time,
      status: 'Completed',
      createdAt: now,
    };
    const creditTxn: TransactionRecord = {
      id: uid('txn'),
      referenceId: `${refId}-CR`,
      accountNumber: target.accountNumber,
      toAccountNumber: source.accountNumber,
      customerId: target.customerId,
      accountHolderName: target.accountHolderName,
      transactionType: 'Deposit',
      amount,
      balanceBefore: target.currentBalance,
      balanceAfter: dstAfter,
      description: `Demo transfer received from ${source.accountNumber} (${source.accountHolderName})`,
      channel: 'Internal Transfer',
      performedBy: actor.fullName,
      performedByRole: actor.roleId,
      date,
      time,
      status: 'Completed',
      createdAt: now,
    };
    newTxns = [debitTxn, creditTxn];
  }

  const primaryTxn = newTxns[0];
  const nextDb: BankDatabase = {
    ...db,
    accounts: updatedAccounts,
    transactions: [...newTxns, ...db.transactions],
    cashRegister,
    notifications: appendNotification(
      db,
      'Transaction',
      `Demo ${primaryTxn.transactionType} Completed`,
      `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} on ${primaryTxn.accountNumber} (Ref: ${primaryTxn.referenceId}).`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      `TRANSACTION_${input.transactionType.replace(/\s+/g, '_').toUpperCase()}`,
      'Transactions',
      `${input.transactionType} of ₹${amount.toFixed(2)} on ${source.accountNumber}${input.toAccountNumber ? ` -> ${input.toAccountNumber}` : ''} (Ref: ${refId}).`,
      refId
    ),
  };
  saveDatabase(nextDb);
  return { transaction: primaryTxn, nextDb };
}

function syncCashRegister(
  register: CashRegisterEntry[],
  date: string,
  addDeposit: number,
  addWithdrawal: number,
  actorName: string
): CashRegisterEntry[] {
  const existing = register.find((r) => r.registerDate === date);
  const now = new Date().toISOString();
  if (existing) {
    const cashDeposits = Math.round((existing.cashDeposits + addDeposit) * 100) / 100;
    const cashWithdrawals = Math.round((existing.cashWithdrawals + addWithdrawal) * 100) / 100;
    const expectedClosingCash =
      Math.round((existing.openingCash + cashDeposits - cashWithdrawals) * 100) / 100;
    const actualClosingCash =
      existing.status === 'Open' ? expectedClosingCash : existing.actualClosingCash;
    const difference = Math.round((actualClosingCash - expectedClosingCash) * 100) / 100;
    return register.map((r) =>
      r.id === existing.id
        ? {
            ...r,
            cashDeposits,
            cashWithdrawals,
            expectedClosingCash,
            actualClosingCash,
            difference,
            updatedAt: now,
          }
        : r
    );
  }
  const latest = register[register.length - 1];
  const openingCash = latest ? latest.actualClosingCash : 1500000;
  const expectedClosingCash = Math.round((openingCash + addDeposit - addWithdrawal) * 100) / 100;
  return [
    ...register,
    {
      id: uid('cash'),
      registerDate: date,
      openingCash,
      cashDeposits: addDeposit,
      cashWithdrawals: addWithdrawal,
      expectedClosingCash,
      actualClosingCash: expectedClosingCash,
      difference: 0,
      notes: 'Auto-opened by daily teller transaction.',
      verifiedBy: actorName,
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

// ---------- Cash Register ----------
export function upsertCashRegister(
  db: BankDatabase,
  session: AuthSession | null,
  input: {
    registerDate: string;
    openingCash: number;
    cashDeposits: number;
    cashWithdrawals: number;
    actualClosingCash: number;
    notes: string;
    status: CashRegisterEntry['status'];
  }
): BankDatabase {
  const actor = assertPermission(db, session, 'cash.manage');
  const expectedClosingCash =
    Math.round((input.openingCash + input.cashDeposits - input.cashWithdrawals) * 100) / 100;
  const difference = Math.round((input.actualClosingCash - expectedClosingCash) * 100) / 100;
  const finalStatus: CashRegisterEntry['status'] =
    input.status === 'Open' ? 'Open' : difference === 0 ? 'Reconciled' : 'Variance Noted';
  const now = new Date().toISOString();

  const existing = db.cashRegister.find((r) => r.registerDate === input.registerDate);
  const nextRegister = existing
    ? db.cashRegister.map((r) =>
        r.id === existing.id
          ? {
              ...r,
              ...input,
              expectedClosingCash,
              difference,
              verifiedBy: actor.fullName,
              status: finalStatus,
              updatedAt: now,
            }
          : r
      )
    : [
        ...db.cashRegister,
        {
          id: uid('cash'),
          ...input,
          expectedClosingCash,
          difference,
          verifiedBy: actor.fullName,
          status: finalStatus,
          createdAt: now,
          updatedAt: now,
        },
      ].sort((a, b) => a.registerDate.localeCompare(b.registerDate));

  const nextDb: BankDatabase = {
    ...db,
    cashRegister: nextRegister,
    notifications: appendNotification(
      db,
      'Cash',
      `Cash Register ${finalStatus}`,
      `${input.registerDate}: Expected ₹${expectedClosingCash.toLocaleString('en-IN')}, Actual ₹${input.actualClosingCash.toLocaleString('en-IN')}, Diff ₹${difference.toLocaleString('en-IN')}.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'CASH_REGISTER_SAVED',
      'Cash Management',
      `Saved cash register for ${input.registerDate} (Status: ${finalStatus}, Diff: ₹${difference.toFixed(2)}).`,
      input.registerDate
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Loans ----------
export function createLoan(
  db: BankDatabase,
  session: AuthSession | null,
  input: {
    customerId: string;
    loanType: LoanRecord['loanType'];
    loanAmount: number;
    interestRate: number;
    durationMonths: number;
    remarks: string;
  }
): { loan: LoanRecord; nextDb: BankDatabase } {
  const actor = assertPermission(db, session, 'loans.create');
  const customer = db.customers.find((c) => c.customerId === input.customerId);
  if (!customer) throw new Error('Selected customer does not exist.');
  if (input.loanAmount <= 0) throw new Error('Loan amount must be greater than zero.');
  if (input.durationMonths < 1) throw new Error('Duration must be at least 1 month.');

  const calc = calculateEMI(input.loanAmount, input.interestRate, input.durationMonths);
  const now = new Date().toISOString();
  const loan: LoanRecord = {
    id: uid('loan'),
    loanId: generateLoanId(db.loans.length),
    customerId: customer.customerId,
    customerName: customer.fullName,
    loanType: input.loanType,
    loanAmount: Number(input.loanAmount),
    interestRate: Number(input.interestRate),
    durationMonths: Math.round(input.durationMonths),
    emi: calc.emi,
    totalPayable: calc.totalPayable,
    applicationDate: todayISO(),
    status: 'Pending',
    remarks: input.remarks.trim(),
    createdBy: actor.fullName,
    createdAt: now,
    updatedAt: now,
  };

  const nextDb: BankDatabase = {
    ...db,
    loans: [loan, ...db.loans],
    notifications: appendNotification(
      db,
      'Loan',
      'Loan Application Submitted',
      `${loan.loanId} (${loan.loanType} · ₹${loan.loanAmount.toLocaleString('en-IN')}) for ${customer.fullName}.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'LOAN_CREATED',
      'Loans',
      `Submitted ${loan.loanType} application ${loan.loanId} for ${customer.fullName}.`,
      loan.loanId
    ),
  };
  saveDatabase(nextDb);
  return { loan, nextDb };
}

export function updateLoan(
  db: BankDatabase,
  session: AuthSession | null,
  id: string,
  patch: Pick<LoanRecord, 'loanType' | 'loanAmount' | 'interestRate' | 'durationMonths' | 'remarks'>
): BankDatabase {
  const actor = assertPermission(db, session, 'loans.create');
  const target = db.loans.find((l) => l.id === id);
  if (!target) throw new Error('Loan application not found.');
  const calc = calculateEMI(patch.loanAmount, patch.interestRate, patch.durationMonths);
  const nextDb: BankDatabase = {
    ...db,
    loans: db.loans.map((l) =>
      l.id === id
        ? {
            ...l,
            ...patch,
            emi: calc.emi,
            totalPayable: calc.totalPayable,
            updatedAt: new Date().toISOString(),
          }
        : l
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'LOAN_UPDATED',
      'Loans',
      `Updated loan application ${target.loanId}.`,
      target.loanId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function decideLoan(
  db: BankDatabase,
  session: AuthSession | null,
  id: string,
  status: 'Approved' | 'Rejected' | 'Closed',
  remarks?: string
): BankDatabase {
  const actor = assertPermission(db, session, 'loans.decide');
  const target = db.loans.find((l) => l.id === id);
  if (!target) throw new Error('Loan application not found.');
  const now = new Date().toISOString();
  const nextDb: BankDatabase = {
    ...db,
    loans: db.loans.map((l) =>
      l.id === id
        ? {
            ...l,
            status,
            decisionDate: todayISO(),
            reviewedBy: actor.fullName,
            remarks: remarks !== undefined ? remarks : l.remarks,
            updatedAt: now,
          }
        : l
    ),
    notifications: appendNotification(
      db,
      'Loan',
      `Loan ${status}`,
      `${target.loanId} (${target.customerName}) was marked ${status} by ${actor.fullName}.`
    ),
    auditLogs: appendAudit(
      db,
      actor,
      `LOAN_${status.toUpperCase()}`,
      'Loans',
      `Marked loan ${target.loanId} as ${status}.`,
      target.loanId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Employees & Attendance ----------
export function createEmployee(
  db: BankDatabase,
  session: AuthSession | null,
  input: Omit<EmployeeRecord, 'id' | 'employeeId' | 'createdAt' | 'updatedAt'>
): BankDatabase {
  const actor = assertPermission(db, session, 'employees.manage');
  const now = new Date().toISOString();
  const employee: EmployeeRecord = {
    ...input,
    id: uid('emp'),
    employeeId: generateEmployeeId(db.employees.length),
    createdAt: now,
    updatedAt: now,
  };
  const nextDb: BankDatabase = {
    ...db,
    employees: [employee, ...db.employees],
    auditLogs: appendAudit(
      db,
      actor,
      'EMPLOYEE_CREATED',
      'Employees',
      `Added employee ${employee.name} (${employee.employeeId}).`,
      employee.employeeId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function updateEmployee(
  db: BankDatabase,
  session: AuthSession | null,
  id: string,
  patch: Partial<EmployeeRecord>
): BankDatabase {
  const actor = assertPermission(db, session, 'employees.manage');
  const target = db.employees.find((e) => e.id === id);
  if (!target) throw new Error('Employee not found.');
  const nextDb: BankDatabase = {
    ...db,
    employees: db.employees.map((e) =>
      e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'EMPLOYEE_UPDATED',
      'Employees',
      `Updated employee ${target.name} (${target.employeeId}).`,
      target.employeeId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function markAttendance(
  db: BankDatabase,
  session: AuthSession | null,
  input: Omit<AttendanceRecord, 'id' | 'createdAt'>
): BankDatabase {
  const actor = assertPermission(db, session, 'employees.manage');
  const existing = db.attendance.find(
    (a) => a.employeeId === input.employeeId && a.date === input.date
  );
  const now = new Date().toISOString();
  const nextAttendance = existing
    ? db.attendance.map((a) => (a.id === existing.id ? { ...a, ...input } : a))
    : [{ id: uid('att'), ...input, createdAt: now }, ...db.attendance];
  const nextDb: BankDatabase = {
    ...db,
    attendance: nextAttendance,
    auditLogs: appendAudit(
      db,
      actor,
      'ATTENDANCE_MARKED',
      'Employees',
      `Marked ${input.employeeName} (${input.employeeId}) as ${input.status} on ${input.date}.`,
      input.employeeId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Users & Roles ----------
export async function createUserAccount(
  db: BankDatabase,
  session: AuthSession | null,
  input: {
    username: string;
    email: string;
    fullName: string;
    roleId: RoleId;
    department: string;
    password: string;
    status: 'Active' | 'Inactive';
  }
): Promise<BankDatabase> {
  const actor = assertPermission(db, session, 'users.manage');
  const exists = db.users.some(
    (u) =>
      u.username.toLowerCase() === input.username.trim().toLowerCase() ||
      u.email.toLowerCase() === input.email.trim().toLowerCase()
  );
  if (exists) throw new Error('A user with this username or email already exists.');
  if (input.password.length < 6) throw new Error('Password must be at least 6 characters.');

  const salt = generateSalt();
  const hash = await hashPassword(input.password, salt);
  const now = new Date().toISOString();
  const user: UserRecord = {
    id: uid('usr'),
    username: input.username.trim(),
    email: input.email.trim().toLowerCase(),
    fullName: input.fullName.trim(),
    roleId: input.roleId,
    department: input.department.trim(),
    status: input.status,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: now,
    updatedAt: now,
  };
  const nextDb: BankDatabase = {
    ...db,
    users: [user, ...db.users],
    auditLogs: appendAudit(
      db,
      actor,
      'USER_CREATED',
      'User Management',
      `Created user ${user.username} with role ${user.roleId}.`,
      user.id
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export async function updateUserAccount(
  db: BankDatabase,
  session: AuthSession | null,
  userId: string,
  patch: Partial<Pick<UserRecord, 'fullName' | 'email' | 'roleId' | 'department' | 'status'>> & {
    newPassword?: string;
  }
): Promise<BankDatabase> {
  const actor = assertPermission(db, session, 'users.manage');
  const target = db.users.find((u) => u.id === userId);
  if (!target) throw new Error('User not found.');

  let salt = target.passwordSalt;
  let hash = target.passwordHash;
  if (patch.newPassword && patch.newPassword.trim().length > 0) {
    if (patch.newPassword.length < 6) throw new Error('Password must be at least 6 characters.');
    salt = generateSalt();
    hash = await hashPassword(patch.newPassword, salt);
  }
  const { newPassword: _unused, ...rest } = patch;
  const nextDb: BankDatabase = {
    ...db,
    users: db.users.map((u) =>
      u.id === userId
        ? { ...u, ...rest, passwordSalt: salt, passwordHash: hash, updatedAt: new Date().toISOString() }
        : u
    ),
    auditLogs: appendAudit(
      db,
      actor,
      'USER_UPDATED',
      'User Management',
      `Updated user ${target.username} (${rest.roleId ?? target.roleId}, ${rest.status ?? target.status}).`,
      userId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function updateRolePermissions(
  db: BankDatabase,
  session: AuthSession | null,
  roleId: RoleId,
  permissions: PermissionKey[]
): BankDatabase {
  const actor = assertPermission(db, session, 'users.manage');
  if (roleId === 'super_admin') throw new Error('Super Admin permissions cannot be restricted.');
  const nextDb: BankDatabase = {
    ...db,
    roles: db.roles.map((r) => (r.id === roleId ? { ...r, permissions } : r)),
    auditLogs: appendAudit(
      db,
      actor,
      'ROLE_PERMISSIONS_UPDATED',
      'User Management',
      `Updated permission matrix for role ${roleId} (${permissions.length} permissions).`,
      roleId
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Notifications ----------
export function markNotificationRead(db: BankDatabase, id: string): BankDatabase {
  const nextDb: BankDatabase = {
    ...db,
    notifications: db.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function markAllNotificationsRead(db: BankDatabase): BankDatabase {
  const nextDb: BankDatabase = {
    ...db,
    notifications: db.notifications.map((n) => ({ ...n, read: true })),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function clearReadNotifications(db: BankDatabase): BankDatabase {
  const nextDb: BankDatabase = {
    ...db,
    notifications: db.notifications.filter((n) => !n.read),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Theme & Settings ----------
export function saveThemeSettings(
  db: BankDatabase,
  session: AuthSession | null,
  theme: ThemeSettings
): BankDatabase {
  const actor = session ? assertPermission(db, session, 'theme.manage') : null;
  const nextDb: BankDatabase = {
    ...db,
    themeSettings: { ...theme, updatedAt: new Date().toISOString() },
    auditLogs: actor
      ? appendAudit(
          db,
          actor,
          'THEME_UPDATED',
          'Theme Studio',
          `Saved theme preset "${theme.presetId}" (${theme.mode} mode).`,
          theme.presetId
        )
      : db.auditLogs,
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function saveAppSettings(
  db: BankDatabase,
  session: AuthSession | null,
  patch: Partial<AppSettings>
): BankDatabase {
  const actor = assertPermission(db, session, 'settings.manage');
  const nextDb: BankDatabase = {
    ...db,
    appSettings: { ...db.appSettings, ...patch },
    auditLogs: appendAudit(db, actor, 'SETTINGS_UPDATED', 'Settings', 'Updated application settings.'),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- Backup, Restore & Reset ----------
export function exportDatabaseBackup(db: BankDatabase): string {
  return JSON.stringify(db, null, 2);
}

export function restoreDatabaseBackup(
  currentDb: BankDatabase,
  session: AuthSession | null,
  rawJson: string
): BankDatabase {
  const actor = assertPermission(currentDb, session, 'settings.manage');
  const parsed = JSON.parse(rawJson) as Partial<BankDatabase>;
  if (
    !parsed ||
    !parsed.bankProfile ||
    !Array.isArray(parsed.customers) ||
    !Array.isArray(parsed.accounts) ||
    !Array.isArray(parsed.transactions) ||
    !Array.isArray(parsed.users)
  ) {
    throw new Error('Invalid backup file format. Missing required IDRISI Bank Studio tables.');
  }
  const restored: BankDatabase = {
    ...(currentDb as BankDatabase),
    ...(parsed as BankDatabase),
    auditLogs: appendAudit(
      parsed as BankDatabase,
      actor,
      'DATABASE_RESTORED',
      'Settings',
      `Restored backup (${parsed.customers.length} customers, ${parsed.accounts.length} accounts, ${parsed.transactions.length} transactions).`
    ),
  };
  saveDatabase(restored);
  return restored;
}

export async function resetDemoDatabase(): Promise<BankDatabase> {
  const fresh = await buildSeedDatabase();
  saveDatabase(fresh);
  return fresh;
}
