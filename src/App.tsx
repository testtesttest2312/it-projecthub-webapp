import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { DashboardView } from './components/DashboardView';
import { LayoutShell, type AppView } from './components/LayoutShell';
import { LoginPage } from './components/LoginPage';
import { ProjectDetailView } from './components/ProjectDetailView';
import { UserManagementView } from './components/UserManagementView';
import { ApiError, apiService } from './services/api';
import type {
  ProjectCreateRequestDto,
  ProjectDto,
  ProjectUpdateRequestDto,
  TaskCreateRequestDto,
  TaskDto,
  TaskStatus,
  TaskUpdateRequestDto,
  TenantDto,
  UserCreateRequestDto,
  UserDto,
  UserUpdateRequestDto,
} from './types/dto';

function WorkspaceApp() {
  const { session, isLoading } = useAuth();
  const { showToast } = useToast();

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    if (!session) return;
    setDataLoading(true);
    try {
      const [loadedProjects, loadedTasks, loadedUsers, loadedTenants] = await Promise.all([
        apiService.getProjects(),
        apiService.getAllAccessibleTasks(),
        apiService.getUsers(),
        apiService.getTenants(),
      ]);
      setProjects(loadedProjects);
      setTasks(loadedTasks);
      setUsers(loadedUsers);
      setTenants(loadedTenants);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Arbeitsbereich konnte nicht geladen werden.';
      showToast(message, 'error');
    } finally {
      setDataLoading(false);
    }
  }, [session, showToast]);

  useEffect(() => {
    if (session) {
      setActiveView('dashboard');
      setSelectedProjectId(null);
      void loadWorkspaceData();
    } else {
      setProjects([]);
      setTasks([]);
      setUsers([]);
      setTenants([]);
    }
  }, [session, loadWorkspaceData]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const selectedProjectTasks = useMemo(
    () =>
      selectedProject
        ? tasks
            .filter((t) => t.projectId === selectedProject.id)
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        : [],
    [tasks, selectedProject],
  );

  const handleApiError = (err: unknown, fallback: string): never => {
    const message = err instanceof ApiError ? err.message : fallback;
    showToast(message, 'error');
    throw err;
  };

  // Project actions
  const handleCreateProject = async (dto: ProjectCreateRequestDto) => {
    try {
      const created = await apiService.createProject(dto);
      setProjects((prev) => [created, ...prev]);
      showToast(`Projekt „${created.title}“ wurde angelegt.`, 'success');
    } catch (err) {
      handleApiError(err, 'Projekt konnte nicht angelegt werden.');
    }
  };

  const handleUpdateProject = async (projectId: string, dto: ProjectUpdateRequestDto) => {
    try {
      const updated = await apiService.updateProject(projectId, dto);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      showToast('Projektdaten wurden aktualisiert.', 'success');
    } catch (err) {
      handleApiError(err, 'Projekt konnte nicht aktualisiert werden.');
    }
  };

  const handleToggleArchive = async (projectId: string, nextStatus: 'AKTIV' | 'ARCHIVIERT') => {
    try {
      const updated = await apiService.setProjectArchiveStatus(projectId, nextStatus);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      showToast(
        nextStatus === 'ARCHIVIERT'
          ? `Projekt „${updated.title}“ wurde archiviert.`
          : `Projekt „${updated.title}“ wurde reaktiviert.`,
        'info',
      );
    } catch (err) {
      handleApiError(err, 'Projektstatus konnte nicht geändert werden.');
    }
  };

  const handleUpdateMembers = async (projectId: string, memberIds: string[]) => {
    try {
      const updated = await apiService.updateProjectMembers(projectId, memberIds);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      showToast('Teamzuordnung wurde gespeichert.', 'success');
    } catch (err) {
      handleApiError(err, 'Teamzuordnung konnte nicht gespeichert werden.');
    }
  };

  // Task actions
  const handleCreateTask = async (dto: TaskCreateRequestDto) => {
    try {
      const created = await apiService.createTask(dto);
      setTasks((prev) => [created, ...prev]);
      showToast(`Aufgabe „${created.title}“ erstellt.`, 'success');
    } catch (err) {
      handleApiError(err, 'Aufgabe konnte nicht erstellt werden.');
    }
  };

  const handleUpdateTask = async (taskId: string, dto: TaskUpdateRequestDto) => {
    try {
      const updated = await apiService.updateTask(taskId, dto);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast('Aufgabe wurde aktualisiert.', 'success');
    } catch (err) {
      handleApiError(err, 'Aufgabe konnte nicht aktualisiert werden.');
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: TaskStatus) => {
    try {
      const updated = await apiService.updateTaskStatus(taskId, status);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast('Aufgabenstatus aktualisiert.', 'success');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Status konnte nicht geändert werden.';
      showToast(message, 'error');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await apiService.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast('Aufgabe wurde gelöscht.', 'info');
    } catch (err) {
      handleApiError(err, 'Aufgabe konnte nicht gelöscht werden.');
    }
  };

  // User actions (ADMIN)
  const handleCreateUser = async (dto: UserCreateRequestDto) => {
    try {
      const created = await apiService.createUser(dto);
      setUsers((prev) => [...prev, created]);
      showToast(`Benutzerkonto für ${created.fullName} angelegt.`, 'success');
    } catch (err) {
      handleApiError(err, 'Benutzerkonto konnte nicht angelegt werden.');
    }
  };

  const handleUpdateUser = async (userId: string, dto: UserUpdateRequestDto) => {
    try {
      const updated = await apiService.updateUser(userId, dto);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      showToast(`Benutzerkonto „${updated.fullName}“ aktualisiert.`, 'success');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Benutzerkonto konnte nicht aktualisiert werden.';
      showToast(message, 'error');
      throw err;
    }
  };

  const handleToggleUserActive = async (userId: string) => {
    try {
      const updated = await apiService.toggleUserActive(userId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      showToast(
        updated.active
          ? `Konto von ${updated.fullName} wurde aktiviert.`
          : `Konto von ${updated.fullName} wurde deaktiviert.`,
        'info',
      );
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Kontostatus konnte nicht geändert werden.';
      showToast(message, 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-600">IT-ProjectHub wird geladen…</p>
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  const breadcrumbs =
    activeView === 'users'
      ? [
          { label: 'IT-ProjectHub', onClick: () => setActiveView('dashboard') },
          { label: 'Benutzerverwaltung' },
        ]
      : activeView === 'project-detail' && selectedProject
        ? [
            {
              label: 'Projektübersicht',
              onClick: () => {
                setSelectedProjectId(null);
                setActiveView('dashboard');
              },
            },
            { label: selectedProject.title },
          ]
        : [{ label: 'Projektübersicht' }];

  return (
    <LayoutShell
      activeView={activeView}
      breadcrumbs={breadcrumbs}
      onNavigate={(view) => {
        if (view === 'users' && session.user.role !== 'ADMIN') {
          showToast(
            'Fehlende Berechtigung: Nur Administrator:innen haben Zugriff auf die Benutzerverwaltung.',
            'error',
          );
          return;
        }
        setSelectedProjectId(null);
        setActiveView(view);
      }}
      onDataReset={() => {
        setSelectedProjectId(null);
        setActiveView('dashboard');
        void loadWorkspaceData();
      }}
    >
      {dataLoading && projects.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-56 bg-white border border-slate-200 rounded-xl p-5"
            />
          ))}
        </div>
      ) : activeView === 'users' && session.user.role === 'ADMIN' ? (
        <UserManagementView
          currentUser={session.user}
          users={users}
          tenants={tenants}
          onCreateUser={handleCreateUser}
          onUpdateUser={handleUpdateUser}
          onToggleUserActive={handleToggleUserActive}
        />
      ) : activeView === 'project-detail' && selectedProject ? (
        <ProjectDetailView
          currentUser={session.user}
          project={selectedProject}
          tasks={selectedProjectTasks}
          users={users}
          tenant={tenants.find((t) => t.id === selectedProject.tenantId)}
          onBack={() => {
            setSelectedProjectId(null);
            setActiveView('dashboard');
          }}
          onUpdateProject={handleUpdateProject}
          onToggleArchive={handleToggleArchive}
          onUpdateMembers={handleUpdateMembers}
          onCreateTask={handleCreateTask}
          onUpdateTask={handleUpdateTask}
          onUpdateTaskStatus={handleUpdateTaskStatus}
          onDeleteTask={handleDeleteTask}
        />
      ) : (
        <DashboardView
          currentUser={session.user}
          projects={projects}
          tasks={tasks}
          users={users}
          tenants={tenants}
          onSelectProject={(projectId) => {
            setSelectedProjectId(projectId);
            setActiveView('project-detail');
          }}
          onCreateProject={handleCreateProject}
        />
      )}
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <WorkspaceApp />
      </AuthProvider>
    </ToastProvider>
  );
}
