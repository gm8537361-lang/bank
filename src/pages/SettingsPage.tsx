import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Upload, RotateCcw, Database, KeyRound, Save } from 'lucide-react';
import { useBank } from '../context/BankContext';
import {
  changeOwnPassword,
  exportDatabaseBackup,
  restoreDatabaseBackup,
  saveAppSettings,
} from '../services/bankStore';
import { isSupabaseConfigured, testSupabaseConnection } from '../services/supabaseClient';

export function SettingsPage() {
  const { db, session, can, updateDb, notify, askConfirm, resetDemoData } = useBank();
  const navigate = useNavigate();

  const [dateFormat, setDateFormat] = useState<'DD/MM/YYYY' | 'YYYY-MM-DD'>(
    db?.appSettings.dateFormat ?? 'DD/MM/YYYY'
  );
  const [currencySymbol, setCurrencySymbol] = useState(db?.appSettings.currencySymbol ?? '₹');
  const [demoBannerVisible, setDemoBannerVisible] = useState(
    db?.appSettings.demoBannerVisible ?? true
  );

  // Change own password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Supabase connection test
  const [supaStatus, setSupaStatus] = useState<string | null>(null);

  if (!db || !session) return null;
  const canManageSettings = can('settings.manage');

  const handleSaveGeneral = () => {
    try {
      updateDb(
        saveAppSettings(db, session, {
          dateFormat,
          currencySymbol,
          demoBannerVisible,
        })
      );
      notify('success', 'Settings saved', 'Display preferences updated.');
    } catch (err) {
      notify('error', 'Permission denied', err instanceof Error ? err.message : 'Error.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const nextDb = await changeOwnPassword(db, session, currentPassword, newPassword);
      updateDb(nextDb);
      setCurrentPassword('');
      setNewPassword('');
      notify('success', 'Password changed', 'Use your new password on next sign-in.');
    } catch (err) {
      notify('error', 'Cannot change password', err instanceof Error ? err.message : 'Error.');
    }
  };

  const handleBackup = () => {
    const json = exportDatabaseBackup(db);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `idrisi-bank-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('success', 'Backup exported', 'Validated JSON snapshot downloaded.');
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = String(reader.result ?? '');
        const nextDb = restoreDatabaseBackup(db, session, raw);
        updateDb(nextDb);
        notify('success', 'Backup restored', 'Database reloaded from JSON snapshot.');
      } catch (err) {
        notify('error', 'Restore failed', err instanceof Error ? err.message : 'Invalid file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleTestSupabase = async () => {
    const res = await testSupabaseConnection();
    setSupaStatus(res.message);
    notify(res.connected ? 'success' : 'info', res.connected ? 'Supabase Connected' : 'Local Demo Active', res.message);
  };

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627] text-slate-900 dark:text-slate-100';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
          Application Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          General preferences, security credentials, database mode, backup & restore
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* General Settings */}
        <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold">General Preferences</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date Format
              </label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as 'DD/MM/YYYY' | 'YYYY-MM-DD')}
                className={inputCls}
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (Indian)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Currency Symbol
              </label>
              <input
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={demoBannerVisible}
              onChange={(e) => setDemoBannerVisible(e.target.checked)}
              className="accent-[var(--idrisi-primary)]"
            />
            Show demo transaction notice banners
          </label>
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex gap-3 text-xs">
              <button type="button" onClick={() => navigate('/bank-profile')} className="text-[var(--idrisi-secondary)] dark:text-blue-400 hover:underline cursor-pointer">
                Bank & Branch Settings
              </button>
              <button type="button" onClick={() => navigate('/theme-studio')} className="text-[var(--idrisi-secondary)] dark:text-blue-400 hover:underline cursor-pointer">
                Theme Settings
              </button>
            </div>
            <button
              type="button"
              disabled={!canManageSettings}
              onClick={handleSaveGeneral}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save
            </button>
          </div>
        </div>

        {/* User Password Change */}
        <form onSubmit={handleChangePassword} className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[var(--idrisi-accent)]" />
            <h3 className="text-sm font-semibold">Change Your Password</h3>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Current Password
            </label>
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              New Password (min 6 characters)
            </label>
            <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} />
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer">
            Update Password
          </button>
        </form>

        {/* Database Settings */}
        <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--idrisi-secondary)]" />
            <h3 className="text-sm font-semibold">Database Mode (Supabase / Local Demo)</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Active storage engine:{' '}
            <strong>{isSupabaseConfigured ? 'Supabase Configured' : 'Local Demo Database (browser storage)'}</strong>.
            Full PostgreSQL migration SQL, RLS policies, atomic transaction RPC, and seed data
            are included in <code className="font-mono-num">supabase/migrations/</code> and{' '}
            <code className="font-mono-num">supabase/seed.sql</code>.
          </p>
          <button
            type="button"
            onClick={handleTestSupabase}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Test Supabase Connection
          </button>
          {supaStatus && (
            <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1627] border border-slate-200 dark:border-slate-800 rounded-lg p-3">
              {supaStatus}
            </p>
          )}
        </div>

        {/* Backup, Restore & Reset */}
        <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold">Backup, Restore & Demo Reset</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Export all 15 bank tables as a JSON snapshot or restore from a previously validated
            IDRISI Bank Studio backup file.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Backup JSON
            </button>
            {canManageSettings && (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Restore Backup
                <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
              </label>
            )}
            <button
              type="button"
              onClick={() =>
                askConfirm({
                  title: 'Reset All Demo Records',
                  message:
                    'This restores all customers, accounts, transactions, loans, employees, theme, and passwords to default demo seed values.',
                  confirmLabel: 'Reset Demo Data',
                  danger: true,
                  onConfirm: resetDemoData,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
            </button>
          </div>
          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            IDRISI Bank Studio · Schema {db.version} · {db.customers.length} customers ·{' '}
            {db.accounts.length} accounts · {db.transactions.length} transactions
          </p>
        </div>
      </div>
    </div>
  );
}
