# OpenSKG — Open Stochastic Knowledge Graph Platform

> Model student learning as a stochastic process. Simulate, measure, and optimize teaching before the course begins.

OpenSKG is an AI-powered educational simulation platform grounded in a principled **SSKG-DBN** (Student Stochastic Knowledge Graph — Dynamic Bayesian Network) architecture. Course materials are transformed into a **Course Knowledge Graph (CKG)**; each student agent runs its own **Student Stochastic Knowledge Graph (SSKG)** that starts isomorphic to the CKG but evolves — and potentially diverges — through simulated teaching events. The platform measures knowledge state using **Gromov-Wasserstein Optimal Transport** distance and generates a detailed analytics report, helping educators refine their teaching strategy before class starts.

---

## How It Works

```
Course Materials (PDF/TXT/MD — labeled by week/module)
        │
        ▼
[1] Curriculum-Ordered CKG Extraction (Google Gemini)
        │  Concepts (nodes) + Relationships (edges)
        │  Each node: d_v (difficulty), bloom_level, modality_affinity,
        │             introduced_week (which week this concept is taught)
        │  Each edge: d_{u→v} (leap difficulty), type
        │  Result: Curriculum = ordered list of WeeklyModules,
        │          each targeting the concepts introduced that week
        ▼
[2] Student Agent Setup
        │  N agents × configurable archetypes
        │  Each agent: full StudentProfile (Layer 3 process parameters)
        │  Each agent: SSKG initialized with prior knowledge (p_base > 0)
        │              drawn from archetype's prior_knowledge scalar
        │  Students arrive with heterogeneous background — not tabula rasa
        ▼
[3] Week-by-Week Curriculum Simulation (SSKG-DBN)
        │  Each week targets only the concepts introduced up to that week
        │  Teaching events applied → engagement × modality match × prerequisites
        │  Mastery updated: logistic learning model with AoI-based memory
        │  SSKG topology may diverge (misconceptions: spurious/inverted edges)
        │  Gromov-Wasserstein distance: student SSKG vs. CKG per week
        ▼
[4] Strategy Optimization (optional)
        │  Run N simulations with different weekly strategy combinations
        │  Rank by final GW distance, convergence speed, efficiency
        │  Identify the most effective curriculum for this cohort
        ▼
[5] Analytics Report (LLM-generated)
        │  5 sections: Executive Summary → Recommendations
        ▼
[6] Interactive Chat
        │  Strategy advisor or student interview mode
```

---

## Architecture

```
┌─────────────────────────────────┐
│  Frontend  Next.js 16 + React 19 │  :3000
│  TypeScript · Tailwind · shadcn  │
│  D3.js · TanStack Query · Zustand│
└────────────────┬────────────────┘
                 │  REST API (/api/**)
                 ▼
┌─────────────────────────────────┐
│  Backend  Flask 3 · Python 3.11  │  :5001
│  Pydantic 2 · POT · NetworkX     │
│  Gemini (CKG) · OpenAI-compat    │
│  Filesystem JSON persistence     │
└─────────────────────────────────┘
```

The frontend proxies all `/api/**` requests to the Flask backend. A `NEXT_PUBLIC_MOCK_API=true` flag lets the frontend run fully standalone with mock data.

---

## Tech Stack

### Frontend

| | |
|---|---|
| Framework | Next.js 16 (App Router, SSR) |
| UI | React 19 + TypeScript 5 |
| Styling | Tailwind CSS 4 (light theme, orange accent `#FF4500`) |
| Components | shadcn/ui + Radix primitives |
| State | Zustand (global) + TanStack Query v5 (server state) |
| HTTP | Axios |
| Forms | React Hook Form + Zod |
| Visualization | D3.js 7 (force graph, line charts, heatmap, box plot) |
| Animation | Framer Motion |

### Backend

