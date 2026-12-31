/** Mapeamento puro dos atalhos de teclado do modo de prática do QBank. */

export type QBankShortcutAction =
  | { type: 'answer'; index: number }
  | { type: 'next' }
  | { type: 'previous' };

export interface QBankShortcutContext {
  optionCount: number;
  canAnswer: boolean;
  canGoNext: boolean;
  canGoPrevious: boolean;
}

/** Converte A–E ou 1–5 no índice da alternativa, respeitando a quantidade de opções. */
export function answerIndexFromShortcut(key: string, optionCount: number): number | null {
  if (!Number.isInteger(optionCount) || optionCount <= 0 || key.length !== 1) return null;
  let index: number | null = null;
  const upper = key.toUpperCase();
  if (upper >= 'A' && upper <= 'E') {
    index = upper.charCodeAt(0) - 65;
  } else if (key >= '1' && key <= '5') {
    index = Number(key) - 1;
  }
  return index !== null && index < optionCount ? index : null;
}

/**
 * Resolve uma tecla no contexto atual do QBank.
 * - A–E / 1–5 respondem enquanto a questão ainda não foi revelada;
 * - Enter ou → avançam quando há próxima questão disponível;
 * - ← volta apenas no histórico (somente leitura).
 */
export function resolveQBankShortcut(
  key: string,
  context: QBankShortcutContext
): QBankShortcutAction | null {
  if (context.canAnswer) {
    const index = answerIndexFromShortcut(key, context.optionCount);
    if (index !== null) return { type: 'answer', index };
  }
  if (key === 'Enter' || key === 'ArrowRight') {
    return context.canGoNext ? { type: 'next' } : null;
  }
  if (key === 'ArrowLeft') {
    return context.canGoPrevious ? { type: 'previous' } : null;
  }
  return null;
}
