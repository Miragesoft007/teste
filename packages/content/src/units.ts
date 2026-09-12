import { hanzi, listen, meaning, pairs, tone } from './builders';
import type { BuildSentence, DialogueChoice, Unit } from './types';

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

// — Mises en situation ————————————————————————————————————————
// Toutes les options sont grammaticalement correctes ; seule la pragmatique
// professionnelle les départage. C'est là que se joue l'écart avec un cours
// de langue généraliste.

const cardExchange: DialogueChoice = {
  kind: 'dialogue_choice',
  id: 'dc-cartes',
  situation:
    'Premier rendez-vous chez un fournisseur. Le directeur général vous tend sa carte à deux mains.',
  line: {
    speaker: '王总',
    hanzi: '这是我的名片，请多关照。',
    pinyin: 'Zhè shì wǒ de míngpiàn, qǐng duō guānzhào.',
    fr: 'Voici ma carte, merci de votre bienveillance.',
  },
  options: [
    {
      hanzi: '谢谢王总，这是我的名片。',
      pinyin: 'Xièxie Wáng zǒng, zhè shì wǒ de míngpiàn.',
      fr: 'Merci directeur Wang, voici la mienne.',
      correct: true,
      why: 'Vous remerciez, vous utilisez son titre abrégé (王总), et vous rendez la carte immédiatement — l’échange est réciproque et simultané.',
    },
    {
      hanzi: '你好，王先生。',
      pinyin: 'Nǐ hǎo, Wáng xiānsheng.',
      fr: 'Bonjour, Monsieur Wang.',
      correct: false,
      why: 'Appeler 先生 quelqu’un qui porte le titre de 总经理 le rétrograde. En Chine on s’adresse aux gens par leur fonction : 王总.',
    },
    {
      hanzi: '好的，谢谢。',
      pinyin: 'Hǎo de, xièxie.',
      fr: 'D’accord, merci.',
      correct: false,
      why: 'Correct mais vous ne rendez pas votre carte. L’échange asymétrique suggère que vous ne cherchez pas la relation.',
    },
  ],
};

const roleIntro: DialogueChoice = {
  kind: 'dialogue_choice',
  id: 'dc-fonction',
  situation:
    'Un client vous demande ce que vous faites exactement dans votre entreprise.',
  line: {
    speaker: '客户',
    hanzi: '请问您在公司负责什么？',
    pinyin: 'Qǐngwèn nín zài gōngsī fùzé shénme?',
    fr: 'De quoi êtes-vous responsable dans votre entreprise ?',
  },
  options: [
    {
      hanzi: '我负责亚洲市场，主要是客户关系。',
      pinyin: 'Wǒ fùzé Yàzhōu shìchǎng, zhǔyào shì kèhù guānxì.',
      fr: 'Je m’occupe du marché asiatique, surtout la relation client.',
      correct: true,
      why: '负责 + périmètre, puis une précision. C’est la structure attendue : on situe son pouvoir de décision sans se vanter.',
    },
    {
      hanzi: '我是老板。',
      pinyin: 'Wǒ shì lǎobǎn.',
      fr: 'Je suis le patron.',
      correct: false,
      why: '老板 est familier — on l’emploie pour parler de son patron, pas de soi devant un client. Donnez votre titre officiel.',
    },
    {
      hanzi: '什么都做一点。',
      pinyin: 'Shénme dōu zuò yìdiǎn.',
      fr: 'Un peu de tout.',
      correct: false,
      why: 'L’auto-dépréciation est valorisée entre proches, mais devant un client elle brouille la question centrale : avez-vous le pouvoir de signer ?',
    },
  ],
};

const proposeSlot: DialogueChoice = {
  kind: 'dialogue_choice',
  id: 'dc-creneau',
  situation:
    'Le directeur général d’un client propose de se revoir la semaine prochaine. À vous de caler le créneau.',
  line: {
    speaker: '李总',
    hanzi: '下星期我们见个面吧。',
    pinyin: 'Xià xīngqī wǒmen jiàn ge miàn ba.',
    fr: 'Voyons-nous la semaine prochaine.',
  },
  options: [
    {
      hanzi: '好的，您星期二下午方便吗？',
      pinyin: 'Hǎo de, nín xīngqī’èr xiàwǔ fāngbiàn ma?',
      fr: 'Très bien, mardi après-midi vous conviendrait ?',
      correct: true,
      why: 'Vous proposez un créneau précis mais la question 方便吗 laisse la décision au supérieur. C’est l’équilibre exact attendu.',
    },
    {
      hanzi: '星期二下午三点，会议室。',
      pinyin: 'Xīngqī’èr xiàwǔ sān diǎn, huìyìshì.',
      fr: 'Mardi 15 h, salle de réunion.',
      correct: false,
      why: 'Aucune marge de refus. Imposer l’horaire à un client ou un aîné inverse la hiérarchie implicite.',
    },
    {
      hanzi: '随便，您定吧。',
      pinyin: 'Suíbiàn, nín dìng ba.',
      fr: 'Peu importe, décidez.',
      correct: false,
      why: '随便 sonne désinvolte et reporte tout le travail sur l’autre. Déférence ne veut pas dire passivité.',
    },
  ],
};

