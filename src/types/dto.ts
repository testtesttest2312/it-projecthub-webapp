export type Role = 'ADMIN' | 'PROJECT_MANAGER' | 'EMPLOYEE';

export type ProjectStatus = 'AKTIV' | 'ARCHIVIERT';

export type TaskStatus = 'OFFEN' | 'IN_BEARBEITUNG' | 'ERLEDIGT';

export type TaskPriority = 'NIEDRIG' | 'MITTEL' | 'HOCH' | 'KRITISCH';

export interface TenantDto {
  id: string;
  name: string;
  domain: string;
  createdAt: string;
}

export interface UserDto {
  id: string;
  tenantId: string;
  fullName: string;
  email: string;
  username: string;
  role: Role;
  active: boolean;
  jobTitle: string;
  createdAt: string;
}

export interface LoginRequestDto {
  identifier: string;
  password: string;
}

export interface AuthSessionDto {
  token: string;
  user: UserDto;
  tenant: TenantDto;
}

export interface ProjectDto {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  customerName: string;
  status: ProjectStatus;
  managerId: string;
  memberIds: string[];
  startDate: string;
  targetDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCreateRequestDto {
  title: string;
  description: string;
  customerName: string;
  memberIds: string[];
  startDate: string;
  targetDate: string;
}

export interface ProjectUpdateRequestDto {
  title: string;
  description: string;
  customerName: string;
  status: ProjectStatus;
  memberIds: string[];
  startDate: string;
  targetDate: string;
}

export interface TaskDto {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskCreateRequestDto {
  projectId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assigneeId: string | null;
}

export interface TaskUpdateRequestDto {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assigneeId: string | null;
}

export interface UserCreateRequestDto {
  tenantId: string;
  fullName: string;
  email: string;
  username: string;
  password: string;
  role: Role;
  jobTitle: string;
  active: boolean;
}

export interface UserUpdateRequestDto {
  tenantId: string;
  fullName: string;
  email: string;
  username: string;
  role: Role;
  jobTitle: string;
  active: boolean;
}

export interface ProjectProgressSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  openTasks: number;
  completionRate: number;
}
