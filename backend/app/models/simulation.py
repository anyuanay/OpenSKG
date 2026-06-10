from enum import Enum
from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional
from pathlib import Path


class SimulationStatus(str, Enum):
    created = "created"
    preparing = "preparing"
    ready = "ready"
    running = "running"
    paused = "paused"
    completed = "completed"
    stopped = "stopped"


class NodeState(BaseModel):
    """Per-concept hidden state in the SSKG (Layer 2)."""
    p_base: float = 0.0          # stored mastery (long-term memory)
    p_eff: float = 0.0           # retrievable mastery right now (AoI-gated)
    aoi: float = 0.0             # Age of Information: time since last meaningful engagement
    rs: float = 0.0              # retrieval strength: successful retrieval count (accumulates)


class LearningParams(BaseModel):
    """Layer 3 student process parameters — govern how the SSKG evolves."""
    # Memory architecture
    decay_rate: float = 0.10             # λ: individual forgetting speed
    wm_capacity: int = 5                 # WM: working memory slots (Miller's Law, 1–7)
    processing_speed: float = 0.7        # PS: fraction of event content absorbed per event

    # Learning style (VARK weights, should sum to ~1)
    modality_weights: dict[str, float] = Field(
        default_factory=lambda: {"visual": 0.25, "auditory": 0.25, "reading": 0.25, "kinesthetic": 0.25}
    )

    # Cognitive parameters
    learning_rate: float = 0.10          # α: base speed of p_base update
    prior_knowledge: float = 0.1         # PK: general domain familiarity scalar
    difficulty_sensitivity: float = 1.0  # β_student: how much d_v penalizes learning gain

    # Affective / motivational
    baseline_engagement: float = 0.7     # E₀: starting engagement per event
    motivation: float = 1.0              # μ: multiplicative gate on α
    anxiety: float = 0.2                 # θ: impairs quiz retrieval (Yerkes-Dodson)

    # Metacognitive
    self_monitoring: float = 0.5         # SM: accuracy of own mastery estimates
    help_seeking: float = 0.3            # HS: probability of asking for help

    # Social (for discuss events)
    peer_influence: float = 0.3          # β_p: how much absorbed from peers
    peer_contribution: float = 0.3       # γ_p: how much explained to peers (protégé effect)


class TeachingEvent(BaseModel):
    """A single pedagogical event within a teaching strategy."""
    type: str                            # expose | quiz | discuss | worked_example | summarize
    target_concepts: list[str] = []      # CKG node IDs targeted (empty = whole graph)
    duration: float = 1.0               # relative time units consumed
    modality: str = "verbal"             # verbal | visual | kinesthetic | reading
    difficulty: float = 0.5             # event-level difficulty signal [0, 1]
    feedback: bool = False               # whether corrective feedback is provided
    group_size: int = 1                  # 1 = individual; >1 = peer group


class WeeklyStrategy(BaseModel):
    """A teaching strategy expressed as an ordered sequence of pedagogical events."""
    events: list[TeachingEvent] = Field(default_factory=list)

    @classmethod
    def default(cls) -> "WeeklyStrategy":
        """Balanced default strategy covering core event types."""
        return cls(events=[
            TeachingEvent(type="expose",        modality="verbal",     duration=1.0, difficulty=0.5, feedback=False),
            TeachingEvent(type="worked_example", modality="visual",    duration=0.5, difficulty=0.5, feedback=True),
            TeachingEvent(type="quiz",           modality="reading",   duration=0.5, difficulty=0.6, feedback=True),
            TeachingEvent(type="discuss",        modality="verbal",    duration=0.5, difficulty=0.4, feedback=False, group_size=4),
        ])


class StudentAgent(BaseModel):
    id: str
    name: str
    archetype: str
    node_states: dict[str, NodeState] = {}   # keyed by CKG concept node ID
    sskg_distance: float = 1.0
    sskg_distance_history: list[float] = []
    attendance_rate: float = 0.8
    engagement: float = 0.7                  # current engagement level E ∈ [0, 1]
    learning_params: LearningParams
    simulation_id: str

    def to_api_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "archetype": self.archetype,
            "sskg_distance": round(self.sskg_distance, 4),
            "attendance_rate": round(self.attendance_rate, 2),
            "engagement": round(self.engagement, 3),
            "simulation_id": self.simulation_id,
        }


class SimulationState(BaseModel):
    id: str
    course_id: str
    status: SimulationStatus = SimulationStatus.created
    current_week: int = 0
    total_weeks: int = 12
    student_count: int = 30
    cohort_distance_mean: Optional[float] = None
    cohort_distance_history: list[float] = []
    strategy: Optional[WeeklyStrategy] = None
    created_at: datetime = datetime.utcnow()

    def sim_dir(self, upload_dir: str) -> Path:
        return Path(upload_dir) / "simulations" / self.id

    def save(self, upload_dir: str):
        d = self.sim_dir(upload_dir)
        d.mkdir(parents=True, exist_ok=True)
        (d / "state.json").write_text(self.model_dump_json(indent=2), encoding="utf-8")

    @classmethod
    def load(cls, sim_id: str, upload_dir: str) -> "SimulationState":
        path = Path(upload_dir) / "simulations" / sim_id / "state.json"
        if not path.exists():
            raise FileNotFoundError(f"Simulation not found: {sim_id}")
        return cls.model_validate_json(path.read_text(encoding="utf-8"))

    @classmethod
    def list_all(cls, upload_dir: str) -> list["SimulationState"]:
        base = Path(upload_dir) / "simulations"
        if not base.exists():
            return []
        sims = []
        for d in sorted(base.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            try:
                sims.append(cls.load(d.name, upload_dir))
            except Exception:
                pass
        return sims

    def to_api_dict(self) -> dict:
        return {
            "id": self.id,
            "course_id": self.course_id,
            "status": self.status.value,
            "current_week": self.current_week,
            "total_weeks": self.total_weeks,
            "student_count": self.student_count,
            "graph_id": self.course_id,
            "cohort_distance_mean": self.cohort_distance_mean,
            "cohort_distance_history": self.cohort_distance_history,
            "created_at": self.created_at.isoformat(),
        }
