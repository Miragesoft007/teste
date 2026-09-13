import { lexemeById } from './lexicon';
import { toneAt } from './pinyin';
import type {
  ChooseHanzi,
  ChooseMeaning,
  Exercise,
  Lesson,
  ListenChoose,
  MatchPairs,
  Tone,
  TonePick,
} from './types';

/**
 * Fabriques d'exercices mécaniques (QCM, appariement, tons).
 *
 * Les leurres restent explicites : un leurre tiré au hasard donne des questions
 * triviales (« 会议 » contre « paiement ») qui n'apprennent rien. Chaque appel
 * choisit des distracteurs plausibles.
 */

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${(counter += 1)}`;

export const meaning = (
  lexemeId: string,
  distractors: string[],
): ChooseMeaning => ({
  kind: 'choose_meaning',
  id: nextId('cm'),
  lexemeId,
  distractors,
});

export const hanzi = (lexemeId: string, distractors: string[]): ChooseHanzi => ({
  kind: 'choose_hanzi',
  id: nextId('ch'),
  lexemeId,
  distractors,
});

export const listen = (
  lexemeId: string,
  distractors: string[],
): ListenChoose => ({
  kind: 'listen_choose',
  id: nextId('lc'),
  lexemeId,
  distractors,
});

export const tone = (
  lexemeId: string,
  syllableIndex: number,
  answer: Tone,
): TonePick => ({
  kind: 'tone_pick',
  id: nextId('tp'),
  lexemeId,
  syllableIndex,
  answer,
});

export const pairs = (lexemeIds: string[]): MatchPairs => ({
  kind: 'match_pairs',
  id: nextId('mp'),
  lexemeIds,
});

/**
 * Compose une leçon d'acquisition à partir d'une liste de mots.
 *
 * Les leçons du socle débutant sont du vocabulaire pur : écrire à la main
 * quatre exercices pour chacun des cent mots produirait surtout des erreurs de
 * recopie. Ici, la forme des exercices est générée, mais les leurres viennent
 * du même champ sémantique (le `pool` de l'unité) — un leurre tiré au hasard
 * donne des questions triviales qui n'apprennent rien.
 *
 * Le ton des exercices de tonalité est déduit du pinyin, jamais saisi : la
 * seule source de vérité reste l'entrée du lexique.
 */
export function drill(spec: {
  id: string;
  title: string;
  subtitle: string;
  xp?: number;
  lexemeIds: string[];
  /** Identifiants dans lesquels puiser les leurres, en plus de la leçon. */
  pool?: string[];
  /** Exercices écrits à la main, ajoutés avant l'appariement final. */
  extra?: Exercise[];
}): Lesson {
  const ids = spec.lexemeIds;
  const poolIds = [...new Set([...ids, ...(spec.pool ?? [])])];

  /** Trois leurres distincts de la bonne réponse, pris dans le pool. */
  const decoys = (answerId: string, field: 'fr' | 'hanzi'): string[] => {
    const answer = lexemeById.get(answerId)?.[field];
    const start = poolIds.indexOf(answerId);
    const out: string[] = [];
    for (let step = 1; step < poolIds.length && out.length < 3; step += 1) {
      const candidate = lexemeById.get(poolIds[(start + step) % poolIds.length]!);
      const value = candidate?.[field];
      if (value && value !== answer && !out.includes(value)) out.push(value);
    }
    return out;
  };

  const exercises: Exercise[] = [];

  ids.forEach((lexemeId, index) => {
    if (!lexemeById.has(lexemeId)) return;
    // On alterne les trois formes : voir le sens, voir le caractère, entendre.
    // Un même mot n'est donc jamais testé deux fois de la même façon.
    if (index % 3 === 0) exercises.push(meaning(lexemeId, decoys(lexemeId, 'fr')));
    else if (index % 3 === 1) exercises.push(listen(lexemeId, decoys(lexemeId, 'hanzi')));
    else exercises.push(hanzi(lexemeId, decoys(lexemeId, 'hanzi')));
  });

  // Un exercice de ton par leçon, sur le premier mot qui en porte un audible.
  const toned = ids.find((lexemeId) => {
    const lexeme = lexemeById.get(lexemeId);
    return lexeme ? toneAt(lexeme.pinyin, 0) !== 5 : false;
  });
  if (toned) {
    const lexeme = lexemeById.get(toned)!;
    exercises.push(tone(toned, 0, toneAt(lexeme.pinyin, 0) as Tone));
  }

  if (spec.extra) exercises.push(...spec.extra);

  // L'appariement final fait revoir d'un coup le lexique de la leçon.
  const pairable = ids.filter((lexemeId) => lexemeById.has(lexemeId)).slice(0, 4);
  if (pairable.length >= 2) exercises.push(pairs(pairable));

  return {
    id: spec.id,
    title: spec.title,
    subtitle: spec.subtitle,
    xp: spec.xp ?? 10 + ids.length * 2,
    lexemeIds: ids,
    exercises,
  };
}
