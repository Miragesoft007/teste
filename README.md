# Maijia 迈佳 — le chinois des affaires

Application mobile d'apprentissage du mandarin, **du niveau zéro jusqu'au
chinois des affaires**. On commence par les quatre tons et les pronoms ; on
finit par savoir lire un « nous allons y réfléchir » pour ce qu'il est.

Le rythme est une **séance quotidienne de 20 mots** : chaque mot est d'abord
montré et prononcé, jamais deviné, puis contrôlé dans la foulée et repris par
répétition espacée.

> Ce dépôt contient une première verticale complète et fonctionnelle : parcours,
> leçons jouables, répétition espacée, comptes et progression. Le périmètre
> exact de ce qui est fait et de ce qui reste est détaillé plus bas — rien n'y
> est présenté comme terminé sans l'être.

## Ce qui distingue le produit

**On part vraiment de zéro.** La première leçon enseigne que 妈 麻 马 骂 se
prononcent tous « ma » et que seul le ton les sépare. Viennent ensuite les
pronoms, la négation, les nombres, les dates, les verbes du quotidien et les
mots interrogatifs — six unités de socle avant la première carte de visite.

**Vingt mots par jour, tenus.** L'objectif s'exprime en mots, pas en points :
« 20 mots aujourd'hui » est un engagement lisible, « 30 XP » ne veut rien dire.
La séance puise dans le lexique en suivant l'ordre du parcours, saute ce qui est
déjà connu, et s'arrête quand l'objectif est atteint.

**Les mises en situation.** À chaque unité, une scène professionnelle réelle :
on vous tend une carte de visite, un client dit « nous allons y réfléchir ».
Plusieurs réponses sont grammaticalement correctes ; une seule passe. Chaque
option explique *pourquoi* — registre, hiérarchie, face. C'est là que se joue
la différence entre savoir dire et savoir se conduire.

**Le registre est une donnée de premier ordre.** Chaque mot porte son niveau
(courant / poli / formel) et, quand c'est déterminant, une note d'usage :
pourquoi `您好` et non `你好` face à un client, pourquoi `王总` et non
`王先生`, pourquoi `八折` veut dire −20 % et non −80 %.

**Des illustrations vectorielles, pas des icônes.** Six scènes dessinées
(poignée de main, bureau, salle de réunion, négociation, banquet, déplacement),
composées en SVG : nettes à toute taille, quelques kilo-octets, recolorables par
unité. Une direction artistique d'adulte — encre profonde, papier chaud, cinabre
— parce qu'on ouvre l'application entre deux rendez-vous.

## Démarrer

```bash
npm install

# Backend — crée la base et un compte de démonstration
npm run seed
npm run api            # http://localhost:3000

# Mobile (dans un second terminal)
npm run mobile         # puis scanner le QR code avec Expo Go
```

Compte de démonstration : `demo@maijia.app` / `demo1234`.

Sur appareil physique, `localhost` ne désigne pas votre machine : remplacez
`extra.apiUrl` dans `apps/mobile/app.json` par l'IP de votre poste
(`http://192.168.x.x:3000`).

### Commandes

| Commande | Effet |
| --- | --- |
| `npm test` | Tests du backend, du planificateur et du contenu (47 tests) |
| `npm run typecheck` | Vérifie les trois paquets |
| `npm run seed` | Réinitialise le compte de démonstration |
| `npm run preview:art` | Génère une planche HTML + PNG des illustrations |

## Architecture

```
packages/content   Curriculum : lexique, leçons, exercices (TypeScript pur)
apps/api           Fastify + SQLite — comptes, progression, répétition espacée
apps/mobile        Expo / React Native — parcours, leçons, révisions
tools/preview      Rend les illustrations en SVG statique pour les juger à l'œil
```

**Le contenu est embarqué dans l'application**, pas servi par le réseau : le
parcours s'affiche et les leçons se jouent hors connexion. Seule la progression
est distante, et son absence dégrade l'écran sans le bloquer.

**Pas d'ORM, pas de dépendance native.** La base passe par `node:sqlite`,
intégré à Node 22. L'API a exactement une dépendance de production (Fastify) et
`npm audit --omit=dev` y renvoie zéro vulnérabilité.