| | |
|---|---|
| Framework | Flask 3.0+ |
| Language | Python 3.11+ |
| Package manager | uv |
| Validation | Pydantic 2 |
| CKG extraction | Google Gemini (`google-genai`, structured output) |
| Report / Chat | OpenAI-compatible SDK (Qwen, OpenAI, DeepSeek, OpenRouter…) |
| Graph distance | POT — Gromov-Wasserstein (`ot.gromov`) |
| Graph ops | NetworkX |
| PDF parsing | PyMuPDF (`fitz`) |
| Numerics | NumPy + SciPy |

---

## Project Structure

```
OpenSKG_react/
├── frontend/                    # Next.js application
│   ├── app/
│   │   ├── page.tsx             # Home page (SSR)
│   │   ├── courses/             # Course history list
│   │   ├── course/new/          # 4-step course setup wizard
│   │   ├── simulation/[id]/     # Live simulation dashboard
│   │   ├── report/[id]/         # Streaming analytics report
│   │   └── chat/[id]/           # Interactive chat (strategy / student)
│   ├── components/
│   │   ├── graphs/              # CKGForceGraph, SSKGDistanceChart, ConceptHeatmap…
│   │   ├── report/              # ReportSectionCard, AgentLogViewer…
│   │   └── simulation/          # StrategyBuilder, WeekProgressBar…
│   ├── hooks/                   # useTaskStatus, useReportStream, useSimulationStatus
│   ├── lib/                     # api.ts (Axios + mock layer), queryClient.ts
│   ├── store/                   # simulationStore.ts (Zustand)
│   └── types/                   # course, simulation, student, report, sskg
│
├── backend/                     # Flask application
│   ├── app/
│   │   ├── api/
│   │   │   ├── course.py        # /api/course blueprint
│   │   │   ├── simulation.py    # /api/simulation blueprint
│   │   │   └── report.py        # /api/report blueprint
│   │   ├── models/              # Course, SimulationState, StudentAgent, Report, Task
│   │   └── services/
│   │       ├── file_parser.py      # PDF/TXT/MD → plain text
│   │       ├── ckg_extractor.py    # Gemini structured extraction
│   │       ├── ckg_builder.py      # KG → NetworkX + cost matrix
│   │       ├── student_factory.py  # Cohort generation
│   │       ├── learning_simulator.py # Weekly update engine
│   │       ├── sskg_distance.py    # Gromov-Wasserstein distance
│   │       └── report_agent.py     # LLM report generation + chat
│   ├── uploads/                 # Filesystem persistence (courses / sims / reports)
│   ├── run.py                   # Entry point
│   └── pyproject.toml
│
└── extract-refine-KG-from-content/   # Original KG extraction research scripts
```

---

## Getting Started

### Prerequisites

