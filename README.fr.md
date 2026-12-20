# Veille IT automatisée avec une IA locale

[English](README.md) | **Français**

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
  1. règles déterministes : rubriques hors sujet (URL) et contenus sponsorisés ou promotionnels (titre) ;
  2. jugement de pertinence par l'IA pour les cas ambigus (conseils de consommation, jeux, divertissement…).
- **Résumé article par article** : chaque article est analysé séparément (pas de confusion entre sujets),
  avec une longueur adaptée au texte disponible (article complet ou simple chapô).
- **Sortie structurée** : le modèle remplit un schéma JSON validé (`pertinent`, `theme`, `resume`)
  au lieu d'un texte libre, ce qui rend ses réponses exploitables de façon fiable.
- **Traitement en parallèle** : 4 articles analysés simultanément (environ 40 % plus rapide).
- **Fusion des doublons** : quand plusieurs médias couvrent le même événement, un seul résumé est
  conservé avec la liste de toutes les sources. L'IA désigne uniquement les articles à regrouper ;
  la fusion est réalisée par le code, qui valide chaque choix (aucun contenu réécrit par l'IA).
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
    C --> D{Filtre<br/>24 h · rubriques · sponsorisé}
    D --> E[Préparation<br/>texte nettoyé]
    E --> F[LLM : analyse<br/>par article]
    F --> G[Liste<br/>numérotée]
    G --> H[LLM : détection<br/>des doublons]
    H --> I[Assemblage<br/>fusion + thèmes]
    I --> J[(Note Markdown<br/>Obsidian)]

    subgraph Docker["n8n (Docker)"]
        B
        C
        D
        E
        F
        G
        H
        I
    end
    subgraph Hote["Hôte (GPU)"]
        O[Ollama<br/>Gemma 4 12B]
    end
    F <-. API locale .-> O
    H <-. API locale .-> O
```

**Deux appels au modèle, deux rôles distincts :**
1. **Analyse par article** (un appel par article) : pertinence, thème et résumé.
2. **Détection des doublons** (un seul appel) : le modèle renvoie uniquement des groupes de numéros.

### Le workflow dans n8n

![Workflow n8n](docs/workflow.png)

| Composant | Rôle |
|---|---|
| **n8n** (conteneur Docker) | Orchestration du workflow |
| **Ollama** + **Gemma 4 12B** (quantisé Q4, ~8 Go) | Analyse et résumé des articles, sur GPU local |
| **Obsidian** | Lecture et archivage des notes de veille |

## Exemple de sortie

![Exemple de note de veille dans Obsidian](docs/exemple-note.png)

## Prérequis

- Docker Desktop (Windows avec WSL2, macOS ou Linux)
- [Ollama](https://ollama.com) et le modèle `gemma4:12b`
- Un GPU avec au moins 12 Go de VRAM recommandé (testé sur 16 Go) — voir *Mémoire utilisée* ci-dessous
- Obsidian (facultatif : les notes sont de simples fichiers Markdown)

### Mémoire utilisée

Le modèle occupe environ **8 Go**, plus environ **0,7 Go par article traité en parallèle**.
Avec le réglage par défaut (4 en parallèle), comptez environ **11 Go** de mémoire GPU.

| Mémoire GPU | `OLLAMA_NUM_PARALLEL` conseillé | *Batch Size* dans n8n |
|---|---|---|
| 16 Go ou plus | 4 | 4 |
| 12 Go | 2 | 2 |
| Moins de 12 Go | 1, ou un modèle plus léger (ex. `gemma4:e4b`) | 1 |

```bash
# Windows (PowerShell) — puis redémarrer Ollama
setx OLLAMA_NUM_PARALLEL 4
# macOS / Linux
export OLLAMA_NUM_PARALLEL=4
```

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

Ouvrir ensuite **http://localhost:5678**, puis :

1. **Importer le workflow** : menu *Workflows* → *Import from File* → [`n8n/veille-it.json`](n8n/veille-it.json) ;
2. **Créer le credential Ollama** avec l'URL `http://host.docker.internal:11434`
   et le sélectionner dans les deux nœuds *Ollama Chat Model*.

Le détail de chaque nœud (code et prompts) est documenté dans [`workflows/`](workflows/).

## Utilisation

Ouvrir le workflow dans n8n et cliquer sur **Execute workflow**. La note du jour est créée dans
`Veille/Veille AAAA-MM-JJ.md` du coffre Obsidian (environ 2 à 5 minutes pour une quarantaine d'articles).

## Configuration

| Élément | Fichier | Ce qu'on peut modifier |
|---|---|---|
| Sources | [`workflows/1_sources.js`](workflows/1_sources.js) | Ajouter ou retirer des flux RSS |
| Filtres | [`workflows/2_filtre.md`](workflows/2_filtre.md) | Fenêtre de temps, rubriques et mots exclus |
| Préparation | [`workflows/3_preparer.js`](workflows/3_preparer.js) | Longueur du texte envoyé à l'IA |
| Analyse | [`workflows/4_prompt_resume.md`](workflows/4_prompt_resume.md) | Profil du lecteur, critères de pertinence, thèmes, règles de résumé, schéma de sortie, taille des lots |
| Liste | [`workflows/5_lister.js`](workflows/5_lister.js) | Interprétation des réponses de l'IA |
| Doublons | [`workflows/6_prompt_doublons.md`](workflows/6_prompt_doublons.md) | Critère de regroupement |
| Assemblage | [`workflows/7_assembler.js`](workflows/7_assembler.js) | Fusion, ordre des thèmes, mise en forme |
| Modèle | nœuds *Ollama Chat Model* | Modèle, température (0.2 analyse, 0 doublons), keep alive (10 min) |

**Astuce :** adaptez la première ligne du prompt d'analyse (*« Le lecteur est… »*) à votre propre métier — administrateur, développeur, analyste sécurité… — pour que les résumés correspondent à votre niveau d'expertise.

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
├── n8n/
│   └── veille-it.json       # workflow prêt à importer
├── workflows/               # code et prompts de chaque nœud, documentés
└── docs/                    # captures d'écran
```

## Limites connues

- Les sources qui ne publient qu'un chapô dans leur flux RSS donnent des résumés courts (1 à 2 phrases).
- Un modèle de 12 milliards de paramètres peut ponctuellement mal interpréter une nuance ou ne pas
  répondre sur un sujet sensible ; ces cas sont signalés dans la section « À vérifier ».
