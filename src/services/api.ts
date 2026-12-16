import type {
  AuthSessionDto,
  LoginRequestDto,
  ProjectCreateRequestDto,
  ProjectDto,
  ProjectProgressSummary,
  ProjectUpdateRequestDto,
  Role,
  TaskCreateRequestDto,
  TaskDto,
  TaskStatus,
  TaskUpdateRequestDto,
  TenantDto,
  UserCreateRequestDto,
  UserDto,
  UserUpdateRequestDto,
} from '../types/dto';
import { createSeedData, type SeedDatabaseState, type StoredUserRecord } from './seedData';

const STORAGE_DB_KEY = 'it_projecthub_db_v1';
const STORAGE_SESSION_KEY = 'it_projecthub_session_v1';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface StoredSessionPayload {
  token: string;
  userId: string;
}

function readDatabase(): SeedDatabaseState {
  const raw = localStorage.getItem(STORAGE_DB_KEY);
  if (!raw) {
    const initial = createSeedData();
    writeDatabase(initial);
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as SeedDatabaseState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.projects)) {
      const fallback = createSeedData();
      writeDatabase(fallback);
      return fallback;
    }
    return parsed;
  } catch {
    const fallback = createSeedData();
    writeDatabase(fallback);
    return fallback;
  }
}

function writeDatabase(db: SeedDatabaseState): void {
  localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(db));
}

function toUserDto(record: StoredUserRecord): UserDto {
  const { password: _removed, ...dto } = record;
  return dto;
}

function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-4);
  return `${prefix}-${ts}${random}`;
}

function getAuthenticatedRecord(db: SeedDatabaseState): StoredUserRecord {
  const rawSession = localStorage.getItem(STORAGE_SESSION_KEY);
  if (!rawSession) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Nicht angemeldet. Bitte melden Sie sich an.');
  }
  let payload: StoredSessionPayload;
  try {
    payload = JSON.parse(rawSession) as StoredSessionPayload;
  } catch {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    throw new ApiError(401, 'INVALID_SESSION', 'Sitzung ungültig. Bitte erneut anmelden.');
  }

  const user = db.users.find((u) => u.id === payload.userId);
  if (!user) {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    throw new ApiError(401, 'USER_NOT_FOUND', 'Benutzerkonto nicht gefunden.');
  }
  if (!user.active) {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    throw new ApiError(
      403,
      'ACCOUNT_DEACTIVATED',
      'Ihr Benutzerkonto wurde deaktiviert. Bitte kontaktieren Sie die Administration.',
    );
  }
  return user;
}

function canViewProject(user: UserDto, project: ProjectDto): boolean {
  if (user.role === 'ADMIN') {
    return true;
  }
  if (project.tenantId !== user.tenantId) {
    return false;
  }
  if (user.role === 'PROJECT_MANAGER') {
    return project.managerId === user.id || project.memberIds.includes(user.id);
  }
  return project.memberIds.includes(user.id);
}

function canManageProject(user: UserDto, project: ProjectDto): boolean {
  return (
    user.role === 'PROJECT_MANAGER' &&
    project.tenantId === user.tenantId &&
    project.managerId === user.id
  );
}

