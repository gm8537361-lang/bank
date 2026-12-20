import React, { useState } from 'react';
import { Save, Upload, Trash2 } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { updateBankProfile } from '../services/bankStore';
import { BrandLogo } from '../components/BrandLogo';
import { validateEmail, validatePinCode } from '../utils/formatters';

export function BankProfilePage() {
  const { db, session, can, updateDb, notify } = useBank();
  const [form, setForm] = useState(() => ({ ...(db?.bankProfile ?? ({} as any)) }));
  const [saving, setSaving] = useState(false);

  if (!db) return null;
  const editable = can('bank_profile.manage');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500_000) {
      notify('error', 'Logo too large', 'Upload an image smaller than 500 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev: typeof form) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editable) {
      notify('error', 'Permission denied', 'Only Super Admin or Branch Manager can edit bank profile.');
      return;
    }
    if (!form.bankName?.trim() || !form.branchName?.trim() || !form.branchCode?.trim()) {
      notify('error', 'Required fields missing', 'Bank Name, Branch Name, and Branch Code are required.');
      return;
    }
    if (!validateEmail(form.email)) {
      notify('error', 'Invalid email', 'Please enter a valid contact email address.');
      return;
    }
    if (!validatePinCode(form.pinCode)) {
      notify('error', 'Invalid PIN code', 'PIN Code must be a 6-digit number.');
      return;
    }
    setSaving(true);
    try {
      const nextDb = updateBankProfile(db, session, form);
      updateDb(nextDb);
      notify('success', 'Bank profile saved', 'Changes now appear on reports and receipts.');
    } catch (err) {
      notify('error', 'Save failed', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627] text-slate-900 dark:text-slate-100 disabled:opacity-65 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]';

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44 flex items-end">
        <img
          src="/src/assets/images/branch_interior_1797737248836.jpg"
          alt="IDRISI Bank branch lounge"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08152B]/92 via-[#0B1E3D]/55 to-transparent" />
        <div className="relative z-10 p-6 flex items-center gap-4">
          <BrandLogo logoDataUrl={form.logoDataUrl} size={56} />
          <div>
            <h2 className="font-display text-xl font-bold text-white">{form.bankName}</h2>
            <p className="text-xs text-slate-200 mt-0.5">
              {form.branchName} · Code: <span className="font-mono-num">{form.branchCode}</span> ·
              IFSC Demo: <span className="font-mono-num">{form.ifscDemoCode}</span>
            </p>
            <p className="text-[11px] text-amber-200/90 mt-1">
              Fictional Demo Identifiers Only — No Real Bank Affiliation
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Bank & Branch Details
            </h3>
            {!editable && (
              <span className="text-xs text-amber-700 dark:text-amber-400">Read-only view</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Bank Name
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Branch Name
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.branchName}
                onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Branch Code (Demo)
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.branchCode}
                onChange={(e) => setForm({ ...form, branchCode: e.target.value })}
                className={`${inputClass} font-mono-num`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                IFSC-like DEMO Code
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.ifscDemoCode}
                onChange={(e) => setForm({ ...form, ifscDemoCode: e.target.value.toUpperCase() })}
                className={`${inputClass} font-mono-num`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Opening Date
              </label>
              <input
                type="date"
                disabled={!editable}
                value={form.openingDate}
                onChange={(e) => setForm({ ...form, openingDate: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Branch Address
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.branchAddress}
                onChange={(e) => setForm({ ...form, branchAddress: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                City
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                State
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                PIN Code
              </label>
              <input
                type="text"
                maxLength={6}
                disabled={!editable}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
                className={`${inputClass} font-mono-num`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Contact Number
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Email
              </label>
              <input
                type="email"
                disabled={!editable}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Manager Name
              </label>
              <input
                type="text"
                disabled={!editable}
                value={form.managerName}
                onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          {editable && (
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Bank Profile'}
              </button>
            </div>
          )}
        </div>

        {/* Right column: Logo Upload & Letterhead Preview */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Bank Logo
            </h3>
            <div className="flex items-center gap-4">
              <BrandLogo logoDataUrl={form.logoDataUrl} size={64} />
              <div className="space-y-2">
                {editable && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                )}
                {editable && form.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoDataUrl: '' })}
                    className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Use Default Emblem
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Custom logo appears across the sidebar, login portal, transaction receipts, and
              printable reports.
            </p>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Report Letterhead Preview
            </h3>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1627] border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1">
              <p className="font-display font-bold text-slate-900 dark:text-slate-100">
                {form.bankName}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {form.branchName} ({form.branchCode})
              </p>
              <p className="text-slate-500 dark:text-slate-400">{form.branchAddress}</p>
              <p className="text-slate-500 dark:text-slate-400">
                {form.city}, {form.state} - {form.pinCode}
              </p>
              <p className="font-mono-num text-slate-600 dark:text-slate-300 pt-1">
                IFSC Demo: {form.ifscDemoCode} · {form.contactNumber}
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
