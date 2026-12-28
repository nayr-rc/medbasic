import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { authErrorMessage } from '../src/lib/authErrors.ts';

test('erros do Supabase aparecem em português', () => {
  assert.match(
    authErrorMessage(new AuthApiError('Error sending confirmation email', 500, 'unexpected_failure')),
    /enviar o e-mail/
  );
  assert.match(
    authErrorMessage(new AuthApiError('Invalid login credentials', 400, 'invalid_credentials')),
    /incorretos/
  );
  assert.match(authErrorMessage(new AuthRetryableFetchError('Failed to fetch', 0)), /internet/);
  assert.match(authErrorMessage(new AuthApiError('Something new', 500, 'new_code')), /Não foi possível/);
});

test('mensagens do formulário são mantidas', () => {
  assert.equal(authErrorMessage(new Error('As senhas não coincidem.')), 'As senhas não coincidem.');
});
