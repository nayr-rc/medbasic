import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarDays, Clock3, Download, Plus, Trash2, Upload } from 'lucide-react';
import type { AgendaCategory, AgendaItem } from '../types';
import { AGENDA_REMINDER_LABELS } from '../lib/agenda';
import {
  buildAgendaIcs,
  buildAgendaIcsFilename,
  MAX_AGENDA_ICS_BYTES,
  mergeImportedAgendaItems,
  parseAgendaIcs,
  type AgendaIcsIgnored,
} from '../lib/agendaIcs';
import { downloadTextFile } from '../lib/download';
import { formatLocalDateTime } from '../lib/fsrs';
import { ModuleHeader } from '../components/ModuleHeader';

interface AgendaProps {
  items: AgendaItem[];
  setItems: React.Dispatch<React.SetStateAction<AgendaItem[]>>;
}

const CATEGORY_LABELS: Record<AgendaCategory, string> = {
  atividade: 'Atividade',
  prova: 'Prova',
  trabalho: 'Trabalho',
  outro: 'Outro',
};

const CATEGORY_DOT: Record<AgendaCategory, string> = {
  atividade: 'bg-accent',
  prova: 'bg-danger',
  trabalho: 'bg-warn',
  outro: 'bg-line-strong',
};

function defaultStartsAt(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return formatLocalDateTime(date).slice(0, 16);
}

