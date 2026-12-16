import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Lock,
  Mail,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import type { Role } from '../types/dto';

interface DemoAccountOption {
  role: Role;
  title: string;
  person: string;
  email: string;
  scopeNote: string;
}

const DEMO_ACCOUNTS: DemoAccountOption[] = [
  {
    role: 'ADMIN',
    title: 'Administrator:in',
    person: 'Dr. Stefan Weber',
    email: 'admin@it-projecthub.de',
    scopeNote: 'Benutzer- & Rollenverwaltung, Mandantenzuordnung, Einsicht in alle Projekte',
  },
  {
    role: 'PROJECT_MANAGER',
    title: 'Projektleiter:in',
    person: 'Katrin Hoffmann',
    email: 'k.hoffmann@it-projecthub.de',
    scopeNote: 'Projekte anlegen, bearbeiten, archivieren, Team zuweisen & Aufgaben steuern',
  },
  {
    role: 'EMPLOYEE',
    title: 'Mitarbeitende',
    person: 'Lena Fischer',
    email: 'l.fischer@it-projecthub.de',
    scopeNote: 'Zugewiesene Projekte einsehen, Aufgaben anlegen und Kanban-Status wechseln',
  },
];

export function LoginPage() {
  const { login, loginDemo, resetDemoData } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!identifier.trim()) {
      setError('Bitte geben Sie Ihre E-Mail-Adresse oder Ihren Benutzernamen ein.');
      return;
    }
    if (!password) {
      setError('Bitte geben Sie Ihr Passwort ein.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Die Anmeldung ist fehlgeschlagen. Bitte versuchen Sie es erneut.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-7 h-7 rounded-md bg-blue-700 text-white flex items-center justify-center font-semibold text-xs tracking-tight">
              PH
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              IT-ProjectHub
            </span>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
            Mandantenfähiges Projekt- & Aufgabenmanagement
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Column: B2B Domain Overview */}
          <section className="lg:col-span-6 flex flex-col justify-center space-y-8 py-2">
            <div className="space-y-3">
              <p className="text-xs font-medium text-blue-700 tracking-wide">
                Nexum IT-Solutions · B2B Workspace
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
                Strukturierte Steuerung für Kundenprojekte und Entwicklungsteams.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Zentrale Projektübersicht, Kanban-Aufgabensteuerung und strikte Mandantentrennung
                mit rollenbasierter Zugriffskontrolle für Ihren IT-Dienstleistungsbetrieb.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Rollenbasierte Zugriffskontrolle (RBAC)
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Klare Trennung zwischen Administration, Projektleitung und Projektteam.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Building2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Mandantenfähige Architektur
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Jeder Datensatz führt eine eindeutige Mandanten-ID für saubere Datenisolation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Briefcase className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Kanban & Fortschrittstracking in Echtzeit
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Automatische Berechnung des Projektfortschritts anhand abgeschlossener Aufgaben.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Login Card + 1-Click Demo Access */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Anmeldung</h2>
              <p className="text-sm text-slate-500 mt-1">
                Melden Sie sich mit Ihren Zugangsdaten an oder testen Sie direkt eine Demo-Rolle.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-identifier"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    E-Mail oder Benutzername
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="z. B. k.hoffmann@it-projecthub.de"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Passwort
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Passwort eingeben (Demo: demo1234)"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <span>{submitting ? 'Anmeldung läuft…' : 'Anmelden'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </div>

            {/* 1-Click Demo Logins */}
            <div className="mt-7 pt-6 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  1-Klick-Demo-Login (Berechtigungstest)
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-400">Passwort: demo1234</span>
                  <button
                    type="button"
                    disabled={resettingDemo}
                    onClick={async () => {
                      setResettingDemo(true);
                      try {
                        await resetDemoData();
                      } finally {
                        setResettingDemo(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{resettingDemo ? 'Setzt zurück…' : 'Demo zurücksetzen'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.role}
                    type="button"
                    onClick={() => void loginDemo(demo.role)}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors flex items-center justify-between gap-3 cursor-pointer group focus-visible:outline-2 focus-visible:outline-blue-700"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-slate-900">{demo.title}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600 truncate">{demo.person}</span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{demo.scopeNote}</p>
                    </div>
                    <span className="text-xs font-medium text-blue-700 group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                      Testen →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>IT-ProjectHub · Projekt- und Aufgabenmanagement</span>
          <span>Spring-Boot-kompatible DTO-Service-Schicht</span>
        </div>
      </footer>
    </div>
  );
}
