import { useMemo, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Columns3,
  Edit3,
  Plus,
  Search,
  Table2,
  UserPlus,
} from 'lucide-react';
import { calculateProjectProgress } from '../services/api';
import type {
  ProjectDto,
  ProjectUpdateRequestDto,
  TaskCreateRequestDto,
  TaskDto,
  TaskPriority,
  TaskStatus,
  TaskUpdateRequestDto,
  TenantDto,
  UserDto,
} from '../types/dto';
import {
  formatDateDe,
  getInitials,
  getProjectStatusLabel,
  getTaskPriorityLabel,
  getTaskStatusLabel,
  isTaskOverdue,
} from '../utils/labels';
import { ProjectMembersModal } from './ProjectMembersModal';
import { ProjectModal } from './ProjectModal';
import { TaskModal } from './TaskModal';

interface ProjectDetailViewProps {
  currentUser: UserDto;
  project: ProjectDto;
  tasks: TaskDto[];
  users: UserDto[];
  tenant?: TenantDto;
  onBack: () => void;
  onUpdateProject: (projectId: string, dto: ProjectUpdateRequestDto) => Promise<void>;
  onToggleArchive: (projectId: string, nextStatus: 'AKTIV' | 'ARCHIVIERT') => Promise<void>;
  onUpdateMembers: (projectId: string, memberIds: string[]) => Promise<void>;
  onCreateTask: (dto: TaskCreateRequestDto) => Promise<void>;
  onUpdateTask: (taskId: string, dto: TaskUpdateRequestDto) => Promise<void>;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

const KANBAN_COLUMNS: Array<{ status: TaskStatus; title: string }> = [
  { status: 'OFFEN', title: 'Offen' },
  { status: 'IN_BEARBEITUNG', title: 'In Bearbeitung' },
  { status: 'ERLEDIGT', title: 'Erledigt' },
];

export function ProjectDetailView({
  currentUser,
  project,
  tasks,
  users,
  tenant,
  onBack,
  onUpdateProject,
  onToggleArchive,
  onUpdateMembers,
  onCreateTask,
  onUpdateTask,
  onUpdateTaskStatus,
  onDeleteTask,
}: ProjectDetailViewProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'ALLE' | TaskPriority>('ALLE');

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    task?: TaskDto;
    initialStatus?: TaskStatus;
  }>({ open: false, mode: 'create' });

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const manager = usersById.get(project.managerId);

  const isProjectOwnerPm =
    currentUser.role === 'PROJECT_MANAGER' &&
    currentUser.tenantId === project.tenantId &&
    project.managerId === currentUser.id;

  const isArchived = project.status === 'ARCHIVIERT';

  const canModifyTasks =
    !isArchived &&
    currentUser.tenantId === project.tenantId &&
    ((currentUser.role === 'PROJECT_MANAGER' &&
      (project.managerId === currentUser.id || project.memberIds.includes(currentUser.id))) ||
      (currentUser.role === 'EMPLOYEE' && project.memberIds.includes(currentUser.id)));

  const assignableTenantUsers = useMemo(
    () => users.filter((u) => u.tenantId === project.tenantId && u.active && u.role !== 'ADMIN'),
    [users, project.tenantId],
  );

  const projectTeamUsers = useMemo(() => {
    const ids = new Set<string>([project.managerId, ...project.memberIds]);
    return users.filter((u) => ids.has(u.id));
  }, [users, project.managerId, project.memberIds]);

