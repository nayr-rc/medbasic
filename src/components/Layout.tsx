import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  ListChecks,
  Box,
  Calculator,
  BookOpen,
  Scan,
  Activity,
  CalendarClock,
  CalendarDays,
  Stethoscope,
  Sparkles,
  Menu,
  X,
  Sun,
  Moon,
  Download,
  Upload,
  ChevronRight,
  Cloud,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo';
import type { ModuleId } from '../types';
import { exportAllData, IMPORTABLE_KEYS, importAllData } from '../lib/storage';
import { syncUserBackup } from '../lib/userData';
import { formatLocalISO } from '../lib/fsrs';

type NavGroup = 'principal' | 'ferramentas' | 'pratica' | 'administracao';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: NavGroup;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard, group: 'principal' },
  { id: 'flashcards', label: 'Flashcards (FSRS)', icon: Layers, group: 'principal' },
  { id: 'qbank', label: 'Banco de Questões', icon: ListChecks, group: 'principal' },
  { id: 'notas', label: 'Notas Cornell', icon: BookOpen, group: 'principal' },
  { id: 'planner', label: 'Planner & Pomodoro', icon: CalendarClock, group: 'principal' },
  { id: 'agenda', label: 'Agenda Acadêmica', icon: CalendarDays, group: 'principal' },

  { id: 'anatomia', label: 'Anatomia 3D', icon: Box, group: 'ferramentas' },
  { id: 'radiologia', label: 'Radioanatomia', icon: Scan, group: 'ferramentas' },
  { id: 'calculadoras', label: 'Calculadoras', icon: Calculator, group: 'ferramentas' },
  { id: 'simulacoes', label: 'Simulador PK/PD', icon: Activity, group: 'ferramentas' },

  { id: 'casos', label: 'Casos Clínicos', icon: Stethoscope, group: 'pratica' },
  { id: 'ia', label: 'Estudo com IA', icon: Sparkles, group: 'pratica', badge: 'Em breve' },
];

const ADMIN_NAV_ITEM: NavItem = {
  id: 'admin',
  label: 'Painel Administrativo',
  icon: ShieldCheck,
  group: 'administracao',
};

const GROUP_LABELS: Record<NavGroup, string> = {
  principal: 'Estudo Diário',
  ferramentas: 'Visualização & Fórmulas',
  pratica: 'Raciocínio & IA',
  administracao: 'Administração',
};

const GROUP_ORDER: NavGroup[] = ['principal', 'ferramentas', 'pratica'];

const DRAWER_ID = 'mobile-nav';

