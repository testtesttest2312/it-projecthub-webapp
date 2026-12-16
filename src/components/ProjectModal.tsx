import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  ProjectCreateRequestDto,
  ProjectDto,
  ProjectStatus,
  ProjectUpdateRequestDto,
  UserDto,
} from '../types/dto';
import { getRoleLabel } from '../utils/labels';

interface ProjectModalProps {
  mode: 'create' | 'edit';
  initialProject?: ProjectDto;
  assignableUsers: UserDto[];
  onClose: () => void;
  onSubmitCreate?: (dto: ProjectCreateRequestDto) => Promise<void>;
  onSubmitEdit?: (projectId: string, dto: ProjectUpdateRequestDto) => Promise<void>;
}

export function ProjectModal({
  mode,
  initialProject,
  assignableUsers,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
}: ProjectModalProps) {
  const [title, setTitle] = useState(initialProject?.title ?? '');
  const [customerName, setCustomerName] = useState(initialProject?.customerName ?? '');
  const [description, setDescription] = useState(initialProject?.description ?? '');
  const [startDate, setStartDate] = useState(
    initialProject?.startDate ?? new Date().toISOString().slice(0, 10),
  );
  const [targetDate, setTargetDate] = useState(
    initialProject?.targetDate ??
      new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [status, setStatus] = useState<ProjectStatus>(initialProject?.status ?? 'AKTIV');
  const [memberIds, setMemberIds] = useState<string[]>(initialProject?.memberIds ?? []);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleMember = (userId: string) => {
    setMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Bitte geben Sie einen Projekttitel ein.');
      return;
    }
    if (!customerName.trim()) {
      setError('Bitte geben Sie den Kundennamen ein.');
      return;
    }
    if (startDate && targetDate && targetDate < startDate) {
      setError('Das Zieldatum darf nicht vor dem Startdatum liegen.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create' && onSubmitCreate) {
        await onSubmitCreate({
          title: title.trim(),
          customerName: customerName.trim(),
          description: description.trim(),
          startDate,
          targetDate,
          memberIds,
        });
      } else if (mode === 'edit' && initialProject && onSubmitEdit) {
        await onSubmitEdit(initialProject.id, {
          title: title.trim(),
          customerName: customerName.trim(),
          description: description.trim(),
          status,
          startDate,
          targetDate,
          memberIds,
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
      aria-labelledby="project-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="project-modal-title" className="text-lg font-semibold text-slate-900">
            {mode === 'create' ? 'Neues Kundenprojekt anlegen' : 'Projekt bearbeiten'}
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
            <label htmlFor="prj-title" className="block text-sm font-medium text-slate-700 mb-1">
              Projekttitel *
            </label>
            <input
              id="prj-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. Kubernetes-Plattform Migration"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prj-customer"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Kunde *
              </label>
              <input
                id="prj-customer"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="z. B. Musterwerk GmbH"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            {mode === 'edit' && (
              <div>
                <label
                  htmlFor="prj-status"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Projektstatus
                </label>
                <select
                  id="prj-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                >
                  <option value="AKTIV">Aktiv</option>
                  <option value="ARCHIVIERT">Archiviert</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="prj-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Projektbeschreibung
            </label>
            <textarea
              id="prj-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Projektumfang, Zielarchitektur und fachliche Meilensteine..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prj-start" className="block text-sm font-medium text-slate-700 mb-1">
                Startdatum
              </label>
              <input
                id="prj-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
            <div>
              <label htmlFor="prj-target" className="block text-sm font-medium text-slate-700 mb-1">
                Zieldatum
              </label>
              <input
                id="prj-target"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">
              Teammitglieder zuordnen ({memberIds.length} ausgewählt)
            </span>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-44 overflow-y-auto">
              {assignableUsers.length === 0 ? (
                <p className="p-3 text-xs text-slate-500">
                  Keine aktiven Mitarbeitenden im Mandanten verfügbar.
                </p>
              ) : (
                assignableUsers.map((person) => {
                  const checked = memberIds.includes(person.id);
                  return (
                    <label
                      key={person.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMember(person.id)}
                          className="w-4 h-4 text-blue-700 rounded border-slate-300 focus:ring-blue-700"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {person.fullName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{person.jobTitle}</p>
                        </div>
                      </div>
                      <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                        {getRoleLabel(person.role)}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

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
                ? 'Wird gespeichert…'
                : mode === 'create'
                  ? 'Projekt anlegen'
                  : 'Änderungen speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
