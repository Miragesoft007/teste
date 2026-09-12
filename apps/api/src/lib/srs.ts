/**
 * Ordonnanceur de révisions — variante de SM-2.
 *
 * Choix par rapport à SM-2 canonique :
 *  - quatre notes explicites plutôt qu'une échelle 0-5, que l'apprenant ne sait
 *    pas calibrer ;
 *  - un échec ne remet pas l'intervalle à un jour mais à quelques minutes, pour
 *    que la carte revienne dans la même session ;
 *  - la facilité est bornée : sans borne basse, une carte difficile finit par
 *    revenir en boucle et décourage.
 *
 * Fonction pure : aucune horloge implicite, `now` est toujours passé. C'est ce
 * qui rend le comportement testable.
 */

export type Grade = 'again' | 'hard' | 'good' | 'easy';

export interface CardState {
  /** Intervalle courant en jours ; 0 pour une carte neuve ou ratée. */
  intervalDays: number;
  /** Facteur de facilité SM-2. */
  ease: number;
  /** Réussites consécutives. */
  reps: number;
  /** Nombre d'oublis cumulés. */
  lapses: number;
}

export interface Scheduled extends CardState {
  dueAt: Date;
}

export const DEFAULT_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 2.8;
/** Une carte ratée revient dans la même session. */
const RELEARN_MINUTES = 10;
/** Au-delà, l'intervalle n'apporte plus rien et fige le contenu. */
const MAX_INTERVAL_DAYS = 365;

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

export const newCard = (): CardState => ({
  intervalDays: 0,
  ease: DEFAULT_EASE,
  reps: 0,
  lapses: 0,
});

const clampEase = (ease: number): number =>
  Math.min(MAX_EASE, Math.max(MIN_EASE, Number(ease.toFixed(3))));

const clampInterval = (days: number): number =>
  Math.min(MAX_INTERVAL_DAYS, Number(days.toFixed(2)));

export function schedule(
  state: CardState,
  grade: Grade,
  now: Date = new Date(),
): Scheduled {
  if (grade === 'again') {
    return {
      intervalDays: 0,
      ease: clampEase(state.ease - 0.2),
      reps: 0,
      lapses: state.lapses + 1,
      dueAt: new Date(now.getTime() + RELEARN_MINUTES * MINUTE_MS),
    };
  }

  const reps = state.reps + 1;
  let ease = state.ease;
  let intervalDays: number;

  if (grade === 'hard') {
    ease = state.ease - 0.15;
    // Une carte difficile progresse, mais lentement : la répéter à l'identique
    // la laisserait bloquée au même intervalle indéfiniment.
    intervalDays = state.intervalDays === 0 ? 1 : state.intervalDays * 1.2;
  } else {
    if (grade === 'easy') ease = state.ease + 0.15;
    // Les deux premières réussites suivent un palier fixe : multiplier un
    // intervalle nul ou minuscule ne donnerait rien d'exploitable.
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = 3;
    else intervalDays = state.intervalDays * ease;
    if (grade === 'easy') intervalDays *= 1.3;
  }

  return {
    intervalDays: clampInterval(Math.max(1, intervalDays)),
    ease: clampEase(ease),
    reps,
    lapses: state.lapses,
    dueAt: new Date(now.getTime() + clampInterval(Math.max(1, intervalDays)) * DAY_MS),
  };
}

/** Note déduite d'une réponse d'exercice, quand l'apprenant n'en choisit pas. */
export function gradeFromAnswer(correct: boolean, firstTry: boolean): Grade {
  if (!correct) return 'again';
  return firstTry ? 'good' : 'hard';
}
