/** Mensagens em português para os códigos de erro do Supabase Auth. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada ou no spam.',
  user_already_exists: 'Já existe uma conta com este e-mail. Entre ou recupere a senha.',
  email_exists: 'Já existe uma conta com este e-mail. Entre ou recupere a senha.',
  email_address_invalid: 'Este e-mail não é válido. Confira se digitou certo.',
  email_address_not_authorized: 'Não foi possível enviar o e-mail para este endereço. Tente outro e-mail.',
  validation_failed: 'Confira os dados preenchidos e tente de novo.',
  weak_password: 'Senha fraca. Use pelo menos 8 caracteres e evite senhas comuns.',
  same_password: 'A nova senha precisa ser diferente da atual.',
  over_email_send_rate_limit: 'Muitos e-mails enviados em pouco tempo. Aguarde alguns minutos e tente de novo.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.',
  signup_disabled: 'O cadastro de novas contas está fechado no momento.',
  email_provider_disabled: 'O cadastro por e-mail está fechado no momento.',
  user_banned: 'Esta conta está bloqueada.',
  otp_expired: 'O link venceu ou já foi usado. Peça um novo.',
  session_expired: 'Sua sessão terminou. Abra o link do e-mail de novo ou peça outro.',
  session_not_found: 'Sua sessão terminou. Abra o link do e-mail de novo ou peça outro.',
};

const FALLBACK = 'Não foi possível concluir. Tente de novo em alguns minutos.';

export function authErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return FALLBACK;
  const { code, name, message } = error as Error & { code?: string };
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (/error sending .*email/i.test(message)) {
    return 'Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.';
  }
  if (name === 'AuthRetryableFetchError' || /failed to fetch|load failed|networkerror/i.test(message)) {
    return 'Sem conexão com o servidor. Confira sua internet e tente de novo.';
  }
  if (name === 'AuthSessionMissingError') return MESSAGES.session_not_found;
  // Erros do próprio formulário já estão em português; os do Supabase têm nome iniciado por "Auth".
  return name.startsWith('Auth') ? FALLBACK : message;
}
