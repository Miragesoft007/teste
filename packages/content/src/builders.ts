import type {
  ChooseHanzi,
  ChooseMeaning,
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
