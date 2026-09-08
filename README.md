# Installation d'Agent Reach

Script d'installation reproductible pour
[Agent Reach](https://github.com/Panniantong/agent-reach) — la couche qui donne
à un agent IA l'accès à Internet (web, YouTube, GitHub, RSS, Reddit, Twitter,
小红书, B站…) via 15 canaux à backends multiples.

## Utilisation

```bash
./install-agent-reach.sh                 # installe + vérifie (aucun changement système)
./install-agent-reach.sh --system        # autorise en plus gh CLI, mcporter, config yt-dlp
./install-agent-reach.sh --system --channels=twitter,reddit
```

Le mode par défaut est volontairement en lecture seule : il installe le paquet
Python, puis se contente de lister ce qui manque. Les installations système ne
se déclenchent qu'avec `--system` explicite.

Le script :

1. vérifie Python ≥ 3.10 ;
2. installe via `pipx` si disponible, sinon dans un venv dédié
   (`~/.agent-reach-venv`) — ce qui évite l'erreur PEP 668
   `externally-managed-environment` sur macOS/Homebrew et Debian ;
3. bascule automatiquement de l'archive zip vers `git+https` si le réseau
   bloque les téléchargements codeload de GitHub ;
4. lance `agent-reach install --env=auto` puis `agent-reach doctor`.

## Après l'installation

```bash
export PATH="$HOME/.agent-reach-venv/bin:$PATH"   # si pipx n'était pas installé

agent-reach doctor          # état lisible de chaque canal
agent-reach doctor --json   # même état, exploitable par un agent
```

L'installateur dépose aussi une skill Claude Code dans
`~/.claude/skills/agent-reach`, utilisée automatiquement pour les recherches web.

## Canaux nécessitant des identifiants

Six canaux fonctionnent sans configuration (Web via Jina Reader, YouTube,
GitHub, RSS, Exa Search, V2EX). Les autres réclament un cookie ou une session
Chrome que vous seul pouvez fournir :

| Canal | Ce qu'il faut |
|---|---|
| Twitter/X, 雪球 | export de cookies via l'extension Cookie-Editor |
| Reddit | session connectée (OpenCLI sur desktop, ou `rdt-cli` + cookie) |
| 小红书, Facebook, Instagram | session Chrome existante via l'extension OpenCLI |
| 小宇宙 (podcasts) | clé API Groq gratuite (`agent-reach configure groq-key`) |
| LinkedIn | `mcp-server-linkedin` + connexion navigateur |

Utilisez de préférence un compte secondaire : l'authentification par cookie
peut entraîner une restriction du compte, et un cookie donne un accès complet.

## Note réseau

Agent Reach a besoin d'un accès sortant vers les plateformes cibles. Derrière un
proxy à liste blanche (CI, bac à sable d'agent), la plupart des canaux
resteront injoignables même correctement installés — la commande
`agent-reach doctor` le signale explicitement.
