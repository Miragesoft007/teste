/**
 * Plan de la séance quotidienne.
 *
 * L'objectif est exprimé en **mots nouveaux**, pas en XP : pour quelqu'un qui
 * part de zéro, « 20 mots aujourd'hui » est un engagement lisible, « 30 XP »
 * ne veut rien dire. Les révisions dues s'ajoutent par-dessus — elles ne
 * comptent pas dans l'objectif, sinon réviser beaucoup un jour dispenserait
 * d'apprendre quoi que ce soit.
 *
 * Fonction pure : c'est l'appelant qui lit la base et l'horloge.
 */

export interface DailyPlan {
  /** Mots nouveaux visés par jour. */
  goalWords: number;
  /** Mots déjà découverts aujourd'hui. */
  introducedToday: number;
  /** Ce qu'il reste à découvrir pour tenir l'objectif. */
  remaining: number;
  /** Prochains mots à introduire, dans l'ordre du parcours. */
  newLexemeIds: string[];
  /** Vrai quand l'objectif du jour est atteint. */
  goalReached: boolean;
  /** Vrai quand le lexique disponible est épuisé. */
  curriculumExhausted: boolean;
}

export const DEFAULT_GOAL_WORDS = 20;
const MIN_GOAL_WORDS = 5;
const MAX_GOAL_WORDS = 50;

/** Borne l'objectif : en dessous on n'avance pas, au-dessus on ne retient rien. */
export function clampGoal(goal: number): number {
  if (!Number.isFinite(goal)) return DEFAULT_GOAL_WORDS;
  return Math.min(MAX_GOAL_WORDS, Math.max(MIN_GOAL_WORDS, Math.trunc(goal)));
}

/**
 * Le plan prend l'objectif tel quel : le bornage se fait à l'écriture
 * (`clampGoal`, dans la route), pas ici. Une fonction de calcul qui corrige
 * silencieusement ses entrées cache les erreurs de l'appelant.
 */
export function planDay(input: {
  /** Tous les lexèmes, dans l'ordre d'apprentissage. */
  orderedLexemeIds: readonly string[];
  /** Lexèmes déjà rencontrés par l'apprenant. */
  seen: ReadonlySet<string>;
  introducedToday: number;
  goalWords: number;
}): DailyPlan {
  const goalWords = Math.max(0, Math.trunc(input.goalWords));
  const introducedToday = Math.max(0, input.introducedToday);
  const remaining = Math.max(0, goalWords - introducedToday);

  const unseen = input.orderedLexemeIds.filter((id) => !input.seen.has(id));

  return {
    goalWords,
    introducedToday,
    remaining,
    newLexemeIds: unseen.slice(0, remaining),
    goalReached: remaining === 0,
    curriculumExhausted: unseen.length === 0,
  };
}
