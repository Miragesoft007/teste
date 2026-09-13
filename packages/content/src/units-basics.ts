import { drill } from './builders';
import type { BuildSentence, DialogueChoice, Unit } from './types';

/**
 * Parcours débutant — de « je ne connais pas un mot » à des phrases simples.
 *
 * Il précède le chinois des affaires et n'est pas optionnel : sans les
 * pronoms, les nombres et la négation, une formule comme 您明天方便吗 n'est
 * qu'une suite de dessins.
 */

const sentence = (
  id: string,
  prompt: string,
  answer: string[],
  pinyin: string,
  fr: string,
  distractors: string[],
): BuildSentence => ({
  kind: 'build_sentence',
  id,
  prompt,
  answer,
  pinyin,
  fr,
  distractors,
});

/** Le tutoiement est une décision, pas un défaut — dès la première leçon. */
const tuVousChoice: DialogueChoice = {
  kind: 'dialogue_choice',
  id: 'dc-tu-vous',
  situation:
    'On vous présente le directeur d’une entreprise partenaire. Il a une trentaine d’années de plus que vous et vous salue le premier.',
  line: {
    speaker: '王经理',
    hanzi: '你好！',
    pinyin: 'Nǐ hǎo!',
    fr: 'Bonjour !',
  },
  options: [
    {
      hanzi: '您好，王经理。',
      pinyin: 'Nín hǎo, Wáng jīng lǐ.',
      fr: 'Bonjour, directeur Wang.',
      correct: true,
      why: 'Il vous dit 你, vous répondez 您 : l’asymétrie est normale et attendue. Son âge et sa fonction appellent le pronom de respect, et vous l’appelez par son titre.',
    },
    {
      hanzi: '你好，王！',
      pinyin: 'Nǐ hǎo, Wáng!',
      fr: 'Salut, Wang !',
      correct: false,
      why: 'On n’appelle jamais quelqu’un par son seul nom de famille. Il faut un titre (王经理) ou une formule de politesse (王先生).',
    },
    {
      hanzi: '嗨！',
      pinyin: 'Hāi!',
      fr: 'Hey !',
      correct: false,
      why: 'Emprunté à l’anglais, réservé aux amis proches et aux jeunes. Dans un cadre professionnel, c’est déplacé.',
    },
  ],
};

const F1 = ['ma-mere', 'ma-chanvre', 'ma-cheval', 'ma-insulter'];
const F1B = ['ni-hao', 'xiexie', 'zaijian', 'qing', 'hao', 'bu-keqi', 'duibuqi', 'meiguanxi'];
const F2A = ['wo', 'ni', 'ta-il', 'ta-elle', 'women', 'nimen', 'tamen'];
const F2B = ['shi', 'bu', 'de-possession', 'hen'];
const F2C = ['jiao', 'mingzi', 'zhongguo', 'faguo', 'ren', 'zhongguoren', 'faguoren'];
const F2D = ['shuo', 'zhongwen', 'hui', 'pengyou', 'laoshi', 'xuesheng'];
const F3A = ['yi', 'er', 'san', 'si', 'wu', 'liu', 'qi-sept', 'ba-huit', 'jiu-neuf', 'shi-dix'];
const F3B = ['ling', 'bai', 'qian-mille', 'wan', 'liang', 'ge'];
const F3C = ['ji', 'duoshao', 'qian-argent', 'kuai', 'yuan-monnaie', 'sui'];
const F4A = ['jintian', 'mingtian', 'zuotian', 'xianzai', 'xingqi', 'xingqiyi'];
const F4B = ['nian', 'yue-mois', 'hao-date'];
const F4C = ['zaoshang', 'zhongwu', 'wanshang', 'ban-demi', 'fen-minute', 'xiaoshi', 'shijian'];
const F5A = ['you', 'meiyou', 'yao', 'xiang'];
const F5B = ['qu', 'lai', 'zai', 'zhu'];
const F5C = ['chi', 'he-boire', 'kan', 'zuo-faire', 'mai-acheter', 'mai-vendre', 'gei'];
const F5D = ['neng', 'keyi', 'zhidao', 'gongzuo', 'xuexi'];
const F6A = ['ma-question', 'shenme', 'shei', 'ne'];
const F6B = ['nali', 'shenmeshihou', 'weishenme', 'zenme', 'nage'];