function formatStartsAt(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function createAgendaId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `agenda-${crypto.randomUUID()}`;
  }
  return `agenda-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type ImportMessage = { kind: 'ok' | 'warn' | 'danger'; text: string };

function countIgnored(ignored: AgendaIcsIgnored): number {
  return ignored.invalid + ignored.recurring + ignored.cancelled;
}

function describeIgnored(ignored: AgendaIcsIgnored): string {
  const parts: string[] = [];
  if (ignored.invalid > 0) {
    parts.push(`${ignored.invalid} ${ignored.invalid === 1 ? 'inválido' : 'inválidos'}`);
  }
  if (ignored.recurring > 0) {
    parts.push(
      `${ignored.recurring} ${ignored.recurring === 1 ? 'recorrente' : 'recorrentes'} (não expandidos)`
    );
  }
  if (ignored.cancelled > 0) {
    parts.push(`${ignored.cancelled} ${ignored.cancelled === 1 ? 'cancelado' : 'cancelados'}`);
  }
  return parts.join(', ');
}

export function Agenda({ items, setItems }: AgendaProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AgendaCategory>('atividade');
  const [startsAt, setStartsAt] = useState(defaultStartsAt);
  const [details, setDetails] = useState('');
  const [showPast, setShowPast] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );
  const [permissionMessage, setPermissionMessage] = useState('');
  const [importMessage, setImportMessage] = useState<ImportMessage | null>(null);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const notificationsAvailable = typeof Notification !== 'undefined' && window.isSecureContext;

  const handleRequestPermission = async () => {
    if (!notificationsAvailable) {
      setPermissionMessage('Notificações não estão disponíveis neste navegador ou endereço.');
      return;
    }

    setPermissionMessage('');
    try {
      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== 'granted') {
        setPermissionMessage(
          nextPermission === 'denied'
            ? 'Permissão negada. Altere a permissão de notificações nas configurações do navegador.'
            : 'Permissão não concedida. Você pode ativá-la quando quiser.'
        );
      }
    } catch (error) {
      setPermissionMessage(
        error instanceof Error
          ? `Não foi possível solicitar permissão: ${error.message}`
          : 'Não foi possível solicitar permissão para notificações.'
      );
    }
  };

  const handleAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !startsAt) return;

    const item: AgendaItem = {
      id: createAgendaId(),
      title: trimmedTitle,
      category,
      startsAt,
      details: details.trim(),
      remindersSent: [],
    };
    setItems((current) => [...current, item]);
    setTitle('');
    setCategory('atividade');
    setStartsAt(defaultStartsAt());
    setDetails('');
    setShowPast(false);
  };

  const visibleItems = items
    .filter((item) => (showPast ? new Date(item.startsAt) < now : new Date(item.startsAt) >= now))
    .sort((a, b) => {
      const difference = new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
      return showPast ? -difference : difference;
    });

  const handleExportIcs = () => {
    if (items.length === 0) return;
    const ics = buildAgendaIcs(items);
    downloadTextFile(
      buildAgendaIcsFilename(),
      ics,
      'text/calendar;charset=utf-8'
    );
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_AGENDA_ICS_BYTES) {
      setImportMessage({
        kind: 'danger',
        text: 'O arquivo .ics ultrapassa o limite de 2 MB.',
      });
      return;
    }
    setImporting(true);
    setImportMessage(null);
    try {
      const text = await file.text();
      const parsed = parseAgendaIcs(text);
      const ignoredNote = describeIgnored(parsed.ignored);
      if (parsed.items.length === 0) {
        const ignoredCount = countIgnored(parsed.ignored);
        setImportMessage({
          kind: ignoredCount > 0 ? 'warn' : 'danger',
          text:
            ignoredCount > 0
              ? `Nenhum evento importado. Ignorados: ${ignoredNote}.`
              : 'Nenhum evento encontrado no arquivo .ics.',
        });
        return;
      }

      const merged = mergeImportedAgendaItems(items, parsed.items);
      if (merged.addedCount > 0) {
        setItems((current) => mergeImportedAgendaItems(current, parsed.items).items);
        setShowPast(false);
      }
      const details: string[] = [];
      if (merged.duplicateCount > 0) {
        details.push(
          `${merged.duplicateCount} ${merged.duplicateCount === 1 ? 'já estava na agenda' : 'já estavam na agenda'}`
        );
      }
      if (ignoredNote) details.push(`ignorados: ${ignoredNote}`);
      const suffix = details.length > 0 ? ` (${details.join('; ')})` : '';
      if (merged.addedCount > 0) {
        setImportMessage({
          kind: details.length > 0 ? 'warn' : 'ok',
          text: `${merged.addedCount} ${merged.addedCount === 1 ? 'evento importado' : 'eventos importados'}${suffix}.`,
        });
      } else {
        setImportMessage({
          kind: 'warn',
          text: `Nenhum evento novo: os ${merged.duplicateCount} eventos do arquivo já estão na agenda${ignoredNote ? ` (ignorados: ${ignoredNote})` : ''}.`,
        });
      }
    } catch (error) {
      setImportMessage({
        kind: 'danger',
        text:
          error instanceof Error
            ? `Não foi possível importar o arquivo: ${error.message}`
            : 'Não foi possível ler o arquivo .ics.',
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      <ModuleHeader
        title="Agenda acadêmica"
        description="Organize atividades, provas, trabalhos e outros compromissos da sua rotina."
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept=".ics,text/calendar"
              onChange={handleImportFile}
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              disabled={importing}
              className="btn-secondary"
              title="Importar eventos de um arquivo .ics (Google Agenda, Outlook, Apple Calendário)"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {importing ? 'Importando…' : 'Importar .ics'}
            </button>
            <button
              type="button"
              onClick={handleExportIcs}
              disabled={items.length === 0}
              className="btn-secondary"
              title={
                items.length === 0
                  ? 'Adicione um compromisso para exportar o calendário'
                  : 'Baixar um arquivo .ics para importar no Google Agenda, Outlook ou Apple Calendário'
              }
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Exportar .ics
            </button>
          </div>
        }
      />

      {importMessage && (
        <p
          role={importMessage.kind === 'danger' ? 'alert' : 'status'}
          className={`alert alert-${importMessage.kind} mb-5`}
        >
          {importMessage.text}
        </p>
      )}

      <section className="card mb-6 flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-ink">Lembretes no navegador</h2>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              3, 2 e 1 dia antes às 9h; no dia, 1 hora antes. O site precisa permanecer aberto e ter
              permissão para notificar.
            </p>
            {permissionMessage && (
              <p role="status" className="mt-1.5 text-xs text-danger">
                {permissionMessage}
              </p>
            )}
          </div>
        </div>

        {permission === 'granted' ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-ok">
            <Bell className="h-4 w-4" aria-hidden="true" />
            Notificações ativadas
          </span>
        ) : notificationsAvailable && permission !== 'denied' ? (
          <button
            type="button"
            onClick={handleRequestPermission}
            className="btn-secondary shrink-0"
          >
            <Bell className="h-4 w-4" />
            Ativar notificações
          </button>
        ) : (
          <span className="shrink-0 text-xs font-medium text-muted">
            {permission === 'denied'
              ? 'Permissão bloqueada no navegador'
              : 'Notificações indisponíveis'}
          </span>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5">
          <form onSubmit={handleAdd} className="card space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="subsection-title">Novo compromisso</h2>
              <p className="mt-1 text-sm text-muted">
                Os lembretes são calculados automaticamente a partir da data e hora.
              </p>
            </div>

            <label className="block">
              <span className="label">Nome</span>
              <input
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="field"
                placeholder="Ex.: Entrega do trabalho de Bioquímica"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">Tipo</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as AgendaCategory)}
                  className="field"
                >
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="label">Data e hora</span>
                <input
                  required
                  type="datetime-local"
                  min={formatLocalDateTime(now).slice(0, 16)}
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                  className="field"
                />
              </label>
            </div>

            <label className="block">
              <span className="label">
                Observações <span className="font-normal text-muted">(opcional)</span>
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                className="field resize-y"
                placeholder="Local, materiais ou outros detalhes"
              />
            </label>

            <button type="submit" className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              Adicionar à agenda
            </button>
          </form>
        </section>

        <section className="lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="section-title">
                {showPast ? 'Compromissos passados' : 'Próximos compromissos'}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {visibleItems.length}{' '}
                {visibleItems.length === 1 ? 'compromisso' : 'compromissos'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPast((current) => !current)}
              className="btn-secondary"
            >
              {showPast ? 'Ver próximos' : 'Ver passados'}
            </button>
          </div>

          {visibleItems.length === 0 ? (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <CalendarDays className="h-5 w-5" />
              </span>
              <p className="text-lg font-semibold text-ink">
                {showPast ? 'Nenhum compromisso passado.' : 'Sua agenda está livre por enquanto.'}
              </p>
              <p className="max-w-sm text-sm leading-relaxed text-muted">
                {showPast
                  ? 'Os compromissos anteriores aparecerão aqui.'
                  : 'Adicione uma atividade, prova ou trabalho para começar.'}
              </p>
            </div>
          ) : (
            <ul className="card divide-y divide-line overflow-hidden">
              {visibleItems.map((item) => (
                <li key={item.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[item.category]}`}
                          />
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatStartsAt(item.startsAt)}
                        </span>
                      </div>
                      <h3 className="text-lg leading-snug font-semibold break-words text-ink">
                        {item.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((current) => current.filter((entry) => entry.id !== item.id))
                      }
                      aria-label={`Excluir ${item.title}`}
                      className="icon-btn h-8 w-8 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {item.details && (
                    <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted">
                      {item.details}
                    </p>
                  )}
                  {!showPast && (
                    <p className="mt-3 border-t border-line pt-2.5 text-xs text-muted">
                      Lembretes: {Object.values(AGENDA_REMINDER_LABELS).join(' · ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
