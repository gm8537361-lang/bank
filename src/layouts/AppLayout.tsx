import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  WalletCards,
  ArrowLeftRight,
  Banknote,
  HandCoins,
  UserCog,
  BarChart3,
  Palette,
  Bell,
  ShieldCheck,
  History,
  Settings,
  Info,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
} from 'lucide-react';
import { useBank } from '../context/BankContext';
import { BrandLogo } from '../components/BrandLogo';
import { PermissionKey } from '../types';
import { markNotificationRead } from '../services/bankStore';
import { formatDateTime } from '../utils/formatters';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  permission?: PermissionKey;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
  { to: '/bank-profile', label: 'Bank Profile', icon: Building2 },
  { to: '/customers', label: 'Customer Management', icon: Users, permission: 'customers.view' },
  { to: '/accounts', label: 'Account Management', icon: WalletCards, permission: 'accounts.view' },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, permission: 'transactions.view' },
  { to: '/cash', label: 'Cash Management', icon: Banknote, permission: 'cash.view' },
  { to: '/loans', label: 'Loan Management', icon: HandCoins, permission: 'loans.view' },
  { to: '/employees', label: 'Employee Management', icon: UserCog, permission: 'employees.view' },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3, permission: 'reports.view' },
  { to: '/theme-studio', label: 'Theme Studio', icon: Palette },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/users', label: 'User Management', icon: ShieldCheck, permission: 'users.manage' },
  { to: '/audit-logs', label: 'Audit Logs', icon: History, permission: 'audit.view' },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { db, session, can, logout, toggleColorMode, updateDb, askConfirm } = useBank();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  if (!db || !session) return null;

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const currentRoleName =
    db.roles.find((r) => r.id === session.roleId)?.name ?? session.roleId;

  const currentTitle =
    NAV_ITEMS.find((i) => i.to === location.pathname)?.label ?? 'IDRISI Bank Studio';

  const handleLogoutClick = () => {
    askConfirm({
      title: 'Sign Out',
      message: 'End your current IDRISI Bank Studio session?',
      confirmLabel: 'Logout',
      onConfirm: () => {
        logout();
        navigate('/login');
      },
    });
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div
        className={`flex items-center ${
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4'
        } h-16 border-b border-white/10 shrink-0`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo logoDataUrl={db.bankProfile.logoDataUrl} size={32} />
          {(!collapsed || isMobile) && (
            <span className="font-display text-sm font-bold tracking-wide text-white truncate whitespace-nowrap">
              IDRISI BANK
            </span>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-white/70 hover:text-white cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const allowed = !item.permission || can(item.permission);
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => {
                if (isMobile) setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white/12 text-white'
                    : allowed
                      ? 'text-[var(--idrisi-sidebar-text)]/80 hover:bg-white/7 hover:text-white'
                      : 'text-[var(--idrisi-sidebar-text)]/35 hover:bg-white/5'
                } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobile) && (
                <span className="truncate flex-1">{item.label}</span>
              )}
              {(!collapsed || isMobile) && item.to === '/notifications' && unreadCount > 0 && (
                <span className="text-[11px] font-mono-num text-[var(--idrisi-accent)] font-semibold">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={handleLogoutClick}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[var(--idrisi-sidebar-text)]/85 hover:bg-red-500/20 hover:text-red-200 transition-colors cursor-pointer whitespace-nowrap ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
          title="Logout"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--idrisi-bg)] text-[var(--idrisi-text)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen transition-[width] duration-200 no-print ${
          collapsed ? 'w-[70px]' : 'w-[252px]'
        }`}
        style={{ backgroundColor: 'var(--idrisi-sidebar)' }}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-2xl"
            style={{ backgroundColor: 'var(--idrisi-sidebar)' }}
          >
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#111B2E] border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleColorMode}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle light or dark mode"
              title={db.themeSettings.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {db.themeSettings.mode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--idrisi-accent)] text-[10px] font-bold text-slate-950 flex items-center justify-center font-mono-num">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] z-40 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Notifications ({unreadCount} unread)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/notifications');
                        }}
                        className="text-xs font-medium text-[var(--idrisi-accent)] hover:underline cursor-pointer"
                      >
                        View all
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {db.notifications.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            updateDb(markNotificationRead(db, n.id));
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                            !n.read ? 'bg-[var(--idrisi-accent-soft)]/50' : ''
                          }`}
                        >
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {n.category} · {formatDateTime(n.createdAt)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />

            <div className="hidden sm:flex flex-col items-end min-w-0">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[150px]">
                {session.fullName}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {currentRoleName}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
