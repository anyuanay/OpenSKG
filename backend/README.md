# OpenSKG Backend

Flask API for the OpenSKG learning simulation platform. The system models student learning trajectories through a course by extracting a Course Knowledge Graph (CKG) from materials, simulating a cohort of heterogeneous students week-by-week, and generating AI-written analytical reports.

## Architecture Overview

```
Course materials (PDF/TXT/MD)
        │
        ▼
  CKG Extraction (Gemini)
        │
        ▼
  Student Simulation ──► Week-by-week mastery updates (Ebbinghaus decay + learning gains)
        │
        ▼
  SSKG Distance (Gromov-Wasserstein) ──► how far each student's KG is from the course KG
        │
        ▼
  Report Generation (OpenAI-compatible LLM) + Chat
```

All entities are persisted as JSON files under `uploads/`. There is no database.

## Project Structure

```
backend/
├── run.py                     # Entry point
├── pyproject.toml             # Dependencies
├── .env                       # Secrets (not committed)
├── .env.example               # Template
└── app/
    ├── __init__.py            # App factory, CORS
    ├── config.py              # Config from environment
    ├── api/
    │   ├── course.py          # /api/course/*
    │   ├── simulation.py      # /api/simulation/*
    │   └── report.py          # /api/report/*
    ├── models/
    │   ├── course.py          # Course, KnowledgeGraph, Concept, Relationship
    │   ├── simulation.py      # SimulationState, StudentAgent, WeeklyStrategy
    │   ├── report.py          # Report, ReportSection
    │   └── task.py            # Task, TaskManager (in-memory async tracking)
    └── services/
        ├── file_parser.py     # PDF/TXT/MD text extraction
        ├── ckg_extractor.py   # Gemini-based knowledge graph extraction
        ├── ckg_builder.py     # NetworkX graph + cost matrix
        ├── student_factory.py # Cohort generation with archetypes
        ├── learning_simulator.py  # Week simulation (decay + gains)
        ├── sskg_distance.py   # Gromov-Wasserstein distance metric
        └── report_agent.py    # LLM report generation & chat
```

## Setup

