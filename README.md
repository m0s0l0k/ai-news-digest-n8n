# Automated IT News Digest with a Local AI

**English** | [Français](README.fr.md)

An **n8n** workflow that collects the daily news from 7 French-language IT media outlets, has it
filtered and summarized by an **AI model running locally** (Ollama + Gemma 4 12B), and generates
an **Obsidian** note organized by topic.

**100% local and free**: no data sent to any external AI service, no subscription.

---

## Features

- **Multi-source collection**: 7 RSS feeds (Korben, Next, Zataz, ZDNet, Le Monde Informatique,
  Numerama, Frandroid), easy to extend.
- **24-hour window**: only articles published since the previous day are processed.
- **Two-level noise filtering**:
  1. deterministic rules: off-topic sections (URL) and sponsored or promotional content (title);
  2. relevance judgment by the AI for ambiguous cases (consumer advice, games, entertainment…).
- **Per-article summaries**: each article is analyzed separately (no mixing between topics),
  with a length adapted to the available text (full article or lead paragraph only).
- **Structured output**: the model fills a validated JSON schema (`pertinent`, `theme`, `resume`)
  instead of free text, so its answers are reliably machine-readable.
- **Parallel processing**: 4 articles are analyzed at the same time (about 40% faster).
- **Duplicate merging**: when several outlets cover the same event, a single summary is kept with
  the list of all sources. The AI only identifies which articles to group; the merge itself is
  performed by code, which validates every choice (no content rewritten by the AI).
- **Topic classification**: Cybersecurity, AI, Cloud & Infrastructure, Microsoft & Systems,
  Software & Development, Networks & Telecoms, Hardware & Mobile, Legal & Regulation,
  Business & Industry.
- **Configurable reader profile**: the prompt describes the reader's profile so that obvious concepts
  are not explained and only niche topics are detailed.
- **Resilience**: a failing feed or a failed AI response does not stop the run;
  articles that could not be summarized are flagged in a "To review" section (no silent failure).

## Architecture

```mermaid
flowchart LR
    A([Manual trigger]) --> B[Sources<br/>7 RSS feeds]
    B --> C[RSS Read]
    C --> D{Filter<br/>24 h · sections · sponsored}
    D --> E[Preparation<br/>cleaned text]
    E --> F[LLM: per-article<br/>analysis]
    F --> G[Numbered<br/>list]
    G --> H[LLM: duplicate<br/>detection]
    H --> I[Assembly<br/>merge + topics]
    I --> J[(Markdown note<br/>Obsidian)]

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
    subgraph Host["Host (GPU)"]
        O[Ollama<br/>Gemma 4 12B]
    end
    F <-. local API .-> O
    H <-. local API .-> O
```

**Two model calls, two distinct roles:**
1. **Per-article analysis** (one call per article): relevance, topic and summary.
2. **Duplicate detection** (a single call): the model only returns groups of article numbers.

### The workflow in n8n

![n8n workflow](docs/workflow.png)

| Component | Role |
|---|---|
| **n8n** (Docker container) | Workflow orchestration |
| **Ollama** + **Gemma 4 12B** (Q4 quantized, ~8 GB) | Article analysis and summarization, on a local GPU |
| **Obsidian** | Reading and archiving the daily notes |

## Sample output

The digest is written in French, matching the sources.

![Sample digest note in Obsidian](docs/exemple-note.png)

## Requirements

- Docker Desktop (Windows with WSL2, macOS or Linux)
- [Ollama](https://ollama.com) and the `gemma4:12b` model
- A GPU with at least 12 GB of VRAM recommended (tested on 16 GB) — see *Memory usage* below
- Obsidian (optional: notes are plain Markdown files)

### Memory usage

The model takes about **8 GB**, plus roughly **0.7 GB per article processed in parallel**.
With the default setting (4 in parallel), expect about **11 GB** of GPU memory.

| GPU memory | Recommended `OLLAMA_NUM_PARALLEL` | n8n *Batch Size* |
|---|---|---|
| 16 GB or more | 4 | 4 |
| 12 GB | 2 | 2 |
| Less than 12 GB | 1, or a smaller model (e.g. `gemma4:e4b`) | 1 |

```bash
# Windows (PowerShell) — then restart Ollama
setx OLLAMA_NUM_PARALLEL 4
# macOS / Linux
export OLLAMA_NUM_PARALLEL=4
```

## Installation

```bash
# 1. Local AI model
ollama pull gemma4:12b

# 2. Set where the notes are saved
cd docker
cp .env.example .env        # creates your configuration file from the template
# Open .env and replace ./vault with the path to your Obsidian vault

# 3. Start n8n
docker compose up -d
```

The `.env` file stays on your machine and is never committed; only the `.env.example` template is published.

Then open **http://localhost:5678** and:

1. **Import the workflow**: *Workflows* menu → *Import from File* → [`n8n/veille-it.json`](n8n/veille-it.json);
2. **Create the Ollama credential** with the URL `http://host.docker.internal:11434`
   and select it in both *Ollama Chat Model* nodes.

Each node (code and prompts) is documented in [`workflows/`](workflows/).

## Usage

Open the workflow in n8n and click **Execute workflow**. The daily note is created as
`Veille/Veille YYYY-MM-DD.md` in the Obsidian vault (about 2 to 5 minutes for around forty articles).

## Configuration

| Element | File | What can be changed |
|---|---|---|
| Sources | [`workflows/1_sources.js`](workflows/1_sources.js) | Add or remove RSS feeds |
| Filters | [`workflows/2_filtre.md`](workflows/2_filtre.md) | Time window, excluded sections and keywords |
| Preparation | [`workflows/3_preparer.js`](workflows/3_preparer.js) | Length of text sent to the AI |
| Analysis | [`workflows/4_prompt_resume.md`](workflows/4_prompt_resume.md) | Reader profile, relevance criteria, topics, summary rules, output schema, batch size |
| List | [`workflows/5_lister.js`](workflows/5_lister.js) | Parsing of the AI responses |
| Duplicates | [`workflows/6_prompt_doublons.md`](workflows/6_prompt_doublons.md) | Grouping criterion |
| Assembly | [`workflows/7_assembler.js`](workflows/7_assembler.js) | Merging, topic order, note layout |
| Model | *Ollama Chat Model* nodes | Model, temperature (0.2 analysis, 0 duplicates), keep alive (10 min) |

**Tip:** adapt the first line of the analysis prompt (*"Le lecteur est…"*) to your own role — sysadmin, developer, security analyst… — so the summaries match your level of expertise.

## Security and privacy

- n8n is only exposed on the local machine (`127.0.0.1`), not on the network.
- n8n can only write to the output folder (`N8N_RESTRICT_FILE_ACCESS_TO=/vault`).
- Articles are processed by a local model: nothing is sent to an AI provider.
- Summaries are a triage tool: every entry links to the source article, which remains the reference.

## Repository structure

```
.
├── docker/
│   ├── docker-compose.yml   # local n8n
│   └── .env.example         # output folder path
├── n8n/
│   └── veille-it.json       # ready-to-import workflow
├── workflows/               # documented code and prompts for each node
└── docs/                    # screenshots
```

## Known limitations

- Sources that only publish a lead paragraph in their RSS feed produce short summaries (1 to 2 sentences).
- A 12-billion-parameter model may occasionally misread a nuance or decline to answer on a sensitive
  topic; such cases are flagged in the "To review" section.
