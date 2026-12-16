import type { ProjectStatus, Role, TaskPriority, TaskStatus } from '../types/dto';

export function getRoleLabel(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrator:in';
    case 'PROJECT_MANAGER':
      return 'Projektleiter:in';
    case 'EMPLOYEE':
      return 'Mitarbeitende';
  }
}

export function getProjectStatusLabel(status: ProjectStatus): string {
  return status === 'AKTIV' ? 'Aktiv' : 'Archiviert';
}

export function getTaskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 'OFFEN':
      return 'Offen';
    case 'IN_BEARBEITUNG':
      return 'In Bearbeitung';
    case 'ERLEDIGT':
      return 'Erledigt';
  }
}

export function getTaskPriorityLabel(priority: TaskPriority): string {
  switch (priority) {
    case 'NIEDRIG':
      return 'Niedrig';
    case 'MITTEL':
      return 'Mittel';
    case 'HOCH':
      return 'Hoch';
    case 'KRITISCH':
      return 'Kritisch';
  }
}

export function getInitials(fullName: string): string {
  const cleaned = fullName.replace(/^(Dr\.|Prof\.)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatDateDe(isoDate: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (match) {
    return `${match[3]}.${match[2]}.${match[1]}`;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function isTaskOverdue(dueDate: string, status: TaskStatus): boolean {
  if (status === 'ERLEDIGT' || !dueDate) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}
