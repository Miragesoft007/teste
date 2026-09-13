import type { Tone } from './types';

/**
 * Lecture des tons depuis le pinyin.
 *
 * Le ton est déjà écrit dans le pinyin sous forme de diacritique : le déduire
 * plutôt que le ressaisir à la main supprime toute une classe d'erreurs de
 * contenu, et permet de vérifier par test les exercices écrits à la main.
 */

const TONE_MARKS: Record<string, Tone> = {};
for (const [tone, vowels] of [
  [1, 'āēīōūǖ'],
  [2, 'áéíóúǘ'],
  [3, 'ǎěǐǒǔǚ'],
  [4, 'àèìòùǜ'],
] as const) {
  for (const vowel of vowels) TONE_MARKS[vowel] = tone as Tone;
}

/**
 * Découpe un pinyin en syllabes.
 *
 * Les syllabes sont séparées par une espace ou une apostrophe (xīng'qī) ; le
 * lexique est écrit ainsi. Un pinyin collé ne peut pas être découpé de façon
 * fiable — « xian » est soit xi-an soit xian — donc on ne tente pas.
 */
export function splitSyllables(pinyin: string): string[] {
  return pinyin
    .split(/[\s’']+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Ton d'une syllabe isolée ; 5 (neutre) si elle ne porte aucune marque. */
export function toneOfSyllable(syllable: string): Tone {
  for (const char of syllable) {
    const tone = TONE_MARKS[char];
    if (tone) return tone;
  }
  return 5;
}

/**
 * Ton de la n-ième syllabe d'un mot, ou `undefined` si l'index sort du mot.
 * Renvoyer `undefined` plutôt que 5 permet de distinguer « ton neutre » de
 * « syllabe inexistante » — la validation du contenu s'appuie dessus.
 */
export function toneAt(pinyin: string, syllableIndex: number): Tone | undefined {
  const syllable = splitSyllables(pinyin)[syllableIndex];
  return syllable === undefined ? undefined : toneOfSyllable(syllable);
}
