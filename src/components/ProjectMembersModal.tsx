import { useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import type { ProjectDto, UserDto } from '../types/dto';
import { getInitials, getRoleLabel } from '../utils/labels';

interface ProjectMembersModalProps {
  project: ProjectDto;
  availableUsers: UserDto[];
  onClose: () => void;
  onSave: (memberIds: string[]) => Promise<void>;
}

export function ProjectMembersModal({
  project,
  availableUsers,
  onClose,
  onSave,
}: ProjectMembersModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(project.memberIds);
  const [query, setQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredUsers = availableUsers.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.jobTitle.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  const toggleUser = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSave(selectedIds);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="members-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="members-modal-title" className="text-lg font-semibold text-slate-900">
              Projektteam verwalten
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            aria-label="Dialog schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Mitarbeitende suchen..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {filteredUsers.map((person) => {
              const checked = selectedIds.includes(person.id);
              return (
                <label
                  key={person.id}
                  className="flex items-center justify-between gap-3 px-6 py-3 hover:bg-slate-50 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleUser(person.id)}
                      className="w-4 h-4 text-blue-700 rounded border-slate-300 focus:ring-blue-700"
                    />
                    <span className="w-8 h-8 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                      {getInitials(person.fullName)}
                    </span>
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
            })}
          </div>

          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
            <span className="text-xs text-slate-600 tabular-nums">
              {selectedIds.length} zugeordnet
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Speichert…' : 'Zuweisung speichern'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
