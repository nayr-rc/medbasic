/**
 * Modelo, validação e formatação do painel administrativo.
 * Sem dependências de React/Supabase para poder ser testado diretamente no Node.
 */

export interface AdminOverview {
  totalUsers: number;
  newUsers7d: number;
  newUsers30d: number;
  loginUsers7d: number;
  loginUsers30d: number;
  totalAttempts: number;
  generatedAt: string;
}

export interface AdminUser {
  id: string;
  email: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  attemptsCount: number;
  plan: string;
}

export interface AdminUsersPage {
  total: number;
  limit: number;
  offset: number;
  users: AdminUser[];
}

export interface AdminPagination {
  page: number;
  pageCount: number;
  firstItem: number;
  lastItem: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export const ADMIN_USERS_PAGE_SIZE = 25;

export const ADMIN_DEFAULT_ERROR = 'Não foi possível consultar o painel administrativo.';

export class AdminApiError extends Error {
  readonly code: string | null;
  readonly forbidden: boolean;

  constructor(message: string, code: string | null = null) {
    super(message);
    this.name = 'AdminApiError';
    this.code = code;
    this.forbidden =
      code === '42501' ||
      message.toLocaleLowerCase('pt-BR').includes('acesso restrito a administradores');
  }
}

/** Converte erros do PostgREST/rede/validação em um erro tipado e com mensagem em pt-BR. */
export function toAdminApiError(input: unknown): AdminApiError {
  if (input instanceof AdminApiError) return input;
  if (input instanceof Error) {
    const code = (input as { code?: unknown }).code;
    return new AdminApiError(
      friendlyErrorMessage(input.message),
      typeof code === 'string' ? code : null
    );
  }
  if (typeof input === 'object' && input !== null) {
    const record = input as Record<string, unknown>;
    const message =
      typeof record.message === 'string' && record.message.trim()
        ? record.message
        : ADMIN_DEFAULT_ERROR;
    const code = typeof record.code === 'string' ? record.code : null;
    return new AdminApiError(friendlyErrorMessage(message), code);
  }
  if (typeof input === 'string' && input.trim()) {
    return new AdminApiError(friendlyErrorMessage(input));
  }
  return new AdminApiError(ADMIN_DEFAULT_ERROR);
}

function friendlyErrorMessage(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) return ADMIN_DEFAULT_ERROR;
  const normalized = trimmed.toLocaleLowerCase('en');
  if (
    normalized === 'failed to fetch' ||
    normalized === 'fetch failed' ||
    normalized === 'load failed' ||
    normalized.includes('typeerror: failed to fetch') ||
    normalized.includes('networkerror')
  ) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.';
  }
  return trimmed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidPayload(field: string): AdminApiError {
  return new AdminApiError(
    `Resposta inválida do servidor (${field}).`,
    'invalid_response'
  );
}

function readNonNegativeInteger(record: Record<string, unknown>, field: string): number {
  const value = record[field];
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw invalidPayload(field);
  }
  return value;
}

function readTimestamp(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw invalidPayload(field);
  }
  return value;
}

function readNullableTimestamp(record: Record<string, unknown>, field: string): string | null {
  const value = record[field];
  if (value === null) return null;
  return readTimestamp(record, field);
}

export function parseAdminOverview(value: unknown): AdminOverview {
  if (!isRecord(value)) throw invalidPayload('visão geral');
  return {
    totalUsers: readNonNegativeInteger(value, 'total_users'),
    newUsers7d: readNonNegativeInteger(value, 'new_users_7d'),
    newUsers30d: readNonNegativeInteger(value, 'new_users_30d'),
    loginUsers7d: readNonNegativeInteger(value, 'login_users_7d'),
    loginUsers30d: readNonNegativeInteger(value, 'login_users_30d'),
    totalAttempts: readNonNegativeInteger(value, 'total_attempts'),
    generatedAt: readTimestamp(value, 'generated_at'),
  };
}

function parseAdminUser(value: unknown, index: number): AdminUser {
  if (!isRecord(value)) throw invalidPayload(`users[${index}]`);

  const id = value.id;
  if (typeof id !== 'string' || !id) throw invalidPayload(`users[${index}].id`);

  const rawEmail = value.email;
  if (rawEmail !== null && typeof rawEmail !== 'string') {
    throw invalidPayload(`users[${index}].email`);
  }
  const email = typeof rawEmail === 'string' && rawEmail.trim() !== '' ? rawEmail : null;

  const plan = value.plan;
  if (typeof plan !== 'string' || !plan.trim()) {
    throw invalidPayload(`users[${index}].plan`);
  }

  return {
    id,
    email,
    createdAt: readTimestamp(value, 'created_at'),
    lastSignInAt: readNullableTimestamp(value, 'last_sign_in_at'),
    attemptsCount: readNonNegativeInteger(value, 'attempts_count'),
    plan: plan.trim(),
  };
}

export function parseAdminUsersPage(value: unknown): AdminUsersPage {
  if (!isRecord(value)) throw invalidPayload('usuários');

  const total = readNonNegativeInteger(value, 'total');
  const limit = readNonNegativeInteger(value, 'limit');
  const offset = readNonNegativeInteger(value, 'offset');
  if (limit < 1) throw invalidPayload('limit');
  if (!Array.isArray(value.users)) throw invalidPayload('users');

  return {
    total,
    limit,
    offset,
    users: value.users.map((item, index) => parseAdminUser(item, index)),
  };
}

export function getAdminPagination(
  total: number,
  offset: number,
  limit: number
): AdminPagination {
  const safeTotal = Number.isSafeInteger(total) && total > 0 ? total : 0;
  const safeLimit = Number.isSafeInteger(limit) && limit > 0 ? limit : 1;
  const safeOffset = Number.isSafeInteger(offset) && offset > 0 ? offset : 0;
  const pageCount = Math.max(1, Math.ceil(safeTotal / safeLimit));

  return {
    page: Math.min(pageCount, Math.floor(safeOffset / safeLimit) + 1),
    pageCount,
    firstItem: safeTotal === 0 ? 0 : Math.min(safeOffset + 1, safeTotal),
    lastItem: Math.min(safeOffset + safeLimit, safeTotal),
    hasPrevious: safeOffset > 0,
    hasNext: safeOffset + safeLimit < safeTotal,
  };
}

const countFormatter = new Intl.NumberFormat('pt-BR');
const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatAdminCount(value: number): string {
  return Number.isFinite(value) ? countFormatter.format(value) : '—';
}

export function formatAdminDate(value: string | null | undefined, fallback = '—'): string {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : dateFormatter.format(date);
}

export function formatAdminDateTime(value: string | null | undefined, fallback = '—'): string {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : dateTimeFormatter.format(date);
}
