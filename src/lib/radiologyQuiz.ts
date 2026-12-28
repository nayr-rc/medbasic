export interface QuizQuestion {
  targetId: string;
  options: { id: string; name: string }[];
}

/** Escolhe um alvo diferente do anterior e até três alternativas distintas. */
export function buildQuestion(
  targets: { id: string; name: string }[],
  distractors: (targetId: string) => { id: string; name: string }[],
  previousId?: string
): QuizQuestion | null {
  const pool = targets.length > 1 ? targets.filter((t) => t.id !== previousId) : targets;
  if (pool.length === 0) return null;
  const shuffle = <T,>(items: T[]) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const target = pool[Math.floor(Math.random() * pool.length)];
  const names = new Set([target.name]);
  const others = shuffle(distractors(target.id)).filter((item) => {
    if (names.has(item.name)) return false;
    names.add(item.name);
    return true;
  });
  return { targetId: target.id, options: shuffle([target, ...others.slice(0, 3)]) };
}