**Requirements**: Python 3.11+, [uv](https://github.com/astral-sh/uv)

```bash
cd backend
cp .env.example .env      # fill in API keys
uv sync
```

## Running

```bash
uv run python run.py
```

Server starts at `http://0.0.0.0:5001` by default. CORS is allowed from `localhost:3000`.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `GOOGLE_API_KEY` | — | Gemini API key (CKG extraction) |
| `LLM_API_KEY` | — | API key for report/chat LLM |
| `LLM_BASE_URL` | `https://dashscope.aliyuncs.com/compatible-mode/v1` | OpenAI-compatible LLM endpoint |
| `LLM_MODEL_NAME` | `qwen-plus` | Model name for reports & chat |
| `CKG_EXTRACTION_MODEL` | `gemini-2.5-flash` | Gemini model for CKG extraction |
| `FLASK_HOST` | `0.0.0.0` | Server bind address |
| `FLASK_PORT` | `5001` | Server port |
| `FLASK_DEBUG` | `false` | Flask debug mode |
| `SECRET_KEY` | `change-me-in-production` | Flask secret key |
| `UPLOAD_DIR` | `./uploads` | Data storage directory |
| `DEFAULT_TOTAL_WEEKS` | `12` | Default simulation duration |
| `DEFAULT_STUDENT_COUNT` | `30` | Default cohort size |
| `MAX_GW_ITERATIONS` | `100` | Gromov-Wasserstein max iterations |
| `REPORT_MAX_TOOL_CALLS` | `5` | Max LLM tool calls per report |
| `REPORT_TEMPERATURE` | `0.5` | LLM temperature for reports & chat |

## API Reference

### Courses — `/api/course`

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/list` | List all courses |
| `GET` | `/<course_id>` | Get course details |
| `DELETE` | `/<course_id>` | Delete a course |
| `POST` | `/<course_id>/reset` | Reset course (clears CKG) |
| `POST` | `/ingest` | Upload files and create a course |
| `POST` | `/<course_id>/ckg/build` | Start async CKG extraction |
| `GET` | `/task/<task_id>` | Poll extraction task status |
| `GET` | `/<course_id>/ckg/data` | Get graph visualization data |
| `POST` | `/<course_id>/strategy/suggest` | Get a suggested learning strategy |
| `POST` | `/<course_id>/strategy` | Save the learning strategy |

**Ingest** — `POST /ingest`
```
Content-Type: multipart/form-data
Fields: name, teaching_requirement, files[] (PDF/TXT/MD)
```

### Simulations — `/api/simulation`

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/prepare` | Create a simulation with a student cohort |
| `GET` | `/list` | List all simulations |
| `GET` | `/<sim_id>` | Get simulation state |
| `POST` | `/<sim_id>/run` | Start simulation (async) |
| `POST` | `/<sim_id>/pause` | Pause |
| `POST` | `/<sim_id>/resume` | Resume |
| `POST` | `/<sim_id>/stop` | Stop |
| `GET` | `/<sim_id>/students` | List all student agents |
| `GET` | `/<sim_id>/distance` | SSKG distance history per student |
| `GET` | `/<sim_id>/results` | Download full results as JSON |

**Prepare** — `POST /prepare`
```json
{
  "course_id": "course-abc123",
  "student_count": 30,
  "archetypes": ["diligent", "average", "struggling"],
  "weeks": 12
}
```

**Student archetypes**: `diligent`, `average`, `struggling`, `visual`, `auditory`

### Reports — `/api/report`

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/generate` | Start async report generation |
| `POST` | `/generate/status` | Poll generation status |
| `GET` | `/list` | List all reports |
| `GET` | `/<report_id>` | Get full report |
| `DELETE` | `/<report_id>` | Delete report |
| `GET` | `/<report_id>/sections` | Section list (title + status) |
| `GET` | `/<report_id>/section/<index>` | Single section with content |
| `GET` | `/<report_id>/progress` | `{completed, total}` |
| `GET` | `/<report_id>/download` | Download report as Markdown |
| `GET` | `/check/<sim_id>` | Check if a report exists for a simulation |
| `GET` | `/by-simulation/<sim_id>` | Get report by simulation ID |
| `POST` | `/chat` | Chat with the report agent |

**Generate** — `POST /generate`
```json
{ "simulation_id": "sim-abc123" }
```

**Chat** — `POST /chat`
```json
{
  "report_id": "report-abc123",
  "message": "Which students are most at risk?",
  "chat_history": [],
  "mode": "strategy_advisor",
  "student_id": "student-3"
}
```
Chat modes: `strategy_advisor` (cohort-level advice), `student_interview` (per-student perspective)

## Data Model

### SimulationState

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | `sim-XXXXXXXX` |
| `course_id` | string | |
| `status` | enum | `created \| preparing \| ready \| running \| paused \| completed \| stopped` |
| `current_week` | int | |
| `total_weeks` | int | |
| `student_count` | int | |
| `cohort_distance_history` | float[] | Mean GW distance per week |
| `strategy` | WeeklyStrategy | Activity weights (0–1) |

### StudentAgent

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | `student-N` |
| `archetype` | string | |
| `mastery_profile` | dict | concept_id → mastery (0–1) |
| `sskg_distance` | float | Current GW distance from course KG |
| `sskg_distance_history` | float[] | Per-week history |
| `learning_params` | LearningParams | `base_gain`, `decay_rate`, `attention_span`, `visual_bonus`, `lecture_bonus` |

### WeeklyStrategy

Seven activity intensities, each 0–1:

`lecture_attendance`, `material_reading`, `retrieval_practice`, `spaced_review`, `quiz`, `problem_solving`, `peer_discussion`

## Key Technical Details

**Async operations** — CKG extraction, simulation runs, and report generation run in background threads. Clients poll status endpoints. Progress is tracked by an in-memory `TaskManager` singleton.

**Learning model** — Each simulated week applies Ebbinghaus forgetting decay to existing mastery, then adds learning gains from each activity weighted by concept difficulty and the student's attention span. Mastery is sigmoid-bounded toward 1.0.

**SSKG distance** — Gromov-Wasserstein optimal transport distance between the student's mastery distribution and the course knowledge graph distribution. Falls back to L1 distance if the GW solver fails. Ranges from 0 (perfect alignment) to ~1 (no overlap).

**Report sections** — Executive Summary, Learning Trajectory Analysis, Individual Student Analysis, Strategy Effectiveness, Recommendations. Generated sequentially by the LLM and saved per-section so clients can stream progress.
