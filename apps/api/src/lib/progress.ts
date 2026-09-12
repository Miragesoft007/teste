/**
 * Règles de progression : série (streak) et XP.
 * Pures et sans horloge implicite, pour rester testables aux frontières de jour.
 */

/** Jour calendaire local au format YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function previousDayKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return dayKey(date);
}

/**
 * Nouvelle série après une activité aujourd'hui.
 * Une activité le même jour ne l'incrémente pas : la série compte des jours,
 * pas des leçons.
 */
export function nextStreak(
  current: number,
  lastActiveDay: string | null,
  today: string,
): number {
  if (lastActiveDay === today) return Math.max(current, 1);
  if (lastActiveDay && previousDayKey(today) === lastActiveDay) return current + 1;
  return 1;
}

/**
 * XP d'une leçon : la base de la leçon au prorata des bonnes réponses, plus un
 * bonus de sans-faute. Un score partiel rapporte quelque chose, sinon
 * l'apprenant qui bute abandonne.
 */
export function lessonXp(baseXp: number, correct: number, total: number): number {
  if (total <= 0) return 0;
  const ratio = Math.max(0, Math.min(1, correct / total));
  const earned = Math.round(baseXp * ratio);
  const perfectBonus = correct === total ? Math.round(baseXp * 0.2) : 0;
  return earned + perfectBonus;
}