  const progress = useMemo(() => calculateProjectProgress(tasks), [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (priorityFilter !== 'ALLE' && task.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      const assigneeName = task.assigneeId ? (usersById.get(task.assigneeId)?.fullName ?? '') : '';
      return (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        assigneeName.toLowerCase().includes(q)
      );
    });
  }, [tasks, priorityFilter, searchQuery, usersById]);

  const handleDragStart = (event: DragEvent, taskId: string) => {
    if (!canModifyTasks) return;
    setDraggedTaskId(taskId);
    event.dataTransfer.setData('text/plain', taskId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnColumn = async (event: DragEvent, nextStatus: TaskStatus) => {
    event.preventDefault();
    setDragOverColumn(null);
    const taskId = event.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);
    if (!taskId || !canModifyTasks) return;

    const existing = tasks.find((t) => t.id === taskId);
    if (!existing || existing.status === nextStatus) return;

    await onUpdateTaskStatus(taskId, nextStatus);
  };

  const renderPriorityText = (priority: TaskPriority) => {
    switch (priority) {
      case 'KRITISCH':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            {getTaskPriorityLabel(priority)}
          </span>
        );
      case 'HOCH':
        return <span className="text-xs font-semibold text-amber-700">{getTaskPriorityLabel(priority)}</span>;
      case 'MITTEL':
        return <span className="text-xs font-medium text-blue-700">{getTaskPriorityLabel(priority)}</span>;
      case 'NIEDRIG':
        return <span className="text-xs font-medium text-slate-500">{getTaskPriorityLabel(priority)}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Zurück zur Projektübersicht</span>
        </button>
      </div>

      {/* Project Header Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{project.customerName}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  isArchived ? 'text-slate-500' : 'text-emerald-700'
                }`}
              >
                {isArchived ? (
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {getProjectStatusLabel(project.status)}
              </span>
              {tenant && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{tenant.name}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-400">{project.id}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {project.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {project.description || 'Keine Projektbeschreibung hinterlegt.'}
            </p>
          </div>

          {isProjectOwnerPm && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditProjectOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Projekt bearbeiten</span>
              </button>

              <button
                type="button"
                onClick={() => setMembersModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mitarbeitende zuweisen</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void onToggleArchive(project.id, isArchived ? 'AKTIV' : 'ARCHIVIERT')
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {isArchived ? (
                  <>
                    <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reaktivieren</span>
                  </>
                ) : (
                  <>
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Archivieren</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Progress & Meta Grid */}
        <div className="pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Gesamtfortschritt</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {progress.completionRate}% ({progress.completedTasks} von {progress.totalTasks}{' '}
                erledigt)
              </span>
            </div>
            <div
              className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={progress.completionRate}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  isArchived ? 'bg-slate-400' : 'bg-blue-700'
                }`}
                style={{ width: `${progress.completionRate}%` }}
              />
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 tabular-nums pt-0.5">
              <span>Offen: {progress.openTasks}</span>
              <span aria-hidden="true">·</span>
              <span>In Bearbeitung: {progress.inProgressTasks}</span>
              <span aria-hidden="true">·</span>
              <span>Erledigt: {progress.completedTasks}</span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 lg:pl-6 lg:border-l lg:border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Projektleitung</p>
              <p className="text-sm font-medium text-slate-900 mt-0.5">
                {manager ? manager.fullName : 'Nicht zugewiesen'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Zeitraum</p>
              <p className="text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
                {formatDateDe(project.startDate)} – {formatDateDe(project.targetDate)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Projektteam ({project.memberIds.length})</p>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {project.memberIds.length === 0 ? (
                  <span className="text-xs text-slate-500">Keine Zuweisung</span>
                ) : (
                  project.memberIds.map((id) => {
                    const m = usersById.get(id);
                    if (!m) return null;
                    return (
                      <span
                        key={id}
                        title={m.fullName}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md"
                      >
                        <span className="font-semibold">{getInitials(m.fullName)}</span>
                        <span className="hidden xl:inline">{m.fullName.split(' ')[0]}</span>
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {isArchived && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900 flex items-center justify-between gap-4">
          <span>
            Dieses Projekt ist archiviert. Aufgaben werden schreibgeschützt angezeigt.
          </span>
          {isProjectOwnerPm && (
            <button
              type="button"
              onClick={() => void onToggleArchive(project.id, 'AKTIV')}
              className="text-xs font-semibold text-amber-900 underline hover:no-underline whitespace-nowrap cursor-pointer"
            >
              Jetzt reaktivieren
            </button>
          )}
        </div>
      )}

      {/* Task Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Segmented Switcher */}
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Aufgabenansicht wählen"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'kanban'}
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kanban-Board</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tabellenansicht</span>
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Aufgabe oder Person suchen..."
              aria-label="Aufgaben durchsuchen"
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALLE' | TaskPriority)}
            aria-label="Nach Priorität filtern"
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          >
            <option value="ALLE">Alle Prioritäten</option>
            <option value="KRITISCH">Priorität: Kritisch</option>
            <option value="HOCH">Priorität: Hoch</option>
            <option value="MITTEL">Priorität: Mittel</option>
            <option value="NIEDRIG">Priorität: Niedrig</option>
          </select>
        </div>

        {canModifyTasks && (
          <button
            type="button"
            onClick={() =>
              setTaskModalState({ open: true, mode: 'create', initialStatus: 'OFFEN' })
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Neue Aufgabe</span>
          </button>
        )}
      </div>

      {/* Kanban Board */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          {KANBAN_COLUMNS.map((column) => {
            const colTasks = filteredTasks.filter((t) => t.status === column.status);
            const isOver = dragOverColumn === column.status;

            return (
              <div
                key={column.status}
                onDragOver={(e) => {
                  if (!canModifyTasks) return;
                  e.preventDefault();
                  setDragOverColumn(column.status);
                }}
                onDragLeave={() => {
                  if (dragOverColumn === column.status) {
                    setDragOverColumn(null);
                  }
                }}
                onDrop={(e) => void handleDropOnColumn(e, column.status)}
                className={`bg-slate-100/80 border rounded-xl p-3.5 min-h-[340px] flex flex-col gap-3 transition-colors ${
                  isOver ? 'border-blue-500 bg-blue-50/40' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between px-1 py-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">{column.title}</h2>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {colTasks.length}
                    </span>
                  </div>
                  {canModifyTasks && (
                    <button
                      type="button"
                      onClick={() =>
                        setTaskModalState({
                          open: true,
                          mode: 'create',
                          initialStatus: column.status,
                        })
                      }
                      className="p-1 text-slate-500 hover:text-blue-700 rounded cursor-pointer"
                      title={`Aufgabe in "${column.title}" anlegen`}
                      aria-label={`Aufgabe in "${column.title}" anlegen`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {colTasks.length === 0 ? (
                  <div className="flex-1 border border-dashed border-slate-300 rounded-lg p-6 flex items-center justify-center text-center">
                    <p className="text-xs text-slate-500">
                      Keine Aufgaben in „{column.title}“
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((task) => {
                      const assignee = task.assigneeId ? usersById.get(task.assigneeId) : null;
                      const overdue = isTaskOverdue(task.dueDate, task.status);

                      return (
                        <article
                          key={task.id}
                          draggable={canModifyTasks}
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          className={`bg-white border border-slate-200 hover:border-slate-300 rounded-lg p-3.5 space-y-2.5 transition-colors ${
                            canModifyTasks ? 'cursor-grab active:cursor-grabbing' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            {renderPriorityText(task.priority)}
                            <span
                              className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                                overdue ? 'text-red-700 font-semibold' : 'text-slate-500'
                              }`}
                            >
                              <Calendar className="w-3 h-3" aria-hidden="true" />
                              {formatDateDe(task.dueDate)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setTaskModalState({ open: true, mode: 'edit', task })
                            }
                            className="block w-full text-left text-sm font-semibold text-slate-900 hover:text-blue-700 transition-colors leading-snug cursor-pointer"
                          >
                            {task.title}
                          </button>

                          {task.description && (
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="text-xs text-slate-600 truncate">
                              {assignee ? assignee.fullName : 'Nicht zugewiesen'}
                            </span>

                            {canModifyTasks ? (
                              <select
                                aria-label={`Status für ${task.title}`}
                                value={task.status}
                                onChange={(e) =>
                                  void onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                                }
                                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                              >
                                <option value="OFFEN">Offen</option>
                                <option value="IN_BEARBEITUNG">In Bearbeitung</option>
                                <option value="ERLEDIGT">Erledigt</option>
                              </select>
                            ) : (
                              <span className="text-xs text-slate-500 whitespace-nowrap">
                                {getTaskStatusLabel(task.status)}
                              </span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Keine Aufgaben für die aktuellen Filterkriterien vorhanden.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Aufgabe</th>
                    <th className="py-3 px-4 whitespace-nowrap">Priorität</th>
                    <th className="py-3 px-4 whitespace-nowrap">Zuständig</th>
                    <th className="py-3 px-4 whitespace-nowrap text-right">Fälligkeitsdatum</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 whitespace-nowrap text-right">Aktion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredTasks.map((task) => {
                    const assignee = task.assigneeId ? usersById.get(task.assigneeId) : null;
                    const overdue = isTaskOverdue(task.dueDate, task.status);

                    return (
                      <tr key={task.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 max-w-md">
                          <button
                            type="button"
                            onClick={() =>
                              setTaskModalState({ open: true, mode: 'edit', task })
                            }
                            className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                          >
                            {task.title}
                          </button>
                          {task.description && (
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {renderPriorityText(task.priority)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                          {assignee ? assignee.fullName : 'Nicht zugewiesen'}
                        </td>
                        <td
                          className={`py-3 px-4 whitespace-nowrap text-right tabular-nums text-xs ${
                            overdue ? 'text-red-700 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          {formatDateDe(task.dueDate)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {canModifyTasks ? (
                            <select
                              aria-label={`Status für ${task.title}`}
                              value={task.status}
                              onChange={(e) =>
                                void onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                              }
                              className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                            >
                              <option value="OFFEN">Offen</option>
                              <option value="IN_BEARBEITUNG">In Bearbeitung</option>
                              <option value="ERLEDIGT">Erledigt</option>
                            </select>
                          ) : (
                            <span className="text-xs text-slate-600">
                              {getTaskStatusLabel(task.status)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setTaskModalState({ open: true, mode: 'edit', task })
                            }
                            className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            {canModifyTasks ? 'Bearbeiten' : 'Ansehen'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {editProjectOpen && (
        <ProjectModal
          mode="edit"
          initialProject={project}
          assignableUsers={assignableTenantUsers}
          onClose={() => setEditProjectOpen(false)}
          onSubmitEdit={onUpdateProject}
        />
      )}

      {membersModalOpen && (
        <ProjectMembersModal
          project={project}
          availableUsers={assignableTenantUsers}
          onClose={() => setMembersModalOpen(false)}
          onSave={(memberIds) => onUpdateMembers(project.id, memberIds)}
        />
      )}

      {taskModalState.open && (
        <TaskModal
          mode={taskModalState.mode}
          projectId={project.id}
          initialTask={taskModalState.task}
          initialStatus={taskModalState.initialStatus}
          projectMembers={projectTeamUsers}
          canDelete={isProjectOwnerPm}
          readOnly={!canModifyTasks}
          onClose={() => setTaskModalState({ open: false, mode: 'create' })}
          onSubmitCreate={onCreateTask}
          onSubmitEdit={onUpdateTask}
          onDelete={onDeleteTask}
        />
      )}
    </div>
  );
}
