export type AuthRoute = 'landing' | 'login' | 'signup';

export const LOGIN_HASH = '#entrar';
export const SIGNUP_HASH = '#criar-conta';

/** Tela mostrada a quem não está logado, conforme o hash do endereço. */
export function authRouteFromHash(hash: string): AuthRoute {
  if (hash === SIGNUP_HASH) return 'signup';
  if (hash === LOGIN_HASH) return 'login';
  // Links de e-mail vencidos voltam com #error=...; o próximo passo é entrar ou pedir outro link.
  if (new URLSearchParams(hash.slice(1)).has('error')) return 'login';
  return 'landing';
}