**La répétition espacée** (`apps/api/src/lib/srs.ts`) est une variante de SM-2 :
quatre notes explicites au lieu d'une échelle 0-5 que personne ne sait calibrer,
un échec qui ramène la carte dans la même session plutôt qu'au lendemain, et une
facilité bornée pour qu'une carte difficile ne tourne pas en boucle. Fonction
pure, `now` toujours passé en paramètre — c'est ce qui la rend testable.

## Le contenu

**149 mots, 10 unités, 31 leçons, 221 exercices** — environ huit jours à raison
de 20 mots par jour.

*Socle débutant*

1. **发音与声调** — les quatre tons, bonjour, merci, s'excuser
2. **我和你** — pronoms, verbe être, négation, se présenter
3. **数字** — compter, les tranches de dix mille, les prix
4. **时间** — jours, dates, heures, dans l'ordre chinois
5. **常用动词** — avoir, vouloir, aller, faire, pouvoir
6. **提问** — qui, quoi, où, quand, pourquoi, comment

*Chinois des affaires*

7. **初次见面** — se présenter, échanger les cartes, employer les titres
8. **公司与职位** — services, fonctions, périmètre de responsabilité
9. **安排会议** — proposer, confirmer, reporter un créneau
10. **报价与谈判** — prix, remises, commandes, signaux de refus

Sept types d'exercices : reconnaissance du sens, du caractère, à l'oreille,
choix du ton, reconstitution de phrase, appariement, et **mise en situation**.

Le pinyin est écrit **une syllabe par caractère** (« jīng lǐ », pas « jīnglǐ »).
L'orthographe standard soude les syllabes d'un mot, ce qui suppose de savoir
déjà où sont les coupures — exactement ce qu'un débutant ignore. La validation
impose cet alignement, et le ton de chaque exercice de tonalité est **déduit du
pinyin** plutôt que ressaisi : la seule source de vérité est l'entrée du
lexique.

L'intégrité du contenu est vérifiée par des tests *et* au démarrage du serveur :
référence de lexème inconnue, identifiant dupliqué, leurre identique à la bonne
réponse, mise en situation sans bonne réponse unique, désaccord entre le ton
annoncé et le pinyin, syllabes qui ne s'alignent pas sur les caractères. Le
serveur refuse de démarrer sur un contenu incohérent plutôt que de servir des
exercices injouables.

## État du projet

**Fonctionnel et vérifié**

- API complète : inscription, connexion, séance quotidienne, progression,
  séries, XP, cartes dues, notation, statistiques — 64 tests passants
- Séance du jour : présentation guidée des mots nouveaux puis contrôle immédiat
- Parcours, lecteur de leçon (7 types d'exercices), session de révision, profil
- Neuf illustrations de scène et la mascotte, vérifiées au rendu
- Synthèse vocale du mandarin via la voix système (`zh-CN`), avec un mode lent

**Non fait, et assumé comme tel**

- **L'application mobile n'a pas été exécutée sur un appareil.** Elle compile
  sans erreur (`tsc` strict sur les trois paquets) et l'API a été éprouvée de
  bout en bout, mais aucun écran n'a été vu tourner : cet environnement n'a ni
  simulateur ni téléphone. C'est la première chose à faire.
- Huit jours de contenu à 20 mots par jour. Pour tenir un mois, il faut environ
  450 mots de plus ; l'ossature (générateur de leçons, validation) est prête,
  c'est du contenu à écrire.
- Les scènes « banquet » et « déplacement professionnel » sont dessinées mais
  leurs unités n'ont pas encore de contenu.
- Pas d'objectif réglable depuis l'application : l'API accepte le réglage
  (`PATCH /daily/goal`, borné entre 5 et 50 mots), l'écran de profil ne l'expose
  pas encore.
- Pas de tracé de caractères, pas d'audio enregistré par un locuteur natif, pas
  de notifications, pas de mode hors-ligne pour la progression (les résultats
  d'une leçon jouée sans réseau sont affichés mais pas conservés).
- Les alertes `npm audit` proviennent de l'outillage de build Expo/Metro
  (bundler, CLI), pas du code livré ; l'arbre de production de l'API est sain.
  Une montée de version du SDK Expo les traitera.

## Licence

Non définie à ce stade.