const softNo: DialogueChoice = {
  kind: 'dialogue_choice',
  id: 'dc-considerer',
  situation:
    'Vous venez de présenter votre devis. Le client ne dit ni oui ni non.',
  line: {
    speaker: '客户',
    hanzi: '价格我们考虑一下，再联系您。',
    pinyin: 'Jiàgé wǒmen kǎolǜ yíxià, zài liánxì nín.',
    fr: 'Nous allons réfléchir au prix, nous vous recontacterons.',
  },
  options: [
    {
      hanzi: '好的，我把详细报价发给您，下周再跟进。',
      pinyin: 'Hǎo de, wǒ bǎ xiángxì bàojià fā gěi nín, xià zhōu zài gēnjìn.',
      fr: 'Entendu, je vous envoie le devis détaillé et je reviens vers vous la semaine prochaine.',
      correct: true,
      why: '考虑一下 est souvent un refus poli. Vous l’acceptez sans forcer, mais vous fixez vous-même la relance : le dossier reste vivant.',
    },
    {
      hanzi: '所以您同意这个价格吗？',
      pinyin: 'Suǒyǐ nín tóngyì zhège jiàgé ma?',
      fr: 'Donc vous acceptez ce prix ?',
      correct: false,
      why: 'Vous exigez un oui ou un non frontal. Contraindre l’autre à refuser explicitement lui fait perdre la face — et vous coûte la relation.',
    },
    {
      hanzi: '好的，我等您的消息。',
      pinyin: 'Hǎo de, wǒ děng nín de xiāoxi.',
      fr: 'Très bien, j’attends de vos nouvelles.',
      correct: false,
      why: 'Poli mais passif. Si 考虑一下 signifie non, attendre revient à laisser mourir l’affaire sans jamais l’avoir su.',
    },
  ],
};

