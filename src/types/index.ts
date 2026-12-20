export type RoleId =
  | 'super_admin'
  | 'branch_manager'
  | 'cashier'
  | 'accountant'
  | 'employee'
  | 'read_only';

export type PermissionKey =
  | 'dashboard.view'
  | 'bank_profile.manage'
  | 'customers.view'
  | 'customers.manage'
  | 'customers.delete'
  | 'accounts.view'
  | 'accounts.manage'
  | 'accounts.close'
  | 'transactions.view'
  | 'transactions.create'
  | 'cash.view'
  | 'cash.manage'
  | 'loans.view'
  | 'loans.create'
  | 'loans.decide'
  | 'employees.view'
  | 'employees.manage'
  | 'reports.view'
  | 'theme.manage'
  | 'notifications.view'
  | 'users.manage'
  | 'audit.view'
  | 'settings.manage';

export interface RoleRecord {
  id: RoleId;
  name: string;
  description: string;
  permissions: PermissionKey[];
}

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  fullName: string;
  roleId: RoleId;
  department: string;
  status: 'Active' | 'Inactive';
  passwordHash: string;
  passwordSalt: string;
  resetCode?: string;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginHistoryEntry {
  id: string;
  userId: string;
  username: string;
  roleId: RoleId;
  timestamp: string;
  event: 'Login' | 'Logout' | 'Password Changed' | 'Password Reset';
  status: 'Success' | 'Failed';
}

export interface BankProfile {
  id: string;
  bankName: string;
  tagline: string;
  logoDataUrl: string;
  branchName: string;
  branchCode: string;
  ifscDemoCode: string;
  branchAddress: string;
  city: string;
  state: string;
  pinCode: string;
  contactNumber: string;
  email: string;
  managerName: string;
  openingDate: string;
  updatedAt: string;
}

export interface BranchRecord {
  id: string;
  branchCode: string;
  branchName: string;
  ifscDemoCode: string;
  city: string;
  state: string;
  managerName: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export type CustomerStatus = 'Active' | 'Inactive' | 'KYC Pending';

export interface CustomerRecord {
  id: string;
  customerId: string;
  fullName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  mobileNumber: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  occupation: string;
  registrationDate: string;
  status: CustomerStatus;
  createdAt: string;
  updatedAt: string;
}

export type AccountType = 'Savings' | 'Current' | 'Fixed Deposit' | 'Recurring Deposit';
export type AccountStatus = 'Active' | 'Dormant' | 'Frozen' | 'Closed';

export interface AccountRecord {
  id: string;
  accountNumber: string;
  customerId: string; // matches CustomerRecord.customerId
  accountHolderName: string;
  accountType: AccountType;
  openingDate: string;
  openingBalance: number;
  currentBalance: number;
  status: AccountStatus;
  branchCode: string;
  branchName: string;
  interestRate: number;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 'Deposit' | 'Withdrawal' | 'Internal Demo Transfer';
export type TransactionStatus = 'Completed' | 'Reversed' | 'Failed';

export interface TransactionRecord {
  id: string;
  referenceId: string;
  accountNumber: string;
  toAccountNumber?: string;
  customerId: string;
  accountHolderName: string;
  transactionType: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  channel: 'Branch Counter' | 'Teller Desk' | 'Internal Transfer' | 'Vault Adjustment';
  performedBy: string;
  performedByRole: RoleId;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  status: TransactionStatus;
  createdAt: string;
}

export interface CashRegisterEntry {
  id: string;
  registerDate: string; // YYYY-MM-DD
  openingCash: number;
  cashDeposits: number;
  cashWithdrawals: number;
  expectedClosingCash: number;
  actualClosingCash: number;
  difference: number;
  notes: string;
  verifiedBy: string;
  status: 'Open' | 'Reconciled' | 'Variance Noted';
  createdAt: string;
  updatedAt: string;
}

export type LoanType =
  | 'Personal Loan'
  | 'Home Loan'
  | 'Education Loan'
  | 'Business Loan'
  | 'Vehicle Loan';

export type LoanStatus = 'Pending' | 'Approved' | 'Rejected' | 'Closed';

export interface LoanRecord {
  id: string;
  loanId: string;
  customerId: string;
  customerName: string;
  loanType: LoanType;
  loanAmount: number;
  interestRate: number;
  durationMonths: number;
  emi: number;
  totalPayable: number;
  applicationDate: string;
  decisionDate?: string;
  status: LoanStatus;
  remarks: string;
  createdBy: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type EmployeeStatus = 'Active' | 'On Leave' | 'Inactive';

export interface EmployeeRecord {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  department: string;
  mobile: string;
  email: string;
  joiningDate: string;
  salaryDemo: number;
  status: EmployeeStatus;
  createdAt: string;
  updatedAt: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Leave' | 'Half Day';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  remarks?: string;
  createdAt: string;
}

export type NotificationCategory =
  | 'Customer'
  | 'Account'
  | 'Transaction'
  | 'Loan'
  | 'Cash'
  | 'System';

export interface NotificationRecord {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  userId: string;
  username: string;
  roleId: RoleId;
  action: string;
  module: string;
  entityId?: string;
  details: string;
}

export type ThemePresetId =
  | 'navy_gold'
  | 'banking_blue'
  | 'royal_purple'
  | 'emerald_green'
  | 'charcoal_black'
  | 'clean_white';

export interface ThemeSettings {
  presetId: ThemePresetId;
  mode: 'light' | 'dark';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  sidebarColor: string;
  textColor: string;
  updatedAt: string;
}

export interface AppSettings {
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  currencySymbol: string;
  autoReceiptPrint: boolean;
  requireDeleteConfirm: boolean;
  sessionTimeoutMinutes: number;
  demoBannerVisible: boolean;
  databaseMode: 'local_demo' | 'supabase';
}

export interface BankDatabase {
  version: string;
  bankProfile: BankProfile;
  branches: BranchRecord[];
  roles: RoleRecord[];
  users: UserRecord[];
  loginHistory: LoginHistoryEntry[];
  customers: CustomerRecord[];
  accounts: AccountRecord[];
  transactions: TransactionRecord[];
  cashRegister: CashRegisterEntry[];
  loans: LoanRecord[];
  employees: EmployeeRecord[];
  attendance: AttendanceRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  themeSettings: ThemeSettings;
  appSettings: AppSettings;
}

export interface AuthSession {
  userId: string;
  username: string;
  email: string;
  fullName: string;
  roleId: RoleId;
  department: string;
  loggedInAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
