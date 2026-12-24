# 🎨 Nano Banana 3 — piste design retenue (23/12/2026)

Décision validée par Nathan, piste proposée par Daisy. Note partagée pour les agents (Daisy, Popy, Davy, Archy).

## Décision
On retient **Nano Banana 3** (modèle image de Google, basé sur Gemini 3.6 Flash, sorti le 08/12/2026)
pour l'exploration visuelle / pistes de maquettes, **en complément de Stitch** (qui reste l'outil de
haute fidélité : wireframes Miro → Stitch → code, cf ADR-001/ADR-003).

## Pourquoi
- Même écosystème Google que Stitch (clé API Google déjà en place).
- **Gratuit** dans Google AI Studio / app Gemini (quotas limités, recharge toutes les 5 h + cap hebdo)
  → suffisant pour expérimenter sans rien payer.
- API très bon marché si on industrialise plus tard.

## Tarifs (constatés le 23/12/2026)
| Offre | Prix |
|---|---|
| AI Studio / app Gemini (Nano Banana 3) | Gratuit, quotas limités |
| API Nano Banana 3 — image 1K | $0.017 / image |
| API Nano Banana 3 — image 2K | $0.05 / image |
| API Nano Banana **Pro** (Gemini 3 Pro Image) | $0.134/image (1K-2K) · $0.24/image (4K) |
| Abonnements quotas Google | AI Plus $4.99/mois · AI Pro $19.99/mois · AI Ultra $99.99/mois |

## Écarté pour l'instant
**Higgsfield AI** — orienté génération **vidéo** (Free limité · Starter $19/mois · Plus $59/mois
ou $30/mois annuel · Ultra dès $129/mois ou $45/mois annuel). À reconsidérer uniquement si un jour
on veut des démos animées de l'app.

## Prochaine étape
Expérimenter dans Google AI Studio (gratuit) pour des pistes visuelles d'écrans myStack.
Rien d'industrialisé à ce stade — si l'usage devient régulier, évaluer l'API (~5 centimes/image 2K).
