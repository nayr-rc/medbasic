import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  answerIndexFromShortcut,
  resolveQBankShortcut,
} from '../src/lib/qbankKeyboard.ts';

test('answerIndexFromShortcut mapeia A–E e 1–5 para o índice da alternativa', () => {
  assert.equal(answerIndexFromShortcut('A', 4), 0);
  assert.equal(answerIndexFromShortcut('a', 4), 0);
  assert.equal(answerIndexFromShortcut('B', 5), 1);
  assert.equal(answerIndexFromShortcut('C', 5), 2);
  assert.equal(answerIndexFromShortcut('D', 4), 3);
  assert.equal(answerIndexFromShortcut('E', 5), 4);
  assert.equal(answerIndexFromShortcut('1', 4), 0);
  assert.equal(answerIndexFromShortcut('2', 5), 1);
  assert.equal(answerIndexFromShortcut('3', 5), 2);
  assert.equal(answerIndexFromShortcut('4', 4), 3);
  assert.equal(answerIndexFromShortcut('5', 5), 4);
});

test('answerIndexFromShortcut respeita a quantidade de opções e rejeita outras teclas', () => {
  assert.equal(answerIndexFromShortcut('E', 4), null);
  assert.equal(answerIndexFromShortcut('e', 4), null);
  assert.equal(answerIndexFromShortcut('5', 4), null);
  assert.equal(answerIndexFromShortcut('A', 0), null);
  assert.equal(answerIndexFromShortcut('A', -1), null);
  assert.equal(answerIndexFromShortcut('A', 4.5), null);
  assert.equal(answerIndexFromShortcut('F', 5), null);
  assert.equal(answerIndexFromShortcut('0', 5), null);
  assert.equal(answerIndexFromShortcut('6', 5), null);
  assert.equal(answerIndexFromShortcut('AB', 5), null);
  assert.equal(answerIndexFromShortcut('', 5), null);
  assert.equal(answerIndexFromShortcut('Enter', 5), null);
  assert.equal(answerIndexFromShortcut(' ', 5), null);
  assert.equal(answerIndexFromShortcut('ArrowLeft', 5), null);
});

test('resolveQBankShortcut responde somente quando a questão aceita resposta', () => {
  const canAnswer = {
    optionCount: 4,
    canAnswer: true,
    canGoNext: false,
    canGoPrevious: false,
  };
  assert.deepEqual(resolveQBankShortcut('C', canAnswer), { type: 'answer', index: 2 });
  assert.deepEqual(resolveQBankShortcut('3', canAnswer), { type: 'answer', index: 2 });
  // Alternativa inexistente (E em questão de 4 opções) não faz nada.
  assert.equal(resolveQBankShortcut('E', canAnswer), null);
  assert.equal(resolveQBankShortcut('5', canAnswer), null);
  // Sem próxima questão e sem histórico, Enter/setas não fazem nada.
  assert.equal(resolveQBankShortcut('Enter', canAnswer), null);
  assert.equal(resolveQBankShortcut('ArrowRight', canAnswer), null);
  assert.equal(resolveQBankShortcut('ArrowLeft', canAnswer), null);

  // Questão já respondida ou modo histórico: A–E não respondem.
  assert.equal(resolveQBankShortcut('A', { ...canAnswer, canAnswer: false }), null);
});

test('resolveQBankShortcut avança com Enter/→ e volta com ← apenas no histórico', () => {
  const answered = {
    optionCount: 5,
    canAnswer: false,
    canGoNext: true,
    canGoPrevious: false,
  };
  assert.deepEqual(resolveQBankShortcut('Enter', answered), { type: 'next' });
  assert.deepEqual(resolveQBankShortcut('ArrowRight', answered), { type: 'next' });
  assert.equal(resolveQBankShortcut('ArrowLeft', answered), null);
  assert.equal(resolveQBankShortcut(' ', answered), null);

  const history = {
    optionCount: 5,
    canAnswer: false,
    canGoNext: true,
    canGoPrevious: true,
  };
  assert.deepEqual(resolveQBankShortcut('ArrowLeft', history), { type: 'previous' });
  assert.deepEqual(resolveQBankShortcut('Enter', history), { type: 'next' });
  assert.equal(resolveQBankShortcut('A', history), null);
  assert.equal(resolveQBankShortcut('1', history), null);

  // Fim do histórico: não avança nem volta.
  const historyEnd = { ...history, canGoNext: false, canGoPrevious: true };
  assert.equal(resolveQBankShortcut('Enter', historyEnd), null);
  assert.equal(resolveQBankShortcut('ArrowRight', historyEnd), null);
  assert.deepEqual(resolveQBankShortcut('ArrowLeft', historyEnd), { type: 'previous' });

  // Mesmo com próxima questão, se a questão atual aceita resposta, A–E respondem primeiro.
  const fresh = { optionCount: 5, canAnswer: true, canGoNext: true, canGoPrevious: false };
  assert.deepEqual(resolveQBankShortcut('A', fresh), { type: 'answer', index: 0 });
  assert.deepEqual(resolveQBankShortcut('Enter', fresh), { type: 'next' });
});
