#!/usr/bin/env bash
# Installe Agent Reach (https://github.com/Panniantong/agent-reach)
#
# Usage :
#   ./install-agent-reach.sh              # installe + vérification en lecture seule (sûr)
#   ./install-agent-reach.sh --system     # autorise en plus les installs système (gh, mcporter…)
#   ./install-agent-reach.sh --system --channels=twitter,reddit
#
# Par défaut, aucun changement système n'est effectué : le script installe
# uniquement le paquet Python puis liste ce qui manque.

set -euo pipefail

SOURCE="https://github.com/Panniantong/agent-reach/archive/main.zip"
SOURCE_FALLBACK="git+https://github.com/Panniantong/agent-reach.git@main"
VENV="$HOME/.agent-reach-venv"
PASSTHROUGH=("$@")

info()  { printf '\033[36m==>\033[0m %s\n' "$1"; }
warn()  { printf '\033[33m[!]\033[0m %s\n' "$1"; }
die()   { printf '\033[31m[X]\033[0m %s\n' "$1" >&2; exit 1; }

# --- 1. Python 3.10+ -------------------------------------------------------
command -v python3 >/dev/null 2>&1 || die "python3 introuvable. Installe Python 3.10 ou plus récent."
python3 - <<'PY' || die "Python 3.10+ requis (version détectée trop ancienne)."
import sys
sys.exit(0 if sys.version_info >= (3, 10) else 1)
PY
info "Python $(python3 -c 'import platform; print(platform.python_version())') OK"

# --- 2. Installation du paquet --------------------------------------------
# pipx est la méthode recommandée en amont ; sinon on retombe sur un venv
# dédié, ce qui évite l'erreur PEP 668 (externally-managed-environment).
# Certains réseaux d'entreprise (ou bacs à sable d'agents) renvoient 403 sur
# les archives codeload de GitHub tout en laissant passer le protocole git.
# On tente donc l'archive officielle puis on retombe sur git+https.
install_from_source() {
    local installer=("$@")
    if "${installer[@]}" "$SOURCE"; then
        return 0
    fi
    warn "Archive zip inaccessible — nouvelle tentative via git…"
    command -v git >/dev/null 2>&1 || die "git introuvable : impossible de retomber sur la source git."
    "${installer[@]}" "$SOURCE_FALLBACK"
}

if command -v pipx >/dev/null 2>&1; then
    info "Installation via pipx…"
    install_from_source pipx install --force
    BIN_DIR="$(pipx environment --value PIPX_BIN_DIR 2>/dev/null || echo "$HOME/.local/bin")"
else
    info "pipx absent — installation dans un venv dédié ($VENV)…"
    [ -d "$VENV" ] || python3 -m venv "$VENV"
    "$VENV/bin/pip" install --quiet --upgrade pip
    install_from_source "$VENV/bin/pip" install --quiet
    BIN_DIR="$VENV/bin"
fi

export PATH="$BIN_DIR:$PATH"
command -v agent-reach >/dev/null 2>&1 || die "agent-reach introuvable après installation."
info "$(agent-reach --version) installé dans $BIN_DIR"

# --- 3. Vérification / configuration des canaux ---------------------------
# Sans --system : lecture seule, aucun changement sur la machine.
info "Vérification des dépendances et des canaux…"
agent-reach install --env=auto "${PASSTHROUGH[@]}"

info "État final :"
agent-reach doctor || true

cat <<EOF

------------------------------------------------------------------
Ajoute Agent Reach à ton PATH de façon permanente :

    echo 'export PATH="$BIN_DIR:\$PATH"' >> ~/.bashrc   # ou ~/.zshrc

Commandes utiles :
    agent-reach doctor                 # état de chaque canal
    agent-reach doctor --json          # même chose, exploitable par un agent
    agent-reach install --system --channels=all   # canaux optionnels

Les canaux Twitter, Reddit, 小红书, Facebook, Instagram et 雪球 réclament des
identifiants (cookies ou session Chrome) que toi seul peux fournir :
voir docs/install.md en amont.
------------------------------------------------------------------
EOF