export const units: Unit[] = [
  {
    id: 'u1',
    order: 1,
    title: 'Première rencontre',
    titleZh: '初次见面',
    subtitle: 'Se présenter, échanger les cartes, employer les titres',
    scene: 'handshake',
    accent: '#C8452F',
    lessons: [
      {
        id: 'u1l1',
        title: 'Aborder quelqu’un',
        subtitle: 'Le vouvoiement et la question du nom',
        xp: 20,
        lexemeIds: ['nin-hao', 'qingwen', 'guixing', 'wo-xing'],
        exercises: [
          meaning('nin-hao', ['au revoir', 'merci beaucoup', 'excusez-moi']),
          tone('nin-hao', 0, 2),
          hanzi('qingwen', ['请坐', '清问', '请进']),
          meaning('guixing', [
            'votre entreprise',
            'votre bureau',
            'votre fonction',
          ]),
          listen('wo-xing', ['我想', '我信', '我行']),
          sentence(
            'bs-u1l1',
            'Bonjour, puis-je vous demander votre nom de famille ?',
            ['您好', '请问', '您', '贵姓'],
            'Nín hǎo, qǐngwèn nín guìxìng?',
            'Bonjour, quel est votre nom de famille ?',
            ['你好', '什么', '叫'],
          ),
          pairs(['nin-hao', 'qingwen', 'guixing', 'wo-xing']),
        ],
      },
      {
        id: 'u1l2',
        title: 'La carte de visite',
        subtitle: 'Entreprise, titres, hiérarchie',
        xp: 25,
        lexemeIds: ['mingpian', 'gongsi', 'jingli', 'zongjingli'],
        exercises: [
          meaning('mingpian', ['passeport', 'facture', 'brochure']),
          meaning('zongjingli', [
            'chef d’équipe',
            'comptable',
            'assistant de direction',
          ]),
          hanzi('gongsi', ['工厂', '公园', '公斤']),
          tone('jingli', 1, 3),
          sentence(
            'bs-u1l2',
            'Voici ma carte de visite.',
            ['这', '是', '我的', '名片'],
            'Zhè shì wǒ de míngpiàn.',
            'Voici ma carte de visite.',
            ['那', '你的', '公司'],
          ),
          cardExchange,
          pairs(['mingpian', 'gongsi', 'jingli', 'zongjingli']),
        ],
      },
      {
        id: 'u1l3',
        title: 'Les formules d’usage',
        subtitle: 'Ce qui se dit toujours, et qu’on ne traduit pas',
        xp: 25,
        lexemeIds: ['xiansheng', 'nushi', 'renshi-gaoxing', 'duo-guanzhao'],
        exercises: [
          meaning('nushi', ['jeune fille', 'épouse', 'collègue']),
          meaning('duo-guanzhao', [
            'à bientôt',
            'bon voyage',
            'toutes mes excuses',
          ]),
          listen('renshi-gaoxing', ['您好吗', '好久不见', '再见']),
          hanzi('xiansheng', ['小生', '先前', '医生']),
          sentence(
            'bs-u1l3',
            'Enchanté, merci de votre bienveillance.',
            ['认识您很高兴', '请多关照'],
            'Rènshi nín hěn gāoxìng, qǐng duō guānzhào.',
            'Enchanté de vous connaître, merci de votre bienveillance.',
            ['再见', '对不起'],
          ),
          pairs(['xiansheng', 'nushi', 'renshi-gaoxing', 'duo-guanzhao']),
        ],
      },
    ],
  },
  {
    id: 'u2',
    order: 2,
    title: 'L’entreprise',
    titleZh: '公司与职位',
    subtitle: 'Services, fonctions, périmètre de responsabilité',
    scene: 'office',
    accent: '#2F6FB5',
    lessons: [
      {
        id: 'u2l1',
        title: 'Les services',
        subtitle: 'Ventes, marketing, finance',
        xp: 20,
        lexemeIds: ['bumen', 'xiaoshou', 'shichang', 'caiwu'],
        exercises: [
          meaning('bumen', ['immeuble', 'succursale', 'réunion']),
          meaning('caiwu', ['logistique', 'juridique', 'production']),
          hanzi('xiaoshou', ['销毁', '消瘦', '小手']),
          tone('shichang', 0, 4),
          listen('bumen', ['部分', '专门', '本部']),
          pairs(['bumen', 'xiaoshou', 'shichang', 'caiwu']),
        ],
      },
      {
        id: 'u2l2',
        title: 'Dire ce dont on s’occupe',
        subtitle: 'Le verbe 负责 et le périmètre',
        xp: 25,
        lexemeIds: ['fuze', 'kehu', 'chanpin', 'jieshao'],
        exercises: [
          meaning('fuze', ['travailler dur', 'diriger une réunion', 'démissionner']),
          meaning('kehu', ['fournisseur', 'concurrent', 'actionnaire']),
          hanzi('chanpin', ['产量', '成品', '产业']),
          sentence(
            'bs-u2l2',
            'Je suis responsable du service commercial.',
            ['我', '负责', '销售', '部门'],
            'Wǒ fùzé xiāoshòu bùmén.',
            'Je suis responsable du service commercial.',
            ['你', '介绍', '客户'],
          ),
          roleIntro,
          pairs(['fuze', 'kehu', 'chanpin', 'jieshao']),
        ],
      },
      {
        id: 'u2l3',
        title: 'La taille du groupe',
        subtitle: 'Siège, usines, collègues',
        xp: 20,
        lexemeIds: ['gongchang', 'zongbu', 'tongshi'],
        exercises: [
          meaning('zongbu', ['entrepôt', 'filiale', 'chantier']),
          meaning('tongshi', ['patron', 'stagiaire', 'voisin']),
          hanzi('gongchang', ['工场', '广场', '公厂']),
          tone('zongbu', 0, 3),
          listen('tongshi', ['同时', '通知', '同学']),
          pairs(['gongchang', 'zongbu', 'tongshi']),
        ],
      },
    ],
  },
  {
    id: 'u3',
    order: 3,
    title: 'Organiser une réunion',
    titleZh: '安排会议',
    subtitle: 'Proposer, confirmer, reporter un créneau',
    scene: 'boardroom',
    accent: '#1F8A70',
    lessons: [
      {
        id: 'u3l1',
        title: 'Proposer un horaire',
        subtitle: 'Jours, heures, moment de la journée',
        xp: 20,
        lexemeIds: ['huiyi', 'kaihui', 'mingtian', 'xiawu', 'dian'],
        exercises: [
          meaning('kaihui', ['partir en voyage', 'appeler un client', 'signer']),
          meaning('xiawu', ['le matin', 'le soir', 'midi']),
          hanzi('huiyi', ['回忆', '会意', '汇议']),
          tone('mingtian', 0, 2),
          sentence(
            'bs-u3l1',
            'La réunion est demain à 15 h.',
            ['明天', '下午', '三点', '开会'],
            'Míngtiān xiàwǔ sān diǎn kāihuì.',
            'On se réunit demain à 15 h.',
            ['昨天', '上午', '会议室'],
          ),
          pairs(['huiyi', 'kaihui', 'mingtian', 'xiawu']),
        ],
      },
      {
        id: 'u3l2',
        title: 'Confirmer ou reporter',
        subtitle: 'La politesse du créneau',
        xp: 25,
        lexemeIds: ['anpai', 'fangbian', 'queren', 'tuichi'],
        exercises: [
          meaning('tuichi', ['annuler', 'avancer', 'accepter']),
          meaning('fangbian', ['occupé', 'rapide', 'gratuit']),
          hanzi('queren', ['确定', '却认', '确实']),
          listen('anpai', ['安全', '排队', '牌子']),
          sentence(
            'bs-u3l2',
            'Demain après-midi vous conviendrait-il ?',
            ['您', '明天', '下午', '方便', '吗'],
            'Nín míngtiān xiàwǔ fāngbiàn ma?',
            'Demain après-midi vous conviendrait ?',
            ['我', '昨天', '有空'],
          ),
          proposeSlot,
          pairs(['anpai', 'fangbian', 'queren', 'tuichi']),
        ],
      },
      {
        id: 'u3l3',
        title: 'Le jour J',
        subtitle: 'Salle, ordre du jour, participants',
        xp: 20,
        lexemeIds: ['richeng', 'canjia', 'huiyishi'],
        exercises: [
          meaning('richeng', ['calendrier mural', 'compte rendu', 'trajet']),
          meaning('canjia', ['organiser', 'annuler', 'présider']),
          hanzi('huiyishi', ['办公室', '教室', '会客室']),
          tone('canjia', 0, 1),
          pairs(['richeng', 'canjia', 'huiyishi']),
        ],
      },
    ],
  },
  {
    id: 'u4',
    order: 4,
    title: 'Devis et négociation',
    titleZh: '报价与谈判',
    subtitle: 'Prix, remises, commandes, signaux de refus',
    scene: 'negotiation',
    accent: '#C98A1B',
    lessons: [
      {
        id: 'u4l1',
        title: 'Parler prix',
        subtitle: 'Devis, « trop cher », remises',
        xp: 25,
        lexemeIds: ['jiage', 'baojia', 'gui', 'zhekou'],
        exercises: [
          meaning('baojia', ['facture', 'budget', 'acompte']),
          meaning('zhekou', ['taxe', 'acompte', 'pénalité']),
          hanzi('jiage', ['价值', '假隔', '价钱']),
          tone('gui', 0, 4),
          sentence(
            'bs-u4l1',
            'Ce prix est vraiment trop élevé.',
            ['这个', '价格', '太', '贵', '了'],
            'Zhège jiàgé tài guì le.',
            'Ce prix est trop cher.',
            ['那个', '便宜', '很'],
          ),
          pairs(['jiage', 'baojia', 'gui', 'zhekou']),
        ],
      },
      {
        id: 'u4l2',
        title: 'La commande',
        subtitle: 'Quantités, livraison, paiement',
        xp: 25,
        lexemeIds: ['shuliang', 'dingdan', 'jiaohuo', 'fukuan'],
        exercises: [
          meaning('jiaohuo', ['stockage', 'douane', 'emballage']),
          meaning('fukuan', ['rembourser', 'emprunter', 'facturer']),
          hanzi('dingdan', ['订金', '定单', '账单']),
          listen('shuliang', ['质量', '数字', '重量']),
          sentence(
            'bs-u4l2',
            'Nous devons confirmer la date de livraison.',
            ['我们', '需要', '确认', '交货', '时间'],
            'Wǒmen xūyào quèrèn jiāohuò shíjiān.',
            'Nous devons confirmer la date de livraison.',
            ['你们', '推迟', '价格'],
          ),
          pairs(['shuliang', 'dingdan', 'jiaohuo', 'fukuan']),
        ],
      },
      {
        id: 'u4l3',
        title: 'Conclure',
        subtitle: 'Contrat, conditions — et le refus poli',
        xp: 30,
        lexemeIds: ['hetong', 'tanpan', 'tiaojian', 'kaolu'],
        exercises: [
          meaning('hetong', ['réunion', 'garantie', 'partenariat']),
          meaning('kaolu', ['refuser', 'accepter', 'signer']),
          hanzi('tiaojian', ['条约', '条例', '件条']),
          tone('tanpan', 0, 2),
          softNo,
          pairs(['hetong', 'tanpan', 'tiaojian', 'kaolu']),
        ],
      },
    ],
  },
];
