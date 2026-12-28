import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authRouteFromHash } from '../src/landing/authRoute.ts';

test('hash define a tela de quem não está logado', () => {
  assert.equal(authRouteFromHash(''), 'landing');
  assert.equal(authRouteFromHash('#plataforma'), 'landing');
  assert.equal(authRouteFromHash('#entrar'), 'login');
  assert.equal(authRouteFromHash('#criar-conta'), 'signup');
  assert.equal(authRouteFromHash('#error=access_denied&error_code=otp_expired'), 'login');
});
