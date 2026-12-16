import { useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import type {
  TaskCreateRequestDto,
  TaskDto,
  TaskPriority,
  TaskStatus,
  TaskUpdateRequestDto,
  UserDto,
} from '../types/dto';

interface TaskModalProps {
  mode: 'create' | 'edit';
  projectId: string;
  initialTask?: TaskDto;
  initialStatus?: TaskStatus;
  projectMembers: UserDto[];
  canDelete: boolean;
  readOnly?: boolean;
  onClose: () => void;
  onSubmitCreate?: (dto: TaskCreateRequestDto) => Promise<void>;
  onSubmitEdit?: (taskId: string, dto: TaskUpdateRequestDto) => Promise<void>;
  onDelete?: (taskId: string) => Promise<void>;
}

export function TaskModal({
  mode,
  projectId,
  initialTask,
  initialStatus = 'OFFEN',
  projectMembers,
  canDelete,
  readOnly = false,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
  onDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'MITTEL');
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? initialStatus);
  const [dueDate, setDueDate] = useState(
    initialTask?.dueDate ?? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [assigneeId, setAssigneeId] = useState<string>(initialTask?.assigneeId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (readOnly) return;
    setError(null);

    if (!title.trim()) {
      setError('Bitte geben Sie einen Aufgabentitel ein.');
      return;
    }
    if (!dueDate) {
      setError('Bitte wählen Sie ein Fälligkeitsdatum.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create' && onSubmitCreate) {
        await onSubmitCreate({
          projectId,
          title: title.trim(),
          description: description.trim(),
          priority,
          status,
          dueDate,
          assigneeId: assigneeId || null,
        });
      } else if (mode === 'edit' && initialTask && onSubmitEdit) {
        await onSubmitEdit(initialTask.id, {
          title: title.trim(),
          description: description.trim(),
          priority,
          status,
          dueDate,
          assigneeId: assigneeId || null,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!initialTask || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSubmitting(true);
    try {
      await onDelete(initialTask.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Löschen fehlgeschlagen.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="task-modal-title" className="text-lg font-semibold text-slate-900">
            {readOnly
              ? 'Aufgabendetails'
              : mode === 'create'
                ? 'Neue Aufgabe erstellen'
                : 'Aufgabe bearbeiten'}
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
            <label htmlFor="tsk-title" className="block text-sm font-medium text-slate-700 mb-1">
              Aufgabentitel *
            </label>
            <input
              id="tsk-title"
              type="text"
              disabled={readOnly}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. OAuth2-Token-Validierung implementieren"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="tsk-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Beschreibung
            </label>
            <textarea
              id="tsk-desc"
              rows={3}
              disabled={readOnly}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Akzeptanzkriterien, technische Hinweise oder Abhängigkeiten..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tsk-priority" className="block text-sm font-medium text-slate-700 mb-1">
                Priorität
              </label>
              <select
                id="tsk-priority"
                disabled={readOnly}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                <option value="NIEDRIG">Niedrig</option>
                <option value="MITTEL">Mittel</option>
                <option value="HOCH">Hoch</option>
                <option value="KRITISCH">Kritisch</option>
              </select>
            </div>

            <div>
              <label htmlFor="tsk-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="tsk-status"
                disabled={readOnly}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                <option value="OFFEN">Offen</option>
                <option value="IN_BEARBEITUNG">In Bearbeitung</option>
                <option value="ERLEDIGT">Erledigt</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tsk-due" className="block text-sm font-medium text-slate-700 mb-1">
                Fälligkeitsdatum *
              </label>
              <input
                id="tsk-due"
                type="date"
                disabled={readOnly}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="tsk-assignee" className="block text-sm font-medium text-slate-700 mb-1">
                Zuständige:r Mitarbeitende:r
              </label>
              <select
                id="tsk-assignee"
                disabled={readOnly}
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                <option value="">Nicht zugewiesen</option>
                {projectMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
            <div>
              {mode === 'edit' && canDelete && !readOnly && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDeleteClick()}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    confirmDelete
                      ? 'bg-red-700 text-white hover:bg-red-800'
                      : 'text-red-700 hover:bg-red-50'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{confirmDelete ? 'Wirklich löschen?' : 'Aufgabe löschen'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {readOnly ? 'Schließen' : 'Abbrechen'}
              </button>
              {!readOnly && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Speichert…'
                    : mode === 'create'
                      ? 'Aufgabe erstellen'
                      : 'Speichern'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
