import {
  parseAdminOverview,
  parseAdminUsersPage,
  toAdminApiError,
  type AdminOverview,
  type AdminUsersPage,
} from './admin';
import { supabase } from './supabase';

/** Consulta o status de administrador da sessão atual. Qualquer falha é tratada como "não admin". */
export async function checkIsAdmin(): Promise<boolean> {
  const client = supabase;
  if (!client) return false;
  try {
    const { data, error } = await client.rpc('is_admin');
    return !error && data === true;
  } catch {
    return false;
  }
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const client = supabase;
  if (!client) throw toAdminApiError(new Error('O Supabase não está configurado.'));
  try {
    const { data, error } = await client.rpc('admin_overview');
    if (error) throw toAdminApiError(error);
    return parseAdminOverview(data);
  } catch (error) {
    throw toAdminApiError(error);
  }
}

export async function fetchAdminUsers({
  search,
  limit,
  offset,
}: {
  search: string;
  limit: number;
  offset: number;
}): Promise<AdminUsersPage> {
  const client = supabase;
  if (!client) throw toAdminApiError(new Error('O Supabase não está configurado.'));
  try {
    const { data, error } = await client.rpc('admin_list_users', {
      p_search: search,
      p_limit: limit,
      p_offset: offset,
    });
    if (error) throw toAdminApiError(error);
    return parseAdminUsersPage(data);
  } catch (error) {
    throw toAdminApiError(error);
  }
}