function canModifyProjectTasks(user: UserDto, project: ProjectDto): boolean {
  if (project.tenantId !== user.tenantId) {
    return false;
  }
  if (user.role === 'PROJECT_MANAGER') {
    return project.managerId === user.id || project.memberIds.includes(user.id);
  }
  if (user.role === 'EMPLOYEE') {
    return project.memberIds.includes(user.id);
  }
  return false;
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Zentrale API-Service-Schicht (/src/services/api.ts)
 * Kapselt alle Datenzugriffe über typisierte JSON-DTOs und RBAC-Prüfungen.
 * Kann direkt durch fetch()-Aufrufe gegen ein Spring Boot REST-Backend ersetzt werden.
 */
export const apiService = {
  // ---------------------------------------------------------------------------
  // Authentifizierung (/api/v1/auth/*)
  // ---------------------------------------------------------------------------
  async login(request: LoginRequestDto): Promise<AuthSessionDto> {
    const db = readDatabase();
    const identifier = request.identifier.trim().toLowerCase();
    const password = request.password;

    if (!identifier || !password) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Bitte geben Sie E-Mail/Benutzername und Passwort ein.',
      );
    }

    const user = db.users.find(
      (u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier,
    );

    if (!user || user.password !== password) {
      throw new ApiError(
        401,
        'INVALID_CREDENTIALS',
        'Ungültige Anmeldedaten. Bitte prüfen Sie E-Mail/Benutzername und Passwort.',
      );
    }

    if (!user.active) {
      throw new ApiError(
        403,
        'ACCOUNT_DEACTIVATED',
        'Dieses Benutzerkonto ist deaktiviert. Bitte wenden Sie sich an Ihre Administration.',
      );
    }

    const tenant = db.tenants.find((t) => t.id === user.tenantId) ?? db.tenants[0];
    const token = `jwt-mock-${user.id}-${Date.now()}`;
    const sessionPayload: StoredSessionPayload = { token, userId: user.id };
    localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(sessionPayload));

    return {
      token,
      user: toUserDto(user),
      tenant,
    };
  },

  async loginDemo(role: Role): Promise<AuthSessionDto> {
    const db = readDatabase();
    const targetUser = db.users.find((u) => u.role === role && u.active);
    if (!targetUser) {
      throw new ApiError(
        404,
        'DEMO_USER_UNAVAILABLE',
        'Für diese Rolle ist aktuell kein aktives Demo-Konto verfügbar. Nutzen Sie "Daten zurücksetzen".',
      );
    }
    return this.login({ identifier: targetUser.email, password: targetUser.password });
  },

  async getCurrentSession(): Promise<AuthSessionDto | null> {
    const rawSession = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!rawSession) {
      return null;
    }
    const db = readDatabase();
    try {
      const payload = JSON.parse(rawSession) as StoredSessionPayload;
      const user = getAuthenticatedRecord(db);
      const tenant = db.tenants.find((t) => t.id === user.tenantId) ?? db.tenants[0];
      return {
        token: payload.token,
        user: toUserDto(user),
        tenant,
      };
    } catch {
      localStorage.removeItem(STORAGE_SESSION_KEY);
      return null;
    }
  },

  async logout(): Promise<void> {
    localStorage.removeItem(STORAGE_SESSION_KEY);
  },

  // ---------------------------------------------------------------------------
  // Mandanten (/api/v1/tenants)
  // ---------------------------------------------------------------------------
  async getTenants(): Promise<TenantDto[]> {
    const db = readDatabase();
    const user = getAuthenticatedRecord(db);
    if (user.role === 'ADMIN') {
      return [...db.tenants];
    }
    return db.tenants.filter((t) => t.id === user.tenantId);
  },

  // ---------------------------------------------------------------------------
  // Projekte (/api/v1/projects)
  // ---------------------------------------------------------------------------
  async getProjects(): Promise<ProjectDto[]> {
    const db = readDatabase();
    const user = getAuthenticatedRecord(db);
    const userDto = toUserDto(user);
    return db.projects
      .filter((p) => canViewProject(userDto, p))
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === 'AKTIV' ? -1 : 1;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  },

  async getProjectById(projectId: string): Promise<ProjectDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Das angeforderte Projekt existiert nicht.');
    }
    if (!canViewProject(user, project)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Zugriff verweigert: Sie sind diesem Projekt nicht zugeordnet.',
      );
    }
    return { ...project };
  },

  async createProject(dto: ProjectCreateRequestDto): Promise<ProjectDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));

    if (user.role !== 'PROJECT_MANAGER') {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur Projektleiter:innen dürfen neue Projekte anlegen.',
      );
    }

    if (!dto.title.trim() || !dto.customerName.trim()) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Projekttitel und Kundenname sind Pflichtfelder.',
      );
    }

    const validMemberIds = dto.memberIds.filter((memberId) =>
      db.users.some((u) => u.id === memberId && u.tenantId === user.tenantId && u.active),
    );

    const now = new Date().toISOString();
    const newProject: ProjectDto = {
      id: generateId('prj'),
      tenantId: user.tenantId,
      title: dto.title.trim(),
      description: dto.description.trim(),
      customerName: dto.customerName.trim(),
      status: 'AKTIV',
      managerId: user.id,
      memberIds: Array.from(new Set(validMemberIds)),
      startDate: dto.startDate || now.slice(0, 10),
      targetDate: dto.targetDate || now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
    };

    db.projects.unshift(newProject);
    writeDatabase(db);
    return { ...newProject };
  },

  async updateProject(projectId: string, dto: ProjectUpdateRequestDto): Promise<ProjectDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const index = db.projects.findIndex((p) => p.id === projectId);
    if (index === -1) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Projekt wurde nicht gefunden.');
    }
    const existing = db.projects[index];

    if (!canManageProject(user, existing)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur die zuständige Projektleitung darf dieses Projekt bearbeiten.',
      );
    }

    if (!dto.title.trim() || !dto.customerName.trim()) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Projekttitel und Kundenname dürfen nicht leer sein.',
      );
    }

    const validMemberIds = dto.memberIds.filter((memberId) =>
      db.users.some((u) => u.id === memberId && u.tenantId === existing.tenantId),
    );

    const updated: ProjectDto = {
      ...existing,
      title: dto.title.trim(),
      description: dto.description.trim(),
      customerName: dto.customerName.trim(),
      status: dto.status,
      memberIds: Array.from(new Set(validMemberIds)),
      startDate: dto.startDate,
      targetDate: dto.targetDate,
      updatedAt: new Date().toISOString(),
    };

    db.projects[index] = updated;
    writeDatabase(db);
    return { ...updated };
  },

  async setProjectArchiveStatus(
    projectId: string,
    status: 'AKTIV' | 'ARCHIVIERT',
  ): Promise<ProjectDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const index = db.projects.findIndex((p) => p.id === projectId);
    if (index === -1) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Projekt wurde nicht gefunden.');
    }
    const existing = db.projects[index];

    if (!canManageProject(user, existing)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur die zuständige Projektleitung darf den Projektstatus ändern.',
      );
    }

    const updated: ProjectDto = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    db.projects[index] = updated;
    writeDatabase(db);
    return { ...updated };
  },

  async updateProjectMembers(projectId: string, memberIds: string[]): Promise<ProjectDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const index = db.projects.findIndex((p) => p.id === projectId);
    if (index === -1) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Projekt wurde nicht gefunden.');
    }
    const existing = db.projects[index];

    if (!canManageProject(user, existing)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur die zuständige Projektleitung darf Teammitglieder zuweisen.',
      );
    }

    const validIds = Array.from(
      new Set(
        memberIds.filter((id) =>
          db.users.some((u) => u.id === id && u.tenantId === existing.tenantId && u.active),
        ),
      ),
    );

    const updated: ProjectDto = {
      ...existing,
      memberIds: validIds,
      updatedAt: new Date().toISOString(),
    };
    db.projects[index] = updated;
    writeDatabase(db);
    return { ...updated };
  },

  // ---------------------------------------------------------------------------
  // Aufgaben (/api/v1/tasks)
  // ---------------------------------------------------------------------------
  async getAllAccessibleTasks(): Promise<TaskDto[]> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const visibleProjectIds = new Set(
      db.projects.filter((p) => canViewProject(user, p)).map((p) => p.id),
    );
    return db.tasks.filter((t) => visibleProjectIds.has(t.projectId));
  },

  async getTasksByProject(projectId: string): Promise<TaskDto[]> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Projekt wurde nicht gefunden.');
    }
    if (!canViewProject(user, project)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Zugriff verweigert: Keine Berechtigung für die Aufgaben dieses Projekts.',
      );
    }
    return db.tasks
      .filter((t) => t.projectId === projectId)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  },

  async createTask(dto: TaskCreateRequestDto): Promise<TaskDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const project = db.projects.find((p) => p.id === dto.projectId);

    if (!project) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Projekt wurde nicht gefunden.');
    }
    if (!canModifyProjectTasks(user, project)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Sie dürfen in diesem Projekt keine Aufgaben anlegen.',
      );
    }
    if (project.status === 'ARCHIVIERT') {
      throw new ApiError(
        409,
        'PROJECT_ARCHIVED',
        'In archivierten Projekten können keine neuen Aufgaben angelegt werden.',
      );
    }
    if (!dto.title.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Der Aufgabentitel ist ein Pflichtfeld.');
    }
    if (!dto.dueDate) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Bitte geben Sie ein Fälligkeitsdatum an.');
    }

    const now = new Date().toISOString();
    const newTask: TaskDto = {
      id: generateId('tsk'),
      tenantId: project.tenantId,
      projectId: project.id,
      title: dto.title.trim(),
      description: dto.description.trim(),
      priority: dto.priority,
      status: dto.status,
      dueDate: dto.dueDate,
      assigneeId: dto.assigneeId || null,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
    };

    db.tasks.unshift(newTask);
    writeDatabase(db);
    return { ...newTask };
  },

  async updateTask(taskId: string, dto: TaskUpdateRequestDto): Promise<TaskDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const index = db.tasks.findIndex((t) => t.id === taskId);
    if (index === -1) {
      throw new ApiError(404, 'TASK_NOT_FOUND', 'Aufgabe wurde nicht gefunden.');
    }
    const existing = db.tasks[index];
    const project = db.projects.find((p) => p.id === existing.projectId);
    if (!project) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Zugehöriges Projekt nicht gefunden.');
    }

    if (!canModifyProjectTasks(user, project)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Sie dürfen diese Aufgabe nicht bearbeiten.',
      );
    }
    if (project.status === 'ARCHIVIERT') {
      throw new ApiError(
        409,
        'PROJECT_ARCHIVED',
        'Aufgaben in archivierten Projekten sind schreibgeschützt.',
      );
    }
    if (!dto.title.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Der Aufgabentitel darf nicht leer sein.');
    }
    if (!dto.dueDate) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Bitte geben Sie ein Fälligkeitsdatum an.');
    }

    const updated: TaskDto = {
      ...existing,
      title: dto.title.trim(),
      description: dto.description.trim(),
      priority: dto.priority,
      status: dto.status,
      dueDate: dto.dueDate,
      assigneeId: dto.assigneeId || null,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[index] = updated;
    writeDatabase(db);
    return { ...updated };
  },

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<TaskDto> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const index = db.tasks.findIndex((t) => t.id === taskId);
    if (index === -1) {
      throw new ApiError(404, 'TASK_NOT_FOUND', 'Aufgabe wurde nicht gefunden.');
    }
    const existing = db.tasks[index];
    const project = db.projects.find((p) => p.id === existing.projectId);
    if (!project) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Zugehöriges Projekt nicht gefunden.');
    }

    if (!canModifyProjectTasks(user, project)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Sie dürfen den Status dieser Aufgabe nicht ändern.',
      );
    }
    if (project.status === 'ARCHIVIERT') {
      throw new ApiError(
        409,
        'PROJECT_ARCHIVED',
        'Statusänderungen sind in archivierten Projekten nicht möglich.',
      );
    }

    const updated: TaskDto = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[index] = updated;
    writeDatabase(db);
    return { ...updated };
  },

  async deleteTask(taskId: string): Promise<void> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    const index = db.tasks.findIndex((t) => t.id === taskId);
    if (index === -1) {
      throw new ApiError(404, 'TASK_NOT_FOUND', 'Aufgabe wurde nicht gefunden.');
    }
    const existing = db.tasks[index];
    const project = db.projects.find((p) => p.id === existing.projectId);
    if (!project) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Zugehöriges Projekt nicht gefunden.');
    }

    if (!canManageProject(user, project)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur die zuständige Projektleitung darf Aufgaben löschen.',
      );
    }
    if (project.status === 'ARCHIVIERT') {
      throw new ApiError(
        409,
        'PROJECT_ARCHIVED',
        'Aufgaben in archivierten Projekten können nicht gelöscht werden.',
      );
    }

    db.tasks.splice(index, 1);
    writeDatabase(db);
  },

  // ---------------------------------------------------------------------------
  // Benutzer- & Rollenverwaltung (/api/v1/users)
  // ---------------------------------------------------------------------------
  async getUsers(): Promise<UserDto[]> {
    const db = readDatabase();
    const user = toUserDto(getAuthenticatedRecord(db));
    if (user.role === 'ADMIN') {
      return db.users.map(toUserDto);
    }
    return db.users.filter((u) => u.tenantId === user.tenantId).map(toUserDto);
  },

  async createUser(dto: UserCreateRequestDto): Promise<UserDto> {
    const db = readDatabase();
    const currentUser = toUserDto(getAuthenticatedRecord(db));

    if (currentUser.role !== 'ADMIN') {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur Administrator:innen dürfen Benutzerkonten anlegen.',
      );
    }

    if (!dto.fullName.trim() || !dto.email.trim() || !dto.username.trim() || !dto.password) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Name, E-Mail, Benutzername und Initialpasswort sind Pflichtfelder.',
      );
    }
    if (!validateEmail(dto.email)) {
      throw new ApiError(400, 'INVALID_EMAIL', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.');
    }
    if (dto.password.length < 6) {
      throw new ApiError(
        400,
        'WEAK_PASSWORD',
        'Das Passwort muss mindestens 6 Zeichen umfassen.',
      );
    }

    const emailLower = dto.email.trim().toLowerCase();
    const usernameLower = dto.username.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
      throw new ApiError(
        409,
        'EMAIL_EXISTS',
        'Ein Konto mit dieser E-Mail-Adresse existiert bereits.',
      );
    }
    if (db.users.some((u) => u.username.toLowerCase() === usernameLower)) {
      throw new ApiError(
        409,
        'USERNAME_EXISTS',
        'Dieser Benutzername ist bereits vergeben.',
      );
    }

    const tenantExists = db.tenants.some((t) => t.id === dto.tenantId);
    if (!tenantExists) {
      throw new ApiError(400, 'INVALID_TENANT', 'Der ausgewählte Mandant existiert nicht.');
    }

    const newRecord: StoredUserRecord = {
      id: generateId('usr'),
      tenantId: dto.tenantId,
      fullName: dto.fullName.trim(),
      email: emailLower,
      username: usernameLower,
      password: dto.password,
      role: dto.role,
      jobTitle: dto.jobTitle.trim() || 'IT-Consultant',
      active: dto.active,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newRecord);
    writeDatabase(db);
    return toUserDto(newRecord);
  },

  async updateUser(userId: string, dto: UserUpdateRequestDto): Promise<UserDto> {
    const db = readDatabase();
    const currentUser = toUserDto(getAuthenticatedRecord(db));

    if (currentUser.role !== 'ADMIN') {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur Administrator:innen dürfen Benutzerkonten bearbeiten.',
      );
    }

    const index = db.users.findIndex((u) => u.id === userId);
    if (index === -1) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'Benutzerkonto wurde nicht gefunden.');
    }

    if (userId === currentUser.id && !dto.active) {
      throw new ApiError(
        400,
        'SELF_DEACTIVATION',
        'Sie können Ihr eigenes aktives Administrationskonto nicht deaktivieren.',
      );
    }
    if (userId === currentUser.id && dto.role !== 'ADMIN') {
      throw new ApiError(
        400,
        'SELF_ROLE_DEMOTION',
        'Sie können sich selbst nicht die Administrator-Rolle entziehen.',
      );
    }

    if (!dto.fullName.trim() || !dto.email.trim() || !dto.username.trim()) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Name, E-Mail und Benutzername sind Pflichtfelder.',
      );
    }
    if (!validateEmail(dto.email)) {
      throw new ApiError(400, 'INVALID_EMAIL', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.');
    }

    const emailLower = dto.email.trim().toLowerCase();
    const usernameLower = dto.username.trim().toLowerCase();
    if (db.users.some((u) => u.id !== userId && u.email.toLowerCase() === emailLower)) {
      throw new ApiError(
        409,
        'EMAIL_EXISTS',
        'Diese E-Mail-Adresse wird bereits von einem anderen Konto verwendet.',
      );
    }
    if (db.users.some((u) => u.id !== userId && u.username.toLowerCase() === usernameLower)) {
      throw new ApiError(
        409,
        'USERNAME_EXISTS',
        'Dieser Benutzername ist bereits vergeben.',
      );
    }

    const existing = db.users[index];
    const updated: StoredUserRecord = {
      ...existing,
      tenantId: dto.tenantId,
      fullName: dto.fullName.trim(),
      email: emailLower,
      username: usernameLower,
      role: dto.role,
      jobTitle: dto.jobTitle.trim() || existing.jobTitle,
      active: dto.active,
    };

    db.users[index] = updated;
    writeDatabase(db);
    return toUserDto(updated);
  },

  async toggleUserActive(userId: string): Promise<UserDto> {
    const db = readDatabase();
    const currentUser = toUserDto(getAuthenticatedRecord(db));

    if (currentUser.role !== 'ADMIN') {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Fehlende Berechtigung: Nur Administrator:innen dürfen Konten aktivieren oder deaktivieren.',
      );
    }

    const index = db.users.findIndex((u) => u.id === userId);
    if (index === -1) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'Benutzerkonto wurde nicht gefunden.');
    }
    if (userId === currentUser.id) {
      throw new ApiError(
        400,
        'SELF_DEACTIVATION',
        'Sie können Ihr eigenes Administrationskonto nicht deaktivieren.',
      );
    }

    const updated: StoredUserRecord = {
      ...db.users[index],
      active: !db.users[index].active,
    };
    db.users[index] = updated;
    writeDatabase(db);
    return toUserDto(updated);
  },

  // ---------------------------------------------------------------------------
  // System / Demo-Reset
  // ---------------------------------------------------------------------------
  async resetDemoData(): Promise<AuthSessionDto | null> {
    const currentSession = await this.getCurrentSession();
    const freshDb = createSeedData();
    writeDatabase(freshDb);

    if (!currentSession) {
      return null;
    }

    // Re-bind session if the user exists in seed data, otherwise fall back to matching role
    const seedUser =
      freshDb.users.find((u) => u.id === currentSession.user.id) ??
      freshDb.users.find((u) => u.role === currentSession.user.role) ??
      freshDb.users[0];

    const tenant = freshDb.tenants.find((t) => t.id === seedUser.tenantId) ?? freshDb.tenants[0];
    const token = `jwt-mock-${seedUser.id}-${Date.now()}`;
    localStorage.setItem(
      STORAGE_SESSION_KEY,
      JSON.stringify({ token, userId: seedUser.id } satisfies StoredSessionPayload),
    );

    return {
      token,
      user: toUserDto(seedUser),
      tenant,
    };
  },
};

export function calculateProjectProgress(tasks: TaskDto[]): ProjectProgressSummary {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'ERLEDIGT').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_BEARBEITUNG').length;
  const openTasks = tasks.filter((t) => t.status === 'OFFEN').length;
  const completionRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    openTasks,
    completionRate,
  };
}
