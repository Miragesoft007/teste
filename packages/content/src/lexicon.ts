import { basicLexemes } from './lexemes-basics';
import { businessLexemes } from './lexemes';
import type { Lexeme } from './types';

/**
 * Lexique complet, dans l'ordre d'apprentissage.
 *
 * Le socle débutant vient d'abord : c'est aussi l'ordre dans lequel la séance
 * quotidienne introduit les mots nouveaux. Un débutant complet rencontre donc
 * 你好 avant 请多关照, sans avoir à choisir.
 */
export const lexemes: Lexeme[] = [...basicLexemes, ...businessLexemes];

export const lexemeById: ReadonlyMap<string, Lexeme> = new Map(
  lexemes.map((l) => [l.id, l]),
);

/** Rang d'un lexème dans l'ordre d'apprentissage. */
export const lexemeOrder: ReadonlyMap<string, number> = new Map(
  lexemes.map((l, index) => [l.id, index]),
);
