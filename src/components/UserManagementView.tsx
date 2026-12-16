import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Edit3, Search, UserPlus, UserX, X } from 'lucide-react';
import type {
  Role,
  TenantDto,
  UserCreateRequestDto,
  UserDto,
  UserUpdateRequestDto,
} from '../types/dto';
import { formatDateDe, getInitials, getRoleLabel } from '../utils/labels';

interface UserManagementViewProps {
  currentUser: UserDto;
  users: UserDto[];
  tenants: TenantDto[];
  onCreateUser: (dto: UserCreateRequestDto) => Promise<void>;
  onUpdateUser: (userId: string, dto: UserUpdateRequestDto) => Promise<void>;
  onToggleUserActive: (userId: string) => Promise<void>;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function UserManagementView({
  currentUser,
  users,
  tenants,
  onCreateUser,
  onUpdateUser,
  onToggleUserActive,
}: UserManagementViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALLE' | Role>('ALLE');
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    user?: UserDto;
  }>({ open: false, mode: 'create' });

  const tenantsById = useMemo(() => new Map(tenants.map((t) => [t.id, t])), [tenants]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALLE' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, searchQuery]);

  const stats = useMemo(() => {
    const activeCount = users.filter((u) => u.active).length;
    const inactiveCount = users.length - activeCount;
    return { total: users.length, activeCount, inactiveCount };
  }, [users]);

  const handleQuickRoleChange = async (user: UserDto, nextRole: Role) => {
    if (user.role === nextRole) return;
    await onUpdateUser(user.id, {
      tenantId: user.tenantId,
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      role: nextRole,
      jobTitle: user.jobTitle,
      active: user.active,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Benutzer- & Rollenverwaltung
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {stats.total} Benutzerkonten gesamt · {stats.activeCount} aktiv · {stats.inactiveCount}{' '}
            deaktiviert
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true, mode: 'create' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Neuen Benutzer anlegen</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
          role="tablist"
          aria-label="Nach Rolle filtern"
        >
          {(
            [
              { id: 'ALLE', label: 'Alle Rollen' },
              { id: 'ADMIN', label: 'Administrator:in' },
              { id: 'PROJECT_MANAGER', label: 'Projektleiter:in' },
              { id: 'EMPLOYEE', label: 'Mitarbeitende' },
            ] as const
          ).map((tab) => {
            const active = roleFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Name, E-Mail oder Position..."
            aria-label="Benutzer suchen"
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Keine Benutzerkonten gefunden.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Benutzer:in</th>
                  <th className="py-3 px-4">E-Mail & Benutzername</th>
                  <th className="py-3 px-4">Mandant</th>
                  <th className="py-3 px-4">Rolle</th>
                  <th className="py-3 px-4">Kontostatus</th>
                  <th className="py-3 px-4 text-right">Erstellt</th>
                  <th className="py-3 px-4 text-right">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((user) => {
                  const tenant = tenantsById.get(user.tenantId);
                  const isSelf = user.id === currentUser.id;

                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        !user.active ? 'opacity-70 bg-slate-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(user.fullName)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {user.fullName}
                              {isSelf && (
                                <span className="ml-1.5 text-xs font-normal text-slate-500">
                                  (Sie)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{user.jobTitle}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <p className="text-slate-900 text-xs font-medium">{user.email}</p>
                        <p className="text-xs font-mono text-slate-500">{user.username}</p>
                      </td>

                      <td className="py-3 px-4">
                        <p className="text-xs font-medium text-slate-800 whitespace-nowrap">
                          {tenant ? tenant.name : user.tenantId}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">{user.tenantId}</p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Rolle für ${user.fullName}`}
                          value={user.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            void handleQuickRoleChange(user, e.target.value as Role)
                          }
                          className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <option value="ADMIN">{getRoleLabel('ADMIN')}</option>
                          <option value="PROJECT_MANAGER">{getRoleLabel('PROJECT_MANAGER')}</option>
                          <option value="EMPLOYEE">{getRoleLabel('EMPLOYEE')}</option>
                        </select>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {user.active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Aktiv
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                            <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                            Deaktiviert
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap text-xs text-slate-500 tabular-nums">
                        {formatDateDe(user.createdAt)}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({ open: true, mode: 'edit', user })
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Bearbeiten</span>
                          </button>

                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => void onToggleUserActive(user.id)}
                              className={`text-xs font-medium cursor-pointer ${
                                user.active
                                  ? 'text-red-700 hover:text-red-800'
                                  : 'text-emerald-700 hover:text-emerald-800'
                              }`}
                            >
                              {user.active ? 'Deaktivieren' : 'Aktivieren'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalState.open && (
        <UserFormModal
          mode={modalState.mode}
          initialUser={modalState.user}
          currentUserId={currentUser.id}
          tenants={tenants}
          onClose={() => setModalState({ open: false, mode: 'create' })}
          onCreateUser={onCreateUser}
          onUpdateUser={onUpdateUser}
        />
      )}
    </div>
  );
}

interface UserFormModalProps {
  mode: 'create' | 'edit';
  initialUser?: UserDto;
  currentUserId: string;
  tenants: TenantDto[];
  onClose: () => void;
  onCreateUser: (dto: UserCreateRequestDto) => Promise<void>;
  onUpdateUser: (userId: string, dto: UserUpdateRequestDto) => Promise<void>;
}

function UserFormModal({
  mode,
  initialUser,
  currentUserId,
  tenants,
  onClose,
  onCreateUser,
  onUpdateUser,
}: UserFormModalProps) {
  const [fullName, setFullName] = useState(initialUser?.fullName ?? '');
  const [email, setEmail] = useState(initialUser?.email ?? '');
  const [username, setUsername] = useState(initialUser?.username ?? '');
  const [password, setPassword] = useState('');
  const [jobTitle, setJobTitle] = useState(initialUser?.jobTitle ?? '');
  const [role, setRole] = useState<Role>(initialUser?.role ?? 'EMPLOYEE');
  const [tenantId, setTenantId] = useState(initialUser?.tenantId ?? tenants[0]?.id ?? '');
  const [active, setActive] = useState(initialUser?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditingSelf = mode === 'edit' && initialUser?.id === currentUserId;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Bitte geben Sie den vollständigen Namen ein.');
      return;
    }
    if (!email.trim() || !isValidEmail(email)) {
      setError('Bitte geben Sie eine gültige E-Mail-Adresse ein.');
      return;
    }
    if (!username.trim()) {
      setError('Bitte geben Sie einen Benutzernamen ein.');
      return;
    }
    if (mode === 'create' && password.length < 6) {
      setError('Das Initialpasswort muss mindestens 6 Zeichen umfassen.');
      return;
    }
    if (!tenantId) {
      setError('Bitte wählen Sie einen Mandanten aus.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create') {
        await onCreateUser({
          tenantId,
          fullName: fullName.trim(),
          email: email.trim(),
          username: username.trim(),
          password,
          role,
          jobTitle: jobTitle.trim() || 'IT-Consultant',
          active,
        });
      } else if (initialUser) {
        await onUpdateUser(initialUser.id, {
          tenantId,
          fullName: fullName.trim(),
          email: email.trim(),
          username: username.trim(),
          role,
          jobTitle: jobTitle.trim() || initialUser.jobTitle,
          active,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="user-modal-title" className="text-lg font-semibold text-slate-900">
            {mode === 'create' ? 'Neues Benutzerkonto anlegen' : 'Benutzerkonto bearbeiten'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            aria-label="Dialog schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="usr-fullname" className="block text-sm font-medium text-slate-700 mb-1">
              Vollständiger Name *
            </label>
            <input
              id="usr-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="z. B. Lukas Hartmann"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="usr-email" className="block text-sm font-medium text-slate-700 mb-1">
                E-Mail-Adresse *
              </label>
              <input
                id="usr-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="l.hartmann@it-projecthub.de"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="usr-username"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Benutzername *
              </label>
              <input
                id="usr-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="l.hartmann"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          </div>

          {mode === 'create' && (
            <div>
              <label
                htmlFor="usr-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Initialpasswort * (min. 6 Zeichen)
              </label>
              <input
                id="usr-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mindestens 6 Zeichen"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          )}

          <div>
            <label htmlFor="usr-jobtitle" className="block text-sm font-medium text-slate-700 mb-1">
              Position / Fachbereich
            </label>
            <input
              id="usr-jobtitle"
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="z. B. Cloud Architect / Senior Developer"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="usr-role" className="block text-sm font-medium text-slate-700 mb-1">
                Rolle (RBAC)
              </label>
              <select
                id="usr-role"
                value={role}
                disabled={isEditingSelf}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                <option value="ADMIN">Administrator:in (ADMIN)</option>
                <option value="PROJECT_MANAGER">Projektleiter:in (PROJECT_MANAGER)</option>
                <option value="EMPLOYEE">Mitarbeitende (EMPLOYEE)</option>
              </select>
            </div>

            <div>
              <label htmlFor="usr-tenant" className="block text-sm font-medium text-slate-700 mb-1">
                Mandant (tenantId)
              </label>
              <select
                id="usr-tenant"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              disabled={isEditingSelf}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 text-blue-700 rounded border-slate-300 focus:ring-blue-700"
            />
            <span className="text-sm text-slate-700">Benutzerkonto ist aktiv</span>
          </label>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting
                ? 'Speichert…'
                : mode === 'create'
                  ? 'Benutzer anlegen'
                  : 'Änderungen speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
