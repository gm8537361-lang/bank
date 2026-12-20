import { useState } from 'react';
import { Check, RotateCcw, Save, Sun, Moon } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DEFAULT_THEME_SETTINGS, THEME_PRESETS } from '../styles/themes';
import { ThemePresetId, ThemeSettings } from '../types';
import { saveThemeSettings } from '../services/bankStore';
import { BrandLogo } from '../components/BrandLogo';

export function ThemeStudioPage() {
  const { db, session, can, updateDb, previewTheme, notify } = useBank();
  const [draft, setDraft] = useState<ThemeSettings>(() => ({
    ...(db?.themeSettings ?? DEFAULT_THEME_SETTINGS),
  }));

  if (!db) return null;
  const canSave = can('theme.manage');

  const applyPreset = (presetId: ThemePresetId) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const next: ThemeSettings = {
      presetId: preset.id,
      mode: preset.recommendedMode,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      accentColor: preset.accentColor,
      backgroundColor: preset.backgroundColor,
      sidebarColor: preset.sidebarColor,
      textColor: preset.textColor,
      updatedAt: new Date().toISOString(),
    };
    setDraft(next);
    previewTheme(next);
  };

  const updateField = <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    previewTheme(next);
  };

  const handleSave = () => {
    try {
      const nextDb = saveThemeSettings(db, session, draft);
      updateDb(nextDb);
      notify('success', 'Theme saved', 'Your custom banking theme is persisted.');
    } catch (err) {
      notify('error', 'Could not save theme', err instanceof Error ? err.message : 'Permission required.');
    }
  };

  const handleReset = () => {
    const next = { ...DEFAULT_THEME_SETTINGS, updatedAt: new Date().toISOString() };
    setDraft(next);
    previewTheme(next);
    if (canSave) {
      updateDb(saveThemeSettings(db, session, next));
      notify('info', 'Theme reset', 'Restored default Navy + Gold palette.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Theme Studio
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose one of 6 institutional presets or fine-tune individual workspace colors with live preview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Theme
          </button>
          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save Theme
          </button>
        </div>
      </div>

      {/* 6 Presets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {THEME_PRESETS.map((preset) => {
          const active = draft.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`text-left rounded-xl bg-white dark:bg-[#111B2E] border p-4 transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--idrisi-accent)] ring-1 ring-[var(--idrisi-accent)]'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {preset.name}
                </span>
                {active && <Check className="w-4 h-4 text-[var(--idrisi-accent)]" />}
              </div>
              <div className="flex items-center gap-1.5 mb-2.5">
                {[
                  preset.primaryColor,
                  preset.secondaryColor,
                  preset.accentColor,
                  preset.sidebarColor,
                  preset.backgroundColor,
                ].map((c, i) => (
                  <span
                    key={i}
                    className="h-6 flex-1 rounded border border-slate-300/60"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{preset.description}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Custom Color Controls */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Custom Palette & Appearance</h3>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D1627]">
              <button
                type="button"
                onClick={() => updateField('mode', 'light')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  draft.mode === 'light' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
              <button
                type="button"
                onClick={() => updateField('mode', 'dark')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  draft.mode === 'dark' ? 'bg-[#1A2842] text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                ['primaryColor', 'Primary Color'],
                ['secondaryColor', 'Secondary Color'],
                ['accentColor', 'Accent Color'],
                ['backgroundColor', 'Background Color'],
                ['sidebarColor', 'Sidebar Color'],
                ['textColor', 'Text Color'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{label}</p>
                  <p className="text-[11px] font-mono-num text-slate-500">{draft[key]}</p>
                </div>
                <input
                  type="color"
                  value={draft[key]}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="w-10 h-8 rounded cursor-pointer border-0 bg-transparent"
                  aria-label={label}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Live Preview Card */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-semibold">Live Preview</h3>
          <div
            className="rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 flex h-56"
            style={{ backgroundColor: draft.backgroundColor }}
          >
            <div className="w-24 p-3 flex flex-col gap-2" style={{ backgroundColor: draft.sidebarColor }}>
              <BrandLogo logoDataUrl={db.bankProfile.logoDataUrl} size={24} />
              <div className="h-2 rounded bg-white/30 mt-2" />
              <div className="h-2 rounded bg-white/15" />
              <div className="h-2 rounded bg-white/15" />
              <div className="h-2 rounded" style={{ backgroundColor: draft.accentColor, opacity: 0.9 }} />
            </div>
            <div className="flex-1 p-4 space-y-3">
              <p className="text-sm font-bold" style={{ color: draft.textColor }}>
                {db.bankProfile.bankName}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded bg-white shadow-sm border border-slate-200">
                  <p className="text-[10px] text-slate-500">Deposits</p>
                  <p className="text-xs font-mono-num font-bold" style={{ color: draft.primaryColor }}>
                    ₹21.48 L
                  </p>
                </div>
                <div className="p-2.5 rounded bg-white shadow-sm border border-slate-200">
                  <p className="text-[10px] text-slate-500">Accounts</p>
                  <p className="text-xs font-mono-num font-bold" style={{ color: draft.secondaryColor }}>
                    15 Active
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="px-3 py-1.5 rounded text-[11px] font-semibold text-white" style={{ backgroundColor: draft.primaryColor }}>
                  Primary Action
                </span>
                <span className="px-3 py-1.5 rounded text-[11px] font-semibold text-slate-900" style={{ backgroundColor: draft.accentColor }}>
                  Gold Accent
                </span>
              </div>
            </div>
          </div>
          {!canSave && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Previewing locally — Super Admin or Branch Manager role is required to save theme changes.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
