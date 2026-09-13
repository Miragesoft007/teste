/**
 * Modèle de contenu pédagogique — chinois des affaires.
 *
 * Le contenu est une donnée pure (aucune dépendance runtime) : l'API le charge
 * pour peupler la base, le mobile le lit pour rendre les leçons hors-ligne.
 */

/** Registre de langue : déterminant en contexte professionnel chinois. */
export type Register = 'neutral' | 'polite' | 'formal';

/** Scènes illustrées ; chaque unité en choisit une. */
export type SceneKey =
  | 'sounds'
  | 'numbers'
  | 'calendar'
  | 'handshake'
  | 'office'
  | 'boardroom'
  | 'negotiation'
  | 'banquet'
  | 'airport';

/** Une unité lexicale : mot ou expression figée. */
export interface Lexeme {
  id: string;
  hanzi: string;
  pinyin: string;
  /** Traduction française. */
  fr: string;
  register: Register;
  /**
   * Note d'usage professionnel : ce qui distingue un manuel scolaire d'un
   * outil pour négocier. Affichée après la première rencontre du mot.
   */
  note?: string;
}

/** Tons du mandarin ; 5 = ton neutre. */
export type Tone = 1 | 2 | 3 | 4 | 5;

export interface ChooseMeaning {
  kind: 'choose_meaning';
  id: string;
  lexemeId: string;
  /** Traductions leurres, dans la langue de l'apprenant. */
  distractors: string[];
}

export interface ChooseHanzi {
  kind: 'choose_hanzi';
  id: string;
  lexemeId: string;
  /** Hanzi leurres — visuellement ou phonétiquement proches. */
  distractors: string[];
}

export interface ListenChoose {
  kind: 'listen_choose';
  id: string;
  lexemeId: string;
  distractors: string[];
}

export interface TonePick {
  kind: 'tone_pick';
  id: string;
  lexemeId: string;
  /** Index de la syllabe dont on demande le ton (0-based). */
  syllableIndex: number;
  answer: Tone;
}

export interface BuildSentence {
  kind: 'build_sentence';
  id: string;
  /** Consigne en français. */
  prompt: string;
  /** Segments dans l'ordre correct. */
  answer: string[];
  pinyin: string;
  fr: string;
  /** Segments leurres ajoutés à la banque de mots. */
  distractors: string[];
}

export interface MatchPairs {
  kind: 'match_pairs';
  id: string;
  lexemeIds: string[];
}

/**
 * Le cœur de la différenciation « business » : une situation professionnelle,
 * plusieurs réponses grammaticalement correctes, une seule appropriée au
 * registre et aux usages. L'explication enseigne la norme culturelle.
 */
export interface DialogueChoice {
  kind: 'dialogue_choice';
  id: string;
  /** Mise en situation, en français. */
  situation: string;
  /** Réplique de l'interlocuteur. */
  line: { hanzi: string; pinyin: string; fr: string; speaker: string };
  options: Array<{
    hanzi: string;
    pinyin: string;
    fr: string;
    correct: boolean;
    /** Pourquoi cette réponse passe — ou ne passe pas. */
    why: string;
  }>;
}

export type Exercise =
  | ChooseMeaning
  | ChooseHanzi
  | ListenChoose
  | TonePick
  | BuildSentence
  | MatchPairs
  | DialogueChoice;

export type ExerciseKind = Exercise['kind'];

export interface Lesson {
  id: string;
  title: string;
  /** Sous-titre court affiché sur le parcours. */
  subtitle: string;
  xp: number;
  /** Lexèmes introduits par cette leçon. */
  lexemeIds: string[];
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  order: number;
  title: string;
  titleZh: string;
  subtitle: string;
  scene: SceneKey;
  /** Couleur d'accent de l'unité (hex). */
  accent: string;
  lessons: Lesson[];
}

export interface Curriculum {
  version: string;
  lexemes: Lexeme[];
  units: Unit[];
}