interface LayoutProps {
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  dueCount: number;
  userId: string | null;
  userEmail?: string;
  isAdmin: boolean;
  syncStatus: { state: 'saved' | 'syncing' | 'error'; message?: string };
  onSignOut?: () => Promise<void>;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Layout({
  active,
  onSelect,
  isDark,
  onToggleTheme,
  dueCount,
  userId,
  userEmail,
  isAdmin,
  syncStatus,
  onSignOut,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = isAdmin ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS;
  const navGroups = isAdmin ? [...GROUP_ORDER, 'administracao' as const] : GROUP_ORDER;
  const [backupError, setBackupError] = useState<string | null>(null);
  const [accountError, setAccountError] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpen = useRef(false);

  const closeDrawer = () => setMobileOpen(false);

  // Mobile drawer: move focus in, trap Tab/Shift+Tab, close on Escape and lock background focus/scroll.
  useEffect(() => {
    if (!mobileOpen) return;

    drawerCloseRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const getFocusable = (): HTMLElement[] => {
      const root = drawerRef.current;
      if (!root) return [];
      return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeEl = document.activeElement;
      const inside = drawerRef.current?.contains(activeEl) ?? false;
      if (e.shiftKey) {
        if (!inside || activeEl === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (!inside || activeEl === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  // Return focus to the menu button after the drawer closes; it is inert while the drawer is open,
  // so focus must wait until the re-render removes `inert` from the content column.
  useEffect(() => {
    if (wasDrawerOpen.current && !mobileOpen) {
      const toggle = menuToggleRef.current;
      if (toggle && toggle.offsetParent !== null) toggle.focus();
    }
    wasDrawerOpen.current = mobileOpen;
  }, [mobileOpen]);

  // Never leave the drawer open (and the page inert) after resizing to the desktop layout.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  const handleSelect = (id: ModuleId) => {
    onSelect(id);
    setMobileOpen(false);
  };

  const handleExport = () => {
    setBackupError(null);
    try {
      const data = exportAllData(userId ?? undefined);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medbasic-hub-backup-${formatLocalISO(new Date())}.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setBackupError(
        'Não foi possível gerar o backup. Verifique se o navegador permite acessar o armazenamento local.'
      );
    }
  };

  const handleImport = () => {
    setBackupError(null);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onerror = () => {
        setBackupError('Não foi possível ler o arquivo de backup.');
      };
      reader.onload = async () => {
        const backupErrorHint = `Backup inválido: envie um JSON do MedBasic Hub contendo apenas chaves conhecidas (${IMPORTABLE_KEYS.join(', ')}) com os tipos esperados.`;
        if (typeof reader.result !== 'string') {
          setBackupError(backupErrorHint);
          return;
        }
        let imported: Record<string, unknown>;
        try {
          const parsed: unknown = JSON.parse(reader.result);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            setBackupError(backupErrorHint);
            return;
          }
          imported = parsed as Record<string, unknown>;
        } catch {
          setBackupError('Backup inválido: o arquivo não contém um JSON válido.');
          return;
        }
        const currentBackup = exportAllData(userId ?? undefined);
        if (!importAllData(reader.result, userId ?? undefined)) {
          // importAllData returns false both for invalid content and for storage write
          // failures (quota/blocked storage); probe storage to report the right cause.
          let storageWritable = true;
          try {
            const probeKey = '__medbasic_storage_probe__';
            localStorage.setItem(probeKey, '1');
            localStorage.removeItem(probeKey);
          } catch {
            storageWritable = false;
          }
          setBackupError(
            storageWritable
              ? backupErrorHint
              : 'Não foi possível gravar o backup no navegador (armazenamento cheio ou bloqueado). Nenhum dado foi alterado.'
          );
          return;
        }
        if (userId) {
          try {
            await syncUserBackup(userId, imported);
          } catch (error) {
            const restored = importAllData(currentBackup, userId);
            setBackupError(
              `Não foi possível sincronizar o backup; ${
                restored
                  ? 'os dados locais anteriores foram restaurados.'
                  : 'não foi possível restaurar os dados locais anteriores; baixe um backup antes de continuar.'
              } ${
                error instanceof Error ? error.message : ''
              }`
            );
            return;
          }
        }
        window.location.reload();
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleSignOut = async () => {
    if (!onSignOut) return;
    setAccountError(null);
    try {
      await onSignOut();
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : 'Não foi possível sair da conta.'
      );
    }
  };

  const renderGroup = (group: NavGroup) => (
    <div key={group} className="mb-6">
      <div className="mb-2 px-3 text-xs font-semibold tracking-wider text-muted uppercase">
        {GROUP_LABELS[group]}
      </div>
      <div className="space-y-0.5">
        {navItems.filter((i) => i.group === group).map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-11 w-full cursor-pointer items-center justify-between gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-accent-soft font-semibold text-ink'
                  : 'font-medium text-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-accent"
                />
              )}
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-accent' : ''}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'flashcards' && dueCount > 0 && (
                <span
                  className={`inline-flex min-w-5 shrink-0 items-center justify-center rounded-md border px-1.5 py-0.5 text-xs leading-none font-semibold tabular-nums ${
                    isActive
                      ? 'border-accent/30 bg-surface text-accent'
                      : 'border-line bg-paper text-muted'
                  }`}
                >
                  {dueCount}
                </span>
              )}
              {item.badge && (
                <span className="shrink-0 text-xs font-normal text-muted">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const sidebarContent = (closeRef?: React.Ref<HTMLButtonElement>) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#06211f] text-[#c9efe7]">
            <Logo className="h-[22px] w-[22px]" />
          </div>
          <div>
            <div className="font-serif text-[17px] leading-tight font-semibold tracking-tight text-ink">
              MedBasic Hub
            </div>
            <div className="text-xs text-muted">Ciclo Básico · BR</div>
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={closeDrawer}
          className="icon-btn lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => renderGroup(group))}
      </nav>

      <div className="space-y-3 border-t border-line p-3">
        {userEmail && (
          <div className="rounded-md border border-line bg-paper px-3 py-2.5">
            <p className="truncate text-xs font-medium text-ink" title={userEmail}>
              {userEmail}
            </p>
            <div
              role="status"
              aria-live="polite"
              className={`mt-1 flex items-start gap-1.5 text-xs ${
                syncStatus.state === 'error' ? 'text-danger' : 'text-muted'
              }`}
            >
              {syncStatus.state === 'syncing' ? (
                <LoaderCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : syncStatus.state === 'error' ? (
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span className="break-words">
                {syncStatus.state === 'syncing'
                  ? 'Sincronizando…'
                  : syncStatus.state === 'error'
                    ? `Falha ao sincronizar. ${syncStatus.message ?? ''}`
                    : 'Dados sincronizados'}
              </span>
            </div>
            {accountError && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {accountError}
              </p>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-2 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 -ml-2 text-xs font-medium text-muted hover:bg-subtle hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair da conta
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="btn-secondary min-h-9 flex-1 px-2.5 py-1.5 text-xs"
            title="Exportar dados (JSON)"
          >
            <Download className="h-3.5 w-3.5" />
            Backup
          </button>
          <button
            type="button"
            onClick={handleImport}
            className="btn-secondary min-h-9 flex-1 px-2.5 py-1.5 text-xs"
            title="Importar backup (JSON)"
          >
            <Upload className="h-3.5 w-3.5" />
            Restaurar
          </button>
        </div>
        <div
          role="status"
          aria-live="polite"
          className={
            backupError
              ? 'alert alert-danger px-2.5 py-2 text-xs leading-snug'
              : 'sr-only'
          }
        >
          {backupError}
        </div>
        <div className="space-y-0.5 text-center text-[11px] leading-relaxed text-muted">
          <div>
            Uso educacional · {userEmail ? <><Cloud className="inline h-3 w-3" /> Dados na sua conta</> : 'Dados neste navegador'}
          </div>
          <div>Não substitui orientação profissional.</div>
        </div>
      </div>
    </div>
  );

  const activeItem = navItems.find((i) => i.id === active);
  const activeLabel = activeItem?.label ?? 'MedBasic Hub';
  const activeGroupLabel = activeItem ? GROUP_LABELS[activeItem.group] : '';

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-surface lg:block">
        {sidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="fixed inset-0 cursor-default bg-ink/40 backdrop-blur-xs"
            onClick={closeDrawer}
          />
          <div
            ref={drawerRef}
            id={DRAWER_ID}
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="relative h-full w-72 max-w-[85vw] border-r border-line bg-surface shadow-xl"
          >
            {sidebarContent(drawerCloseRef)}
          </div>
        </div>
      )}

      {/* Main Content: inert while the mobile drawer is open so focus and clicks stay in the dialog */}
      <div className="flex min-w-0 flex-1 flex-col" inert={mobileOpen}>
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur-sm lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={menuToggleRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={mobileOpen}
              aria-controls={DRAWER_ID}
              className="icon-btn -ml-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Mobile: compact brand. Desktop: breadcrumb context (the page owns the only <h1>). */}
            <span className="flex min-w-0 items-center gap-2 lg:hidden">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#06211f] text-[#c9efe7]">
                <Logo className="h-[18px] w-[18px]" />
              </span>
              <span className="truncate font-serif text-[15px] font-semibold text-ink">
                MedBasic Hub
              </span>
            </span>
            <p className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex">
              <span className="shrink-0 text-muted">{activeGroupLabel}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted/70" aria-hidden="true" />
              <span className="truncate font-medium text-ink">{activeLabel}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              title={isDark ? 'Tema claro' : 'Tema escuro'}
              className="icon-btn icon-btn-bordered"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