export const basicUnits: Unit[] = [
  {
    id: 'f1',
    order: 1,
    title: 'Les sons et les tons',
    titleZh: '发音与声调',
    subtitle: 'Quatre tons, et les mots qu’on dit tous les jours',
    scene: 'sounds',
    accent: '#7B4FA8',
    lessons: [
      drill({
        id: 'f1l1',
        title: 'Les quatre tons',
        subtitle: 'Une seule syllabe, quatre sens différents',
        lexemeIds: F1,
        pool: F1,
      }),
      drill({
        id: 'f1l2',
        title: 'Bonjour, merci, au revoir',
        subtitle: 'Les mots qu’on emploie dès la première minute',
        lexemeIds: ['ni-hao', 'xiexie', 'zaijian', 'hao', 'qing'],
        pool: F1B,
        extra: [tuVousChoice],
      }),
      drill({
        id: 'f1l3',
        title: 'S’excuser',
        subtitle: 'Pardon, de rien, ce n’est pas grave',
        lexemeIds: ['duibuqi', 'meiguanxi', 'bu-keqi'],
        pool: F1B,
      }),
    ],
  },
  {
    id: 'f2',
    order: 2,
    title: 'Moi et toi',
    titleZh: '我和你',
    subtitle: 'Pronoms, verbe être, se présenter',
    scene: 'handshake',
    accent: '#2F6FB5',
    lessons: [
      drill({
        id: 'f2l1',
        title: 'Les pronoms',
        subtitle: 'Je, tu, il, nous, vous, ils',
        lexemeIds: F2A,
        pool: F2A,
      }),
      drill({
        id: 'f2l2',
        title: 'Être, ne pas être',
        subtitle: 'Le verbe 是 et la négation',
        lexemeIds: F2B,
        pool: [...F2A, ...F2B],
        extra: [
          sentence(
            'bs-f2l2',
            'Je suis français.',
            ['我', '是', '法国人'],
            'Wǒ shì Fǎ guó rén.',
            'Je suis français.',
            ['你', '不', '中国人'],
          ),
        ],
      }),
      drill({
        id: 'f2l3',
        title: 'Dire son nom',
        subtitle: 'S’appeler, nationalité, pays',
        lexemeIds: F2C,
        pool: [...F2C, ...F2D],
        extra: [
          sentence(
            'bs-f2l3',
            'Comment t’appelles-tu ?',
            ['你', '叫', '什么', '名字'],
            'Nǐ jiào shén me míng zi?',
            'Comment t’appelles-tu ?',
            ['我', '是', '谁'],
          ),
        ],
      }),
      drill({
        id: 'f2l4',
        title: 'Parler chinois',
        subtitle: 'Langue, amis, professeur, étudiant',
        lexemeIds: F2D,
        pool: [...F2C, ...F2D],
        extra: [
          sentence(
            'bs-f2l4',
            'Je ne sais pas parler chinois.',
            ['我', '不', '会', '说', '中文'],
            'Wǒ bú huì shuō Zhōng wén.',
            'Je ne sais pas parler chinois.',
            ['你', '很', '朋友'],
          ),
        ],
      }),
    ],
  },
  {
    id: 'f3',
    order: 3,
    title: 'Les nombres',
    titleZh: '数字',
    subtitle: 'Compter, dire un prix, donner son âge',
    scene: 'numbers',
    accent: '#C98A1B',
    lessons: [
      drill({
        id: 'f3l1',
        title: 'De un à dix',
        subtitle: 'Les dix chiffres à connaître par cœur',
        lexemeIds: F3A,
        pool: F3A,
      }),
      drill({
        id: 'f3l2',
        title: 'Les grands nombres',
        subtitle: 'Cent, mille, et la tranche de dix mille',
        lexemeIds: F3B,
        pool: [...F3A, ...F3B],
      }),
      drill({
        id: 'f3l3',
        title: 'Combien ça coûte',
        subtitle: 'Demander un prix, dire son âge',
        lexemeIds: F3C,
        pool: [...F3B, ...F3C],
        extra: [
          sentence(
            'bs-f3l3',
            'Je voudrais en acheter deux.',
            ['我', '想', '买', '两个'],
            'Wǒ xiǎng mǎi liǎng ge.',
            'Je voudrais en acheter deux.',
            ['你', '卖', '二个'],
          ),
        ],
      }),
    ],
  },
  {
    id: 'f4',
    order: 4,
    title: 'Le temps',
    titleZh: '时间',
    subtitle: 'Jours, dates, heures — dans l’ordre chinois',
    scene: 'calendar',
    accent: '#1F8A70',
    lessons: [
      drill({
        id: 'f4l1',
        title: 'Aujourd’hui, demain, hier',
        subtitle: 'Se repérer dans la semaine',
        lexemeIds: F4A,
        pool: [...F4A, ...F4C],
        extra: [
          sentence(
            'bs-f4l1',
            'Aujourd’hui, c’est lundi.',
            ['今天', '星期一'],
            'Jīn tiān xīng qī yī.',
            'Aujourd’hui, c’est lundi.',
            ['昨天', '现在'],
          ),
        ],
      }),
      drill({
        id: 'f4l2',
        title: 'Les dates',
        subtitle: 'Année, mois, jour — du plus grand au plus petit',
        lexemeIds: F4B,
        pool: [...F4A, ...F4B],
      }),
      drill({
        id: 'f4l3',
        title: 'Les moments de la journée',
        subtitle: 'Matin, midi, soir, et l’heure qu’il est',
        lexemeIds: F4C,
        pool: [...F4B, ...F4C],
      }),
    ],
  },
  {
    id: 'f5',
    order: 5,
    title: 'Les verbes essentiels',
    titleZh: '常用动词',
    subtitle: 'Avoir, vouloir, aller, faire — le socle des phrases',
    scene: 'office',
    accent: '#C8452F',
    lessons: [
      drill({
        id: 'f5l1',
        title: 'Avoir et vouloir',
        subtitle: 'La seule négation irrégulière du chinois',
        lexemeIds: F5A,
        pool: [...F5A, ...F5D],
      }),
      drill({
        id: 'f5l2',
        title: 'Aller, venir, se trouver',
        subtitle: 'Se situer dans l’espace',
        lexemeIds: F5B,
        pool: [...F5A, ...F5B],
      }),
      drill({
        id: 'f5l3',
        title: 'Les gestes du quotidien',
        subtitle: 'Manger, boire, acheter, vendre',
        lexemeIds: F5C,
        pool: F5C,
      }),
      drill({
        id: 'f5l4',
        title: 'Pouvoir et savoir',
        subtitle: 'Capacité, permission, connaissance',
        lexemeIds: F5D,
        pool: [...F5C, ...F5D],
      }),
    ],
  },
  {
    id: 'f6',
    order: 6,
    title: 'Poser une question',
    titleZh: '提问',
    subtitle: 'Qui, quoi, où, quand, pourquoi, comment',
    scene: 'boardroom',
    accent: '#5B6B7C',
    lessons: [
      drill({
        id: 'f6l1',
        title: 'La question simple',
        subtitle: 'La particule 吗 et le mot 什么',
        lexemeIds: F6A,
        pool: [...F6A, ...F6B],
      }),
      drill({
        id: 'f6l2',
        title: 'Où, quand, pourquoi',
        subtitle: 'Les mots interrogatifs restent à leur place',
        lexemeIds: F6B,
        pool: [...F6A, ...F6B],
      }),
    ],
  },
];
