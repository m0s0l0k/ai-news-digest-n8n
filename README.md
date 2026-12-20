# Veille IT automatisée avec une IA locale

Workflow **n8n** qui collecte chaque jour l'actualité de 7 médias IT francophones, la fait trier et
résumer par un **modèle d'IA exécuté en local** (Ollama + Gemma 4 12B), puis génère une note
**Obsidian** classée par thème.

**100 % local et gratuit** : aucune donnée envoyée à un service d'IA externe, aucun abonnement.

---

## Fonctionnalités

- **Collecte multi-sources** : 7 flux RSS (Korben, Next, Zataz, ZDNet, Le Monde Informatique,
  Numerama, Frandroid), liste facilement modifiable.
- **Fenêtre de 24 h** : seuls les articles publiés depuis la veille sont traités.
- **Filtrage du bruit en deux niveaux** :
  1. exclusion déterministe des rubriques hors sujet (cinéma, bons plans, publicité…) à partir de l'URL ;
  2. jugement de pertinence par l'IA pour les cas ambigus.
- **Résumé article par article** : chaque article est analysé séparément (pas de confusion entre sujets),
  avec une longueur adaptée au texte disponible (article complet ou simple chapô).
- **Classement par thème** : Cybersécurité, IA, Cloud & Infrastructure, Microsoft & Systèmes,
  Logiciels & Développement, Réseaux & Télécoms, Matériel & Mobile, Juridique & Régulation,
  Business & Industrie.
- **Profil de lecture configurable** : le prompt indique le profil du lecteur pour ne pas expliquer
  les notions évidentes et ne détailler que les sujets de niche.
- **Robustesse** : un flux en panne ou une réponse IA en échec ne bloque pas l'exécution ;
  les articles non résumés sont signalés dans une section « À vérifier » (aucun échec silencieux).

## Architecture

```mermaid
flowchart LR
    A([Lancement manuel]) --> B[Sources<br/>7 flux RSS]
    B --> C[RSS Read]
    C --> D{Filtre<br/>24 h + rubriques}
    D --> E[Préparation<br/>texte nettoyé]
    E --> F[LLM local<br/>pertinence · thème · résumé]
    F --> G[Assemblage<br/>par thème]
    G --> H[(Note Markdown<br/>Obsidian)]

    subgraph Docker
        B
        C
        D
        E
        G
    end
    subgraph Hôte["Hôte (GPU)"]
        O[Ollama<br/>Gemma 4 12B]
    end
    F <-. API locale .-> O
```

| Composant | Rôle |
|---|---|
| **n8n** (conteneur Docker) | Orchestration du workflow |
| **Ollama** + **Gemma 4 12B** (quantisé Q4, ~8 Go) | Analyse et résumé des articles, sur GPU local |
| **Obsidian** | Lecture et archivage des notes de veille |

## Exemple de sortie

```markdown
## Réseaux & Télécoms (2)

### [Rachat de SFR : engagements signés, y compris avec les syndicats](https://next.ink/...)
*next.ink*

Bouygues Telecom, Free et Orange ont signé un accord engageant pour racheter SFR pour
20,35 milliards d'euros. L'opération inclut un accord social couvrant 8 000 salariés...
```

## Prérequis

- Docker Desktop (Windows avec WSL2, macOS ou Linux)
- [Ollama](https://ollama.com) et le modèle `gemma4:12b`
- Un GPU avec au moins 12 Go de VRAM recommandé (testé sur 16 Go)
- Obsidian (facultatif : les notes sont de simples fichiers Markdown)

## Installation

```bash
# 1. Modèle d'IA local
ollama pull gemma4:12b

# 2. Indiquer où enregistrer les notes
cd docker
cp .env.example .env        # crée votre fichier de configuration à partir du modèle
# Ouvrir .env et remplacer ./vault par le chemin de votre coffre Obsidian

# 3. Lancement de n8n
docker compose up -d
```

Le fichier `.env` reste propre à votre machine et n'est jamais versionné ; seul le modèle `.env.example` est publié.

Ouvrir ensuite **http://localhost:5678**, créer le workflow à partir des nœuds décrits dans
[`workflows/`](workflows/), et configurer le credential Ollama avec l'URL
`http://host.docker.internal:11434`.

## Utilisation

Ouvrir le workflow dans n8n et cliquer sur **Execute workflow**. La note du jour est créée dans
`Veille/Veille AAAA-MM-JJ.md` du coffre Obsidian (environ 2 à 5 minutes pour une quarantaine d'articles).

## Configuration

| Élément | Fichier | Ce qu'on peut modifier |
|---|---|---|
| Sources | [`workflows/1_sources.js`](workflows/1_sources.js) | Ajouter ou retirer des flux RSS |
| Filtres | [`workflows/2_filtre.md`](workflows/2_filtre.md) | Fenêtre de temps, rubriques exclues |
| Préparation | [`workflows/3_preparer.js`](workflows/3_preparer.js) | Longueur du texte envoyé à l'IA |
| Prompt | [`workflows/prompt_resume.md`](workflows/prompt_resume.md) | Profil du lecteur, thèmes, règles de résumé |
| Assemblage | [`workflows/4_assembler.js`](workflows/4_assembler.js) | Ordre des thèmes, mise en forme de la note |
| Modèle | nœud *Ollama Chat Model* | Modèle, température (0.2), keep alive (10 min) |

## Sécurité et confidentialité

- n8n n'est exposé que sur la machine locale (`127.0.0.1`), pas sur le réseau.
- n8n ne peut écrire que dans le dossier de sortie (`N8N_RESTRICT_FILE_ACCESS_TO=/vault`).
- Les articles sont traités par un modèle local : rien n'est envoyé à un fournisseur d'IA.
- Les résumés sont un outil de tri : chaque entrée renvoie vers l'article source, qui fait foi.

## Structure du dépôt

```
.
├── docker/
│   ├── docker-compose.yml   # n8n en local
│   └── .env.example         # chemin du dossier de sortie
└── workflows/               # code et paramètres de chaque nœud n8n
```

## Évolutions prévues

- Fusion des articles traitant du même sujet, avec mention de toutes les sources
- Récupération du texte complet pour les sources qui ne publient qu'un chapô
- Comparatif de modèles locaux (qualité, vitesse, mémoire)
