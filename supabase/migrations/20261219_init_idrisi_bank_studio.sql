-- IDRISI BANK STUDIO — Complete PostgreSQL Schema (Supabase Ready)
-- Independent DEMO banking branch management application.
-- No real banking networks or real funds are handled.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Roles
CREATE TABLE IF NOT EXISTS public.roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Permissions
CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id TEXT NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role_id, permission_key)
);

-- 3. Bank Profile
CREATE TABLE IF NOT EXISTS public.bank_profile (
  id TEXT PRIMARY KEY,
  bank_name TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  logo_data_url TEXT DEFAULT '',
  branch_name TEXT NOT NULL,
  branch_code TEXT NOT NULL UNIQUE,
  ifsc_demo_code TEXT NOT NULL,
  branch_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pin_code VARCHAR(6) NOT NULL,
  contact_number TEXT NOT NULL,
  email TEXT NOT NULL,
  manager_name TEXT NOT NULL,
  opening_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Branches
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_code TEXT NOT NULL UNIQUE,
  branch_name TEXT NOT NULL,
  ifsc_demo_code TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  manager_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Users (linked to Supabase Auth UUID in production)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES public.roles(id),
  department TEXT NOT NULL DEFAULT 'Branch Operations',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Customers
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  father_name TEXT NOT NULL,
  mother_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  mobile_number TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pin_code VARCHAR(6) NOT NULL,
  occupation TEXT NOT NULL,
  registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'KYC Pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_customers_name ON public.customers (full_name);
CREATE INDEX IF NOT EXISTS idx_customers_status ON public.customers (status);

-- 7. Accounts
CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES public.customers(customer_id) ON DELETE RESTRICT,
  account_holder_name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('Savings', 'Current', 'Fixed Deposit', 'Recurring Deposit')),
  opening_date DATE NOT NULL DEFAULT CURRENT_DATE,
  opening_balance NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (opening_balance >= 0),
  current_balance NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (current_balance >= 0),
  interest_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (interest_rate >= 0),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Dormant', 'Frozen', 'Closed')),
  branch_code TEXT NOT NULL REFERENCES public.branches(branch_code),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_accounts_customer ON public.accounts (customer_id);
CREATE INDEX IF NOT EXISTS idx_accounts_type ON public.accounts (account_type);

