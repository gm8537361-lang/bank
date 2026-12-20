import { useBank } from '../context/BankContext';
import { BrandLogo } from '../components/BrandLogo';

export function AboutPage() {
  const { db } = useBank();

  return (
    <div className="space-y-6">
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-56 flex items-end">
        <img
          src="/src/assets/images/branch_interior_1797737248836.jpg"
          alt="IDRISI Bank Studio branch consultation hall"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08152B]/92 via-[#0B1E3D]/60 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 flex items-center gap-4">
          <BrandLogo logoDataUrl={db?.bankProfile.logoDataUrl} size={56} />
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              {db?.bankProfile.bankName ?? 'IDRISI BANK STUDIO'}
            </h2>
            <p className="text-sm text-slate-200">
              Independent Demo Bank Branch Management System
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Project Overview
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            IDRISI Bank Studio demonstrates the end-to-end operational workflow of a modern
            Indian bank main branch — covering customer onboarding, deposit and loan account
            management, atomic demo ledger transactions, daily vault cash reconciliation,
            staff attendance, compliance reporting, role-based administration, and customizable
            institutional theming.
          </p>
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            <strong>Important Demo Disclaimer:</strong> This application is strictly an
            independent demonstration system using fictional sample data. It has no affiliation
            with any real bank, does not connect to live banking networks or payment rails,
            and never moves real money.
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Architecture & Stack
          </h3>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {[
              ['Frontend', 'React 19 · TypeScript · Vite · Tailwind CSS'],
              ['Routing & Charts', 'React Router · Recharts · Lucide Icons'],
              ['Reporting Exports', 'Printable Views · CSV · Excel (.xlsx) · PDF'],
              ['Database Ready', 'Supabase PostgreSQL (SQL + RLS) & Local Demo Mode'],
              ['Security Model', 'Salted SHA-256 Hashing · Service-Layer RBAC · Audit Logs'],
              ['Deployment Target', 'Netlify SPA Ready (netlify.toml included)'],
            ].map(([k, v]) => (
              <div key={k} className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-medium text-right text-slate-900 dark:text-slate-100">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
