import { useMemo, useState } from 'react';
import { Archive, CheckCircle2, FolderPlus, Search } from 'lucide-react';
import { calculateProjectProgress } from '../services/api';
import type {
  ProjectCreateRequestDto,
  ProjectDto,
  ProjectStatus,
  TaskDto,
  TenantDto,
  UserDto,
} from '../types/dto';
import { formatDateDe, getInitials, getProjectStatusLabel } from '../utils/labels';
import { ProjectModal } from './ProjectModal';

interface DashboardViewProps {
  currentUser: UserDto;
  projects: ProjectDto[];
  tasks: TaskDto[];
  users: UserDto[];
  tenants: TenantDto[];
  onSelectProject: (projectId: string) => void;
  onCreateProject: (dto: ProjectCreateRequestDto) => Promise<void>;
}

type StatusFilter = 'ALLE' | ProjectStatus;

export function DashboardView({
  currentUser,
  projects,
  tasks,
  users,
  tenants,
  onSelectProject,
  onCreateProject,
}: DashboardViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALLE');
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const canCreateProject = currentUser.role === 'PROJECT_MANAGER';

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const tenantsById = useMemo(() => new Map(tenants.map((t) => [t.id, t])), [tenants]);

  const assignableUsers = useMemo(
    () => users.filter((u) => u.tenantId === currentUser.tenantId && u.active && u.role !== 'ADMIN'),
    [users, currentUser.tenantId],
  );

  const counts = useMemo(() => {
    const active = projects.filter((p) => p.status === 'AKTIV').length;
    const archived = projects.filter((p) => p.status === 'ARCHIVIERT').length;
    return { all: projects.length, active, archived };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== 'ALLE' && project.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.customerName.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q)
      );
    });
  }, [projects, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projektübersicht</h1>
          <p className="text-sm text-slate-600 mt-1">
            {currentUser.role === 'ADMIN'
              ? 'Gesamtübersicht aller mandantenfähigen Kundenprojekte.'
              : currentUser.role === 'PROJECT_MANAGER'
                ? 'Steuern Sie Ihre Kundenprojekte, Teamzuordnungen und Meilensteine.'
                : 'Projekte, denen Sie aktuell als Teammitglied zugeordnet sind.'}
          </p>
        </div>

        {canCreateProject && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>Neues Projekt</span>
          </button>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
          role="tablist"
          aria-label="Projektstatus filtern"
        >
          {(
            [
              { id: 'ALLE', label: 'Alle', count: counts.all },
              { id: 'AKTIV', label: 'Aktiv', count: counts.active },
              { id: 'ARCHIVIERT', label: 'Archiviert', count: counts.archived },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({tab.count})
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
            placeholder="Projekt oder Kunde suchen..."
            aria-label="Projekte durchsuchen"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
        </div>
      </div>

      {/* Project Grid */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            Keine passenden Projekte gefunden
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {projects.length === 0
              ? 'Ihrem Benutzerkonto sind derzeit noch keine Projekte zugeordnet.'
              : 'Passen Sie den Statusfilter oder den Suchbegriff an, um weitere Projekte anzuzeigen.'}
          </p>
          {canCreateProject && projects.length === 0 && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              <span>Erstes Projekt anlegen</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const projectTasks = tasks.filter((t) => t.projectId === project.id);
            const progress = calculateProjectProgress(projectTasks);
            const manager = usersById.get(project.managerId);
            const tenant = tenantsById.get(project.tenantId);
            const members = project.memberIds
              .map((id) => usersById.get(id))
              .filter((u): u is UserDto => Boolean(u));
            const isArchived = project.status === 'ARCHIVIERT';

            return (
              <article
                key={project.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  {/* Clean unboxed metadata kicker */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-600 truncate">
                      {project.customerName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 ${
                        isArchived ? 'text-slate-500' : 'text-emerald-700'
                      }`}
                    >
                      {isArchived ? (
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{getProjectStatusLabel(project.status)}</span>
                    </span>
                  </div>

                  {/* Project Title & Description */}
                  <h2 className="mt-2.5 text-lg font-semibold text-slate-900 leading-snug">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id)}
                      className="text-left hover:text-blue-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
                    >
                      {project.title}
                    </button>
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {project.description || 'Keine Projektbeschreibung hinterlegt.'}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-4">
                  {/* Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Projektfortschritt</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {progress.completionRate}% ({progress.completedTasks}/{progress.totalTasks})
                      </span>
                    </div>
                    <div
                      className="h-2 w-full bg-slate-100 rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={progress.completionRate}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Fortschritt ${project.title}: ${progress.completionRate}%`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          isArchived ? 'bg-slate-400' : 'bg-blue-700'
                        }`}
                        style={{ width: `${progress.completionRate}%` }}
                      />
                    </div>
                  </div>

                  {/* Team & Metadata Row */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex -space-x-1.5 shrink-0" aria-label="Projektteam">
                        {members.slice(0, 4).map((member) => (
                          <span
                            key={member.id}
                            title={`${member.fullName} (${member.jobTitle})`}
                            className="w-7 h-7 rounded-md bg-slate-100 border border-white text-slate-700 text-[11px] font-semibold flex items-center justify-center"
                          >
                            {getInitials(member.fullName)}
                          </span>
                        ))}
                        {members.length > 4 && (
                          <span className="w-7 h-7 rounded-md bg-slate-200 border border-white text-slate-700 text-[11px] font-semibold flex items-center justify-center tabular-nums">
                            +{members.length - 4}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 truncate">
                        {members.length === 0
                          ? 'Kein Team'
                          : `${members.length} ${members.length === 1 ? 'Mitglied' : 'Mitglieder'}`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id)}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Details öffnen →
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="truncate">
                      Leitung: {manager ? manager.fullName : 'Nicht zugewiesen'}
                    </span>
                    <span className="tabular-nums whitespace-nowrap shrink-0">
                      {tenant ? `${tenant.name.split(' ')[0]} · ` : ''}
                      Ziel: {formatDateDe(project.targetDate)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {createOpen && (
        <ProjectModal
          mode="create"
          assignableUsers={assignableUsers}
          onClose={() => setCreateOpen(false)}
          onSubmitCreate={onCreateProject}
        />
      )}
    </div>
  );
}