- Node.js 20+ and pnpm (frontend)
- Python 3.11+ and [uv](https://github.com/astral-sh/uv) (backend)
- Google AI Studio API key (CKG extraction)
- OpenAI-compatible API key (report generation + chat)

### 1. Backend

```bash
cd backend

# Install dependencies
uv sync

# Configure environment
cp .env.example .env
# Edit .env — fill in GOOGLE_API_KEY and LLM_API_KEY at minimum

# Start server (port 5001)
source .venv/bin/activate
python run.py
```

### 2. Frontend

```bash
cd frontend

# Install dependencies
pnpm install

# Start dev server (port 3000)
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Mock mode** (no backend required):
> ```bash
> NEXT_PUBLIC_MOCK_API=true pnpm dev
> ```

---

## Environment Variables

Create `backend/.env` from `backend/.env.example`:

```env
# CKG Extraction — requires Google Gemini structured output
GOOGLE_API_KEY=AIza...

# Report Generation & Chat — any OpenAI-compatible endpoint
LLM_API_KEY=sk-...
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_MODEL_NAME=gpt-4o

# Flask
FLASK_DEBUG=true
FLASK_HOST=0.0.0.0
FLASK_PORT=5001
SECRET_KEY=change-me-in-production

# Simulation
DEFAULT_TOTAL_WEEKS=12
DEFAULT_STUDENT_COUNT=30

# CKG
CKG_EXTRACTION_MODEL=gemini-2.5-flash
ENABLE_CKG_REFINEMENT=false

# Report
REPORT_MAX_TOOL_CALLS=5
REPORT_TEMPERATURE=0.5
```

> **Why two separate LLM keys?**
> CKG extraction uses Gemini's `response_schema` structured output feature — a Gemini-specific API capability that cannot be routed through an OpenAI-compatible proxy. Report generation and chat use a standard OpenAI-compatible endpoint so you can swap in any provider.

---

## API Reference

### Course API (`/api/course`)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/list` | All courses |
| `GET` | `/<id>` | Course details |
| `POST` | `/ingest` | Upload files → create course |
| `POST` | `/<id>/ckg/build` | Start CKG extraction (async → task ID) |
| `GET` | `/task/<task_id>` | Poll task progress |
| `GET` | `/<id>/ckg/data` | CKG nodes + edges for visualization |
| `POST` | `/<id>/strategy/suggest` | Get strategy defaults |
| `DELETE` | `/<id>` | Delete course |
| `POST` | `/<id>/reset` | Reset to `created` state |

### Simulation API (`/api/simulation`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/prepare` | Create simulation + generate student cohort |
| `GET` | `/<id>` | Simulation state |
| `POST` | `/<id>/run` | Start week-by-week simulation (background thread) |
| `POST` | `/<id>/pause` | Pause after current week |
| `POST` | `/<id>/resume` | Resume from paused |
| `POST` | `/<id>/stop` | Stop simulation |
| `GET` | `/<id>/students` | All student states |
| `GET` | `/<id>/distance` | Distance timeline `{ weeks, cohort_mean, students }` |
| `GET` | `/<id>/results` | Download full results JSON |
| `GET` | `/list` | All simulations |

### Report API (`/api/report`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/generate` | Start report generation (async) |
| `POST` | `/generate/status` | Poll generation status |
| `GET` | `/<id>` | Report metadata |
| `GET` | `/<id>/sections` | Section list + status |
| `GET` | `/<id>/section/<n>` | Single section markdown |
| `GET` | `/<id>/progress` | `{ completed, total }` |
| `GET` | `/<id>/download` | Download report as `.md` |
| `GET` | `/by-simulation/<sim_id>` | Find report for a simulation |
| `GET` | `/check/<sim_id>` | Check if report exists |
| `POST` | `/chat` | Chat (modes: `strategy_advisor` \| `student_interview`) |
| `DELETE` | `/<id>` | Delete report |

---

## Simulation Model

The simulation is built on a three-layer architecture. Each layer is cleanly separated.

### Three-Layer Architecture

```
┌─────────────────────────────────────────────────────┐
│  LAYER 1: CKG — Course Knowledge Graph              │
│  Shared across all students. Fixed ground truth.    │
│  Node: concept { d_v, bloom_level, modality_affinity}│
│  Edge: relationship { d_{u→v}, type }               │
├─────────────────────────────────────────────────────┤
│  LAYER 2: SSKG — Student Knowledge State (per t)    │
│  Topology: CKG + Δ_misconceptions(student, t)       │
│    → misconceptions add/invert/remove edges         │
│  Node state: { P_base(v), Δ_v (AoI), RS(v) }       │
│  Edge state: { P_base(u→v), Δ_{u→v},               │
│                in_CKG, direction_match }             │
├─────────────────────────────────────────────────────┤
│  LAYER 3: Student Profile — Process Parameters      │
│  { λ, α, μ, θ, WM, PS, PK,                         │
│    modality_weights, β_student }                    │
│  Govern how Layer 2 evolves. Fixed per student.     │
└─────────────────────────────────────────────────────┘
```

The simulation is a **stochastic process on Layer 2, parameterized by Layer 3, constrained by Layer 1 as the reference topology**.

---

### Layer 1: Course Knowledge Graph (CKG)

Extracted from uploaded course materials by Gemini. Shared and fixed across all students.

**Node attributes:**

| Attribute | Meaning |
|---|---|
| `d_v ∈ [0,1]` | Intrinsic concept difficulty |
| `bloom_level ∈ [1..6]` | Cognitive depth (Remember → Create) |
| `modality_affinity` | Which teaching modalities work best for this concept |

**Edge attributes:**

| Attribute | Meaning |
|---|---|
| `d_{u→v} ∈ [0,1]` | Difficulty of the conceptual leap from u to v |
| `type` | `prerequisite` \| `elaboration` \| `analogy` |

`bloom_level` encodes why "understand recursion from one lecture" is unrealistic — high-Bloom concepts require repeated, varied exposures.

---

### Layer 2: Student Stochastic Knowledge Graph (SSKG)

Each student has an independent SSKG. At t=0 it is isomorphic to the CKG. It evolves continuously and may **diverge in topology** as misconceptions form.

#### Mastery State Vector K_t

K_t is a vector over all CKG nodes and edges:

**K_t = ( {kᵢ_t for each concept node i}, {kᵢⱼ_t for each relationship edge i→j} )**

Concept mastery and relationship mastery are **separably learnable**: a student can know what a derivative is and what a limit is without yet mastering the relationship "a derivative is defined as the limit of a difference quotient."

Each node/edge carries a three-dimensional hidden state:

```
Node v    := { P_base(v),   Δ_v (AoI),    RS(v) }
Edge u→v  := { P_base(u→v), Δ_{u→v},      RS(u→v),  in_CKG,  direction_match }
```

**Effective mastery** is a derived quantity — never observed directly, only inferred from behavior:

```
λ_eff(v)    = λ / (1 + κ · RS(v))
P_eff(v, t) = P_base(v) × (1 + Δ_v(t))^(−λ_eff(v))
```

- `P_base` — stored mastery (long-term memory)
- `P_eff` — retrievable mastery right now (gated by AoI-based forgetting)
- The gap `P_base − P_eff` is the **AoI-induced forgetting** — measurable and graphable

#### Topology Divergence: Misconceptions

As the course progresses, a student may form incorrect beliefs about concepts or their relationships. These manifest as structural deviations from the CKG:

| Misconception Type | SSKG Representation |
|---|---|
| Spurious relationship | Extra edge absent from CKG (`in_CKG = false`) |
| Inverted causality | Reversed edge direction (`direction_match = false`) |
| Missing relationship | CKG edge never formed in SSKG |
| Wrong concept schema | Node exists but `P_eff` high while quiz output `O_v` is patterned-wrong |

**Detection signal:** When `P_eff(v)` is high but quiz performance is persistently and patterned-wrong, this indicates a misconception rather than forgetting. Correction requires a targeted event (quiz-with-feedback, Socratic discussion) — not mere re-exposure.

**Prerequisite propagation follows the student's topology** — misconceptions upstream compound errors in downstream concepts.

---

### Layer 3: Student Profile

Each student agent is characterized by process parameters that govern how its SSKG evolves. Students are drawn from a population distribution to ensure cohort heterogeneity.

#### Full Student Profile

```
StudentProfile {
  // ── Knowledge State ───────────────────────────────
  SSKG: { node_v → P_base(v) }     // stored mastery per concept/relation
  aoi:  { node_v → Δ_v ≥ 0 }       // time since last interaction (Age of Information)
  RS:   { node_v → retrieval_strength }  // count of successful retrievals

  // ── Memory Architecture ───────────────────────────
  decay_rate:       λ           // individual forgetting speed
  wm_capacity:      WM ∈ [1..7] // working memory slots (Miller's Law)
  processing_speed: PS          // fraction of event content absorbed per event

  // ── Learning Style (VARK weights, sum to 1) ───────
  modality_weights: { visual, auditory, reading, kinesthetic }

  // ── Cognitive Parameters ──────────────────────────
  learning_rate:      α         // base speed of P_base update
  prior_knowledge:    PK        // general domain familiarity scalar
  difficulty_sensitivity: β_s   // how much d_v penalizes learning gain

  // ── Affective / Motivational ──────────────────────
  baseline_engagement: E₀
  motivation:          μ        // multiplicative gate on α
  anxiety:             θ        // impairs quiz retrieval (Yerkes-Dodson)

  // ── Metacognitive ─────────────────────────────────
  self_monitoring: SM           // accuracy of own mastery estimates
  help_seeking:    HS           // probability of asking questions

  // ── Social (for discussion events) ───────────────
  peer_influence:    β_p        // how much absorbed from peers
  peer_contribution: γ_p        // how much explained to peers (also benefits self)
}
```

#### Self-Monitoring: The Shadow Graph

`SM` (self-monitoring accuracy) introduces a natural extension — each student carries **two SSKGs**:

- `SSKG_true` — ground-truth Layer 2 state
- `SSKG_perceived` — the student's own belief about their Layer 2

The gap drives help-seeking behavior, quiz overconfidence, and study decisions.

---

### Teaching Methods and Event Types

A teaching method is a structured sequence of pedagogical events applied to subgraphs of the CKG:

| Event Type | Primary Effect | Notes |
|---|---|---|
| `expose` | Weak positive update | Passive; modality match matters |
| `quiz` (no feedback) | Retrieval effect, high variance | Testing effect; can temporarily lower confidence |
| `quiz` (with feedback) | Strong corrective | Targets misconceptions and weakest edges |
| `discuss` | Peer-propagation | High-mastery peers pull low-mastery peers up |
| `worked_example` | Strong on edges (relationships) | Best for procedural links in the CKG |
| `summarize` | Consolidation | Strengthens already-high-probability nodes |

Each event has a **modality** (verbal, visual, kinesthetic, read/write) that interacts with the student's `modality_weights`.

#### Engagement Model

Each student has a running engagement score `E ∈ [0,1]` that decays over time (cognitive fatigue) and spikes on high-interactivity events. Engagement gates how much stimulus reaches the SSKG:

```
effective_stimulus = raw_stimulus × E × modality_match(student, event)
```

---

### Mastery Update: Logistic Learning Model

The core update rule is a logistic transition that takes **both the teaching method and the student's profile** as inputs:

**P(kᵢ_t = 1 | ...) = σ( αᵢ · kᵢ_{t-1} + βᵢ(Mₜ, s) · (1 − kᵢ_{t-1}) − γᵢ(s) · Δtᵢ + ∑ⱼ∈parents δᵢⱼ · kⱼ_{t-1} )**

| Parameter | Meaning | Scope |
|---|---|---|
| αᵢ | Retention — how stable mastery is without reinforcement | Per concept node |
| βᵢ(Mₜ, s) | Learning gain — joint function of teaching method and student profile | Per node × method × student |
| γᵢ(s) | Forgetting rate — scaled by student's individual λ | Per node × student |
| δᵢⱼ | Prerequisite influence from CKG parent j on node i | Per CKG edge |

#### Teaching Method Effects on β

- **Direct effect:** if Mₜ targets concept i, βᵢ is boosted proportional to event type gain
- **Spillover effect:** neighboring nodes in the CKG receive a softer β update
- **Relationship mastery:** a worked example showing i→j has high βᵢⱼ; drilling i in isolation does not

#### Student Profile Effects on β

The learning gain is a joint function of method and student:

```
βᵢ(Mₜ, s) = β̄ᵢ(Mₜ) · modality_match(Mₜ, s) · intelligence_scalar(s) · (1 − anxiety_penalty(s))
```

| Student Property | Where It Enters |
|---|---|
| `modality_weights` (learning style) | `modality_match` — scales β by VARK alignment with event modality |
| `PS` (processing speed / intelligence) | `intelligence_scalar` — multiplicative factor on β |
| `μ` (motivation) | Multiplicative gate: β · μ |
| `θ` (anxiety) | Reduces β for quiz events only; passive exposure is unaffected |
| `PK` (prior knowledge) | Shifts ceiling — high-PK students gain less from introductory methods |
| `WM` (working memory) | Caps how many nodes receive β updates per event |
| `β_student` (difficulty sensitivity) | `f(d_v) = (1 − d_v)^β_student` — high-β students struggle on hard concepts |

#### Prerequisite Gate

New concept mastery is conditioned on prerequisite mastery via the CKG topology:

```
update_strength(node_v) = βᵢ(Mₜ, s) × Π_{u ∈ parents(v)} P_eff(u)^(1 + d_{u→v})
```

If prerequisites are shaky, the new concept doesn't stick — hard concepts with high `d_{u→v}` penalize weak prior mastery severely.

---

### Age of Information (AoI) Memory Model

Each concept node carries a staleness clock `Δ_v(t)` — time since last meaningful engagement. This directly models the spacing and testing effects from cognitive science.

#### Decay Functions

```
// Power Law (Ebbinghaus-fitted, recommended)
P_eff(v, t) = P_base(v) × (1 + Δ_v(t))^(−λ_eff(v))

// Retrieval-stabilized: each successful retrieval reduces effective decay rate
λ_eff(v) = λ / (1 + κ × RS(v))
```

Each successful retrieval makes the concept more resistant to forgetting — directly modelling **spaced repetition**.

#### AoI Reset by Event Type

| Event Type | AoI Reset | RS Change |
|---|---|---|
| expose (matched modality) | Δ → 0 | — |
| expose (mismatched) | Δ → Δ × 0.5 | — |
| quiz (correct + feedback) | Δ → 0 | RS += 1 |
| quiz (correct, no feedback) | Δ → 0 | RS += 0.5 |
| quiz (wrong + feedback) | Δ → Δ × 0.3 | RS −= 0.25 |
| quiz (wrong, no feedback) | Δ → Δ × 0.7 | — |
| discuss (explained to peer) | Δ → 0 | RS += 0.75 ← protégé effect |
| discuss (listened) | Δ → Δ × β_p | — |
| summarize | Δ → 0 for active WM nodes | RS += 0.25 |

#### Graph-Aware AoI Propagation

Reviewing a node partially refreshes its neighbors — modelling how revisiting calculus slightly refreshes algebra:

```
# Child nodes (downstream in CKG):
Δ_c → Δ_c × (1 − w(v→c) × P_base(v))   // parent mastery gates benefit

# Parent nodes (upstream — small reverse activation):
Δ_p → Δ_p × (1 − 0.15)
```

#### Spacing Effect

Learning gain peaks at an intermediate staleness — not too soon, not too late:

```
spacing_bonus(Δ_v) = Δ_v × exp(−Δ_v / Δ_optimal)
effective_learning_rate = α × μ × spacing_bonus(Δ_v) × modality_match × E
```

`Δ_optimal` is a student parameter — faster learners have shorter optimal spacing.

#### Anxiety × AoI Interaction

Anxiety impairs retrieval, not storage. Failed retrieval due to anxiety does **not** fully reset AoI:

```
P_retrieve(v) = P_eff(v, t) × (1 − θ × quiz_pressure) + θ_floor
```

Anxious students underperform on quizzes and accumulate higher AoI over time, compounding their disadvantage.

---

### Topic Difficulty (CKG Parameters)

Difficulty is a **CKG attribute** — a property of the knowledge structure, not the learner. Students differ in how they *respond* to difficulty.

**Difficulty enters four places in the DBN:**

| Where | Formula |
|---|---|
| Base mastery update | `f(d_v) = (1 − d_v)^β_student` |
| Forgetting rate | `λ_eff(v) = λ · (1 + γ · d_v) / (1 + κ · RS_v)` |
| Prerequisite gate | `Π P_eff(u)^(1 + d_{u→v})` — hard leaps penalize weak prerequisites |
| Quiz noise | `P(O_v=1) = P_eff · (1 − θ·pressure) · (1 − ρ · d_v) + floor` |

**Student × Difficulty interaction:**

| | Low d_v | High d_v |
|---|---|---|
| **High α** (fast learner) | Races ahead | Still learns, just slower |
| **Low α, high WM** | Steady | Gets it if prerequisites solid |
| **High θ** (anxious) | Fine until quiz | Anxiety + hard topic compounds badly |
| **Low PK** (weak prior) | Manageable | Prerequisite gate collapses — complete block |

The bottom-right cell — low prior knowledge + high difficulty + weak prerequisites — is the **mastery bottleneck** the simulation is designed to surface.

---

### Simulation Loop

```python
for each event in teaching_method:
    for each student in cohort:
        1. Update engagement E (cognitive fatigue decay + event-type boost)
        2. Compute effective_stimulus = raw_stimulus × E × modality_match(student, event)
        3. Identify target subgraph of CKG; check prerequisite mastery
        4. Compute βᵢ(Mₜ, s) — joint teaching × student profile learning gain
        5. Sample student response (quiz answer, discussion output)
        6. Update P_base(v) via logistic learning model
        7. Update Δ_v (AoI reset per event-type table)
        8. Update RS(v) (retrieval strength per event-type table)
        9. Propagate AoI updates to CKG neighbors
       10. Check for misconception signals (high P_eff + patterned wrong O_v)

    [if discuss event]: run peer-exchange — partial SSKG averaging weighted by peer_influence

after all events:
    compute cohort-level mastery metrics per CKG node
    compute Gromov-Wasserstein distance: student SSKG vs. CKG
    compare across teaching methods
```

---

### Distance Measurement (Gromov-Wasserstein)

After each week, the student's SSKG distance to the CKG is computed:

```
p_ckg  = uniform distribution (1/n) — teacher knows all concepts equally
p_sskg = normalized P_eff profile — student's retrievable knowledge distribution

C_ckg  = shortest-path cost matrix over concept graph (normalized)
C_sskg = C_ckg × (1 − p_sskg[:, None])

distance = GW(C_sskg, C_ckg, p_sskg, p_ckg)  ∈ [0, 1]
```

- `0` = student has fully mastered the course structure
- `1` = maximally different from the target knowledge state

The distance captures not just what the student knows but **how their knowledge is structured** relative to the CKG — two students with similar overall mastery but different misconception topologies will show different distances.

---

### Teaching Effectiveness Metrics

| Metric | Formula |
|---|---|
| Expected mastery gain | E[K_T \| M₁:T] − E[K_T \| baseline] |
| Time to mastery threshold | min t : E[kᵢ_t] ≥ θ_mastery for all i |
| Bottleneck detection | nodes where E[kᵢ_T] remains low under all methods |
| Adaptive efficiency | mastery gain per unit instructional time given student's K_{t-1} and profile |

---

## Data Persistence

All state is persisted as JSON on the filesystem — no database required.

```
backend/uploads/
├── courses/
│   └── course-{id}/
│       ├── course.json          # Course + KnowledgeGraph
│       ├── extracted_text.txt   # Combined text from all uploaded files
│       └── files/               # Original uploads
├── simulations/
│   └── sim-{id}/
│       ├── state.json           # SimulationState
│       ├── students.json        # All StudentAgent states
│       └── results/
│           └── week_01.json     # Per-week distance snapshot
└── reports/
    └── report-{id}/
        └── report.json          # Report + all sections
```

---

## Course Setup Wizard

The 4-step wizard guides you from raw materials to a running simulation:

1. **Upload** — drag-and-drop PDFs, TXT, or Markdown files; set course name and teaching requirement
2. **CKG Extraction** — Gemini extracts concepts and relationships; progress bar with live status
3. **Agent Setup** — choose cohort size, archetypes, and weeks
4. **Strategy** — set activity signal strengths (0–1) or click "Suggest" for LLM-recommended defaults

---

## Report Sections

Each generated report contains five sections (written sequentially by an LLM, enabling streaming):

1. **Executive Summary** — key findings, best/worst performers, recommendations at a glance
2. **Cohort Learning Trajectory** — week-by-week distance history analysis
3. **Individual Student Analysis** — breakdown by archetype, at-risk identification
4. **Teaching Strategy Effectiveness** — activity-to-outcome analysis, allocation table
5. **Recommendations & Next Steps** — concrete interventions, strategy adjustments

---

## License

MIT
