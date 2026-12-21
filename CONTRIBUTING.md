# 🤝 Règles de contribution — myStack

## 📚 Règle MYS-14 : le guide visiteur suit les features

**Toute PR qui ajoute/modifie une fonctionnalité visible dans l'IHM (`frontend/src/**`) doit mettre à jour `docs/USER-GUIDE.md` dans la même PR.**

- Le check CI `user-guide-check.yml` bloque automatiquement la PR sinon.
- Popy/Davy/Archy : en écrivant une feature, pensez guide visiteur (c'est la doc que voient les futurs utilisateurs des apps dérivées de myStack).
- La doc dev (`docs/API.md`, `docs/STRUCTURE.md`, `openapi.json`) est régénérée automatiquement en CI — ne pas l'éditer à la main.

## 🏗️ Règle archi (rappel) : toute MAJ de doc d'archi met à jour le DSL C4

Voir `archi/README.md` — ADR + schémas C4 + exports dans la même PR.

## 🔀 Processus PR

1. branche `feat/<ticket>-...` depuis `main`
2. PR vers `main` (titre conventionnel : `feat(mys-XX): ...`)
3. smoke tests + checks CI verts → merge