-- 8. Transactions (Immutable ledger)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id TEXT NOT NULL UNIQUE,
  account_number TEXT NOT NULL REFERENCES public.accounts(account_number) ON DELETE RESTRICT,
  to_account_number TEXT REFERENCES public.accounts(account_number) ON DELETE RESTRICT,
  customer_id TEXT NOT NULL REFERENCES public.customers(customer_id) ON DELETE RESTRICT,
  account_holder_name TEXT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('Deposit', 'Withdrawal', 'Internal Demo Transfer')),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  balance_before NUMERIC(14,2) NOT NULL CHECK (balance_before >= 0),
  balance_after NUMERIC(14,2) NOT NULL CHECK (balance_after >= 0),
  description TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT 'Branch Counter',
  performed_by TEXT NOT NULL,
  performed_by_role TEXT NOT NULL,
  txn_date DATE NOT NULL DEFAULT CURRENT_DATE,
  txn_time TIME NOT NULL DEFAULT CURRENT_TIME,
  status TEXT NOT NULL DEFAULT 'Completed' CHECK (status IN ('Completed', 'Reversed', 'Failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions (txn_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON public.transactions (account_number);

-- 9. Cash Register
CREATE TABLE IF NOT EXISTS public.cash_register (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  register_date DATE NOT NULL UNIQUE,
  opening_cash NUMERIC(14,2) NOT NULL CHECK (opening_cash >= 0),
  cash_deposits NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (cash_deposits >= 0),
  cash_withdrawals NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (cash_withdrawals >= 0),
  expected_closing_cash NUMERIC(14,2) NOT NULL,
  actual_closing_cash NUMERIC(14,2) NOT NULL,
  difference NUMERIC(14,2) NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  verified_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Reconciled', 'Variance Noted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Loans
CREATE TABLE IF NOT EXISTS public.loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES public.customers(customer_id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  loan_type TEXT NOT NULL CHECK (loan_type IN ('Personal Loan', 'Home Loan', 'Education Loan', 'Business Loan', 'Vehicle Loan')),
  loan_amount NUMERIC(14,2) NOT NULL CHECK (loan_amount > 0),
  interest_rate NUMERIC(5,2) NOT NULL CHECK (interest_rate >= 0),
  duration_months INTEGER NOT NULL CHECK (duration_months > 0),
  emi NUMERIC(14,2) NOT NULL CHECK (emi >= 0),
  total_payable NUMERIC(14,2) NOT NULL CHECK (total_payable >= 0),
  application_date DATE NOT NULL DEFAULT CURRENT_DATE,
  decision_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Closed')),
  remarks TEXT DEFAULT '',
  created_by TEXT NOT NULL,
  reviewed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_loans_status ON public.loans (status);

-- 11. Employees
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  joining_date DATE NOT NULL,
  salary_demo NUMERIC(12,2) NOT NULL CHECK (salary_demo >= 0),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Attendance
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id TEXT NOT NULL REFERENCES public.employees(employee_id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  attendance_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Present', 'Absent', 'Leave', 'Half Day')),
  check_in TIME,
  check_out TIME,
  remarks TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (employee_id, attendance_date)
);

-- 13. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('Customer', 'Account', 'Transaction', 'Loan', 'Cash', 'System')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Audit Logs (Append-only)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  role_id TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  entity_id TEXT,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- 15. Theme Settings
CREATE TABLE IF NOT EXISTS public.theme_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  preset_id TEXT NOT NULL DEFAULT 'navy_gold',
  mode TEXT NOT NULL DEFAULT 'light' CHECK (mode IN ('light', 'dark')),
  primary_color TEXT NOT NULL DEFAULT '#0F2547',
  secondary_color TEXT NOT NULL DEFAULT '#1E4B8F',
  accent_color TEXT NOT NULL DEFAULT '#B8933A',
  background_color TEXT NOT NULL DEFAULT '#F3F5F8',
  sidebar_color TEXT NOT NULL DEFAULT '#0C1D38',
  text_color TEXT NOT NULL DEFAULT '#0F172A',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Atomic demo transaction function (keeps account balances consistent)
CREATE OR REPLACE FUNCTION public.perform_demo_transaction(
  p_reference_id TEXT,
  p_account_number TEXT,
  p_to_account_number TEXT,
  p_type TEXT,
  p_amount NUMERIC,
  p_description TEXT,
  p_performed_by TEXT,
  p_performed_by_role TEXT
)
RETURNS public.transactions AS $$
DECLARE
  v_src public.accounts%ROWTYPE;
  v_dst public.accounts%ROWTYPE;
  v_after NUMERIC;
  v_txn public.transactions%ROWTYPE;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero.';
  END IF;

  SELECT * INTO v_src FROM public.accounts WHERE account_number = p_account_number FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Source account % not found.', p_account_number;
  END IF;
  IF v_src.status <> 'Active' THEN
    RAISE EXCEPTION 'Account % is not Active.', p_account_number;
  END IF;

  IF p_type = 'Deposit' THEN
    v_after := v_src.current_balance + p_amount;
    UPDATE public.accounts SET current_balance = v_after, updated_at = NOW() WHERE id = v_src.id;
  ELSIF p_type = 'Withdrawal' THEN
    IF p_amount > v_src.current_balance THEN
      RAISE EXCEPTION 'Insufficient demo balance.';
    END IF;
    v_after := v_src.current_balance - p_amount;
    UPDATE public.accounts SET current_balance = v_after, updated_at = NOW() WHERE id = v_src.id;
  ELSIF p_type = 'Internal Demo Transfer' THEN
    IF p_to_account_number IS NULL OR p_to_account_number = p_account_number THEN
      RAISE EXCEPTION 'Invalid destination account.';
    END IF;
    IF p_amount > v_src.current_balance THEN
      RAISE EXCEPTION 'Insufficient demo balance for transfer.';
    END IF;
    SELECT * INTO v_dst FROM public.accounts WHERE account_number = p_to_account_number FOR UPDATE;
    IF NOT FOUND OR v_dst.status <> 'Active' THEN
      RAISE EXCEPTION 'Destination account unavailable.';
    END IF;
    v_after := v_src.current_balance - p_amount;
    UPDATE public.accounts SET current_balance = v_after, updated_at = NOW() WHERE id = v_src.id;
    UPDATE public.accounts SET current_balance = v_dst.current_balance + p_amount, updated_at = NOW() WHERE id = v_dst.id;
  ELSE
    RAISE EXCEPTION 'Unsupported transaction type.';
  END IF;

  INSERT INTO public.transactions (
    reference_id, account_number, to_account_number, customer_id, account_holder_name,
    transaction_type, amount, balance_before, balance_after, description, performed_by, performed_by_role
  ) VALUES (
    p_reference_id, v_src.account_number, p_to_account_number, v_src.customer_id, v_src.account_holder_name,
    p_type, p_amount, v_src.current_balance, v_after, COALESCE(p_description, ''), p_performed_by, p_performed_by_role
  ) RETURNING * INTO v_txn;

  RETURN v_txn;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Row Level Security (enable on all tables)
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_register ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_settings ENABLE ROW LEVEL SECURITY;

-- Example helper function to check current user's role in public.users
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT AS $$
  SELECT role_id FROM public.users WHERE auth_user_id = auth.uid() AND status = 'Active' LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Authenticated read policies
CREATE POLICY "Authenticated read bank_profile" ON public.bank_profile FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read branches" ON public.branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read roles" ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read permissions" ON public.permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read customers" ON public.customers FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY "Authenticated read accounts" ON public.accounts FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY "Authenticated read transactions" ON public.transactions FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY "Authenticated read cash" ON public.cash_register FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY "Authenticated read loans" ON public.loans FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY "Authenticated read employees" ON public.employees FOR SELECT TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager', 'accountant', 'read_only'));
CREATE POLICY "Authenticated read attendance" ON public.attendance FOR SELECT TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager', 'accountant', 'read_only'));
CREATE POLICY "Authenticated read notifications" ON public.notifications FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY "Authenticated read audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager', 'accountant', 'read_only'));
CREATE POLICY "Authenticated read theme" ON public.theme_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin manage bank_profile" ON public.bank_profile FOR ALL TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager')) WITH CHECK (public.current_app_role() IN ('super_admin', 'branch_manager'));
CREATE POLICY "Staff manage customers" ON public.customers FOR INSERT TO authenticated WITH CHECK (public.current_app_role() IN ('super_admin', 'branch_manager', 'employee'));
CREATE POLICY "Staff update customers" ON public.customers FOR UPDATE TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager', 'employee'));
CREATE POLICY "Admin delete customers" ON public.customers FOR DELETE TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager'));
CREATE POLICY "Admin manage users" ON public.users FOR ALL TO authenticated USING (public.current_app_role() = 'super_admin' OR auth_user_id = auth.uid()) WITH CHECK (public.current_app_role() = 'super_admin');
CREATE POLICY "Append audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (public.current_app_role() IS NOT NULL);
CREATE POLICY "Manage theme" ON public.theme_settings FOR ALL TO authenticated USING (public.current_app_role() IN ('super_admin', 'branch_manager'));

-- Updated_at triggers
CREATE TRIGGER trg_roles_updated BEFORE UPDATE ON public.roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_bank_profile_updated BEFORE UPDATE ON public.bank_profile FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_branches_updated BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_accounts_updated BEFORE UPDATE ON public.accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_cash_updated BEFORE UPDATE ON public.cash_register FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_loans_updated BEFORE UPDATE ON public.loans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_employees_updated BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_theme_updated BEFORE UPDATE ON public.theme_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
