# IDRISI BANK STUDIO

**Independent Demo Bank Branch Management System**

IDRISI Bank Studio is a complete, responsive bank branch operations demo inspired by the organization and daily workflow of an Indian bank main branch. It demonstrates customer onboarding, account registries, atomic demo transactions, daily cash registers, loan approvals with EMI calculations, employee attendance, printable/exportable reports (CSV, Excel, PDF), customizable themes, notifications, role-based access control, and immutable audit logs.

> **Disclaimer:** This is an independent **DEMO** application built exclusively with fictional sample data. It is not affiliated with any real bank, does not connect to live banking networks, and never moves real money.

---

## Features

- **Dashboard**: 10 live database-driven KPIs, Daily Transaction chart, Monthly Deposit trend, Account Type distribution, recent lists, and quick actions.
- **Bank Profile**: Editable bank & branch metadata, custom logo upload, fictional demo identifiers (`IDR0001` / `IDRI0DEMO01`), and live report letterhead preview.
- **Customer Management**: Full CRUD, profile view with linked accounts and transaction history, search/filters, and safe dependency checks on deletion.
- **Account Management**: Savings, Current, Fixed Deposit, and Recurring Deposit accounts with printable/CSV-exportable statements and safe zero-balance closure checks.
- **Transactions**: Deposit, Withdrawal, and Internal Demo Transfer with overdraft/negative checks, atomic balance updates, printable receipts, CSV export, and visible `"DEMO TRANSACTION – NO REAL MONEY MOVED"` notice.
- **Cash Management**: Daily opening cash, deposits, withdrawals, closing balance, variance tracking, and reconciliation register.
- **Loan Management**: Personal, Home, Education, Business, and Vehicle loans with approval/rejection workflows and a live reducing-balance EMI Calculator.
- **Employee Management**: Staff directory CRUD, department filters, demo salary summary, and daily attendance tracking sheet.
- **Reports & Analytics**: 11 branch reports (Customer, Account, Deposit, Withdrawal, Transaction, Loan, Cash, Employee, Daily, Monthly, Yearly) with date/search filters, Print, CSV, Excel (`.xlsx`), and PDF (`.pdf`) exports.
- **Theme Studio**: 6 presets (`Navy + Gold`, `Banking Blue`, `Royal Purple`, `Emerald Green`, `Charcoal Black`, `Clean White`), custom color pickers, live preview, and persistent Light/Dark mode.
- **Notification Center**: Category filters, unread/read state management, and full notification history.
- **Admin Panel & User Management**: Role-based user CRUD (`Super Admin`, `Branch Manager`, `Cashier`, `Accountant`, `Employee`, `Read Only User`), interactive permission matrix, password hashing (salted SHA-256), and login history.
- **Audit Logs**: Append-only activity log with module filtering and CSV export.
- **Settings**: Preferences, password change, Supabase connectivity check, validated JSON Backup & Restore, and one-click Demo Data Reset.

---

## Demo Login Credentials

All demo accounts ship with fictional records and password **`Idrisi@123`**:

| Role | Email | Username | Password |
| :--- | :--- | :--- | :--- |
| Super Admin | `admin@idrisi-demo.bank` | `admin` | `Idrisi@123` |
| Branch Manager | `manager@idrisi-demo.bank` | `manager` | `Idrisi@123` |
| Cashier | `cashier@idrisi-demo.bank` | `cashier` | `Idrisi@123` |
| Accountant | `accountant@idrisi-demo.bank` | `accountant` | `Idrisi@123` |
| Employee | `employee@idrisi-demo.bank` | `employee` | `Idrisi@123` |
| Read Only User | `auditor@idrisi-demo.bank` | `auditor` | `Idrisi@123` |

---

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev
```

Open the dev URL printed by Vite. No external database is required — the app automatically initializes with:
- 15 fictional customers
- 15 demo accounts
- 25 demo transactions
- 8 employees & attendance rows
- 10 loan applications

You can export/restore backups or reset demo data anytime from **Settings** (or **Reset Demo Data** on the login page).

---

## Connecting Supabase PostgreSQL (Optional Cloud Database)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Run `/supabase/migrations/20261219_init_idrisi_bank_studio.sql` to create all 15 tables, constraints, indexes, triggers, the atomic `perform_demo_transaction` RPC function, and Row Level Security (RLS) policies.
4. Run `/supabase/seed.sql` to load fictional demo records.
5. Configure **Authentication** in Supabase and link auth user UUIDs to rows in `public.users`.
6. Copy `.env.example` to `.env` and add your **public** keys:
   ```env
   VITE_SUPABASE_URL="https://YOUR_PROJECT_ID.supabase.co"
   VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_PUBLIC_KEY"
   ```
   *(Never expose your `service_role` key or database password in frontend files.)*
7. Restart the dev server and click **Test Supabase Connection** inside **Settings**.

---

## Deploying to Netlify

The project includes `netlify.toml` and `public/_redirects` for single-page app routing.

1. Push this repository to GitHub/GitLab.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Verify build settings:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. (Optional) Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Site settings → Environment variables**.
5. Deploy!

---

## Security Notes

- Passwords in local demo mode are hashed using salted SHA-256 via the Web Crypto API (never stored in plain text).
- Role-based permissions are enforced in `src/services/bankStore.ts` (`assertPermission`) and mirrored in Supabase RLS policies.
- Atomic demo transaction checks block negative amounts, inactive accounts, and withdrawals exceeding available balances.
