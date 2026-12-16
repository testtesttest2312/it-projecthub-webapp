import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ChevronDown,
  FolderKanban,
  LogOut,
  Menu,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials, getRoleLabel } from '../utils/labels';

export type AppView = 'dashboard' | 'project-detail' | 'users';

interface LayoutShellProps {
  activeView: AppView;
  breadcrumbs: Array<{ label: string; onClick?: () => void }>;
  onNavigate: (view: 'dashboard' | 'users') => void;
  onDataReset?: () => void;
  children: ReactNode;
}

export function LayoutShell({
  activeView,
  breadcrumbs,
  onNavigate,
  onDataReset,
  children,
}: LayoutShellProps) {
  const { session, logout, resetDemoData } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
        setConfirmReset(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!session) return null;

  const { user, tenant } = session;
  const isAdmin = user.role === 'ADMIN';

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setResetting(true);
    try {
      await resetDemoData();
      setConfirmReset(false);
      setProfileMenuOpen(false);
      onDataReset?.();
    } finally {
      setResetting(false);
    }
  };

  const navItems = [
    {
      id: 'dashboard' as const,
      label: 'Projektübersicht',
      icon: FolderKanban,
      active: activeView === 'dashboard' || activeView === 'project-detail',
    },
    ...(isAdmin
      ? [
          {
            id: 'users' as const,
            label: 'Benutzerverwaltung',
            icon: Users,
            active: activeView === 'users',
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onNavigate('dashboard');
                setMobileNavOpen(false);
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
            >
              <div className="w-7 h-7 rounded-md bg-blue-700 text-white flex items-center justify-center font-semibold text-xs tracking-tight shrink-0">
                PH
              </div>
              <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
                IT-ProjectHub
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
              aria-label="Navigation schließen"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Hauptnavigation" className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700 ${
                    item.active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${item.active ? 'text-blue-700' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Workspace Footer */}
        <div className="p-4 border-t border-slate-200 space-y-1">
          <p className="text-xs font-medium text-slate-500">Mandant</p>
          <p className="text-sm font-semibold text-slate-900 truncate" title={tenant.name}>
            {tenant.name}
          </p>
          <p className="text-xs font-mono text-slate-400 truncate">{tenant.id}</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
              aria-label="Navigation öffnen"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              {breadcrumbs.map((crumb, idx) => (
                <div key={`${crumb.label}-${idx}`} className="flex items-center gap-2 min-w-0">
                  {idx > 0 && (
                    <span className="text-slate-300 shrink-0" aria-hidden="true">
                      /
                    </span>
                  )}
                  {crumb.onClick ? (
                    <button
                      type="button"
                      onClick={crumb.onClick}
                      className="text-slate-500 hover:text-slate-900 transition-colors truncate cursor-pointer whitespace-nowrap"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span className="font-medium text-slate-900 truncate whitespace-nowrap">
                      {crumb.label}
                    </span>
                  )}
                </div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setConfirmReset(false);
                }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="w-7 h-7 rounded-md bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {getInitials(user.fullName)}
                </span>
                <span className="hidden sm:flex flex-col items-start text-left leading-tight">
                  <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {user.fullName}
                  </span>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">
                    {getRoleLabel(user.role)}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-md py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                      <span>{getRoleLabel(user.role)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{tenant.name}</span>
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={resetting}
                      onClick={() => void handleReset()}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        confirmReset
                          ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {resetting
                          ? 'Wird zurückgesetzt…'
                          : confirmReset
                            ? 'Erneut klicken zum Zurücksetzen'
                            : 'Daten zurücksetzen'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Permanent Logout Button */}
            <button
              type="button"
              onClick={() => void logout()}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abmelden</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
