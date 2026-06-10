import random
from app.models.simulation import StudentAgent, LearningParams, NodeState
from app.models.course import KnowledgeGraph

# Archetype base templates (Layer 3 process parameters)
ARCHETYPE_PARAMS: dict[str, dict] = {
    "diligent": dict(
        learning_rate=0.15, decay_rate=0.05, wm_capacity=7, processing_speed=0.9,
        modality_weights={"visual": 0.25, "auditory": 0.25, "reading": 0.30, "kinesthetic": 0.20},
        prior_knowledge=0.15, difficulty_sensitivity=0.8,
        baseline_engagement=0.85, motivation=1.2, anxiety=0.1,
        self_monitoring=0.8, help_seeking=0.5, peer_influence=0.25, peer_contribution=0.4,
    ),
    "average": dict(
        learning_rate=0.10, decay_rate=0.10, wm_capacity=5, processing_speed=0.7,
        modality_weights={"visual": 0.25, "auditory": 0.25, "reading": 0.25, "kinesthetic": 0.25},
        prior_knowledge=0.10, difficulty_sensitivity=1.0,
        baseline_engagement=0.70, motivation=1.0, anxiety=0.2,
        self_monitoring=0.5, help_seeking=0.3, peer_influence=0.30, peer_contribution=0.3,
    ),
    "struggling": dict(
        learning_rate=0.05, decay_rate=0.18, wm_capacity=3, processing_speed=0.5,
        modality_weights={"visual": 0.25, "auditory": 0.25, "reading": 0.25, "kinesthetic": 0.25},
        prior_knowledge=0.05, difficulty_sensitivity=1.5,
        baseline_engagement=0.55, motivation=0.7, anxiety=0.55,
        self_monitoring=0.3, help_seeking=0.2, peer_influence=0.35, peer_contribution=0.15,
    ),
    "visual": dict(
        learning_rate=0.12, decay_rate=0.08, wm_capacity=6, processing_speed=0.8,
        modality_weights={"visual": 0.55, "auditory": 0.15, "reading": 0.20, "kinesthetic": 0.10},
        prior_knowledge=0.10, difficulty_sensitivity=1.0,
        baseline_engagement=0.80, motivation=1.0, anxiety=0.2,
        self_monitoring=0.6, help_seeking=0.35, peer_influence=0.30, peer_contribution=0.3,
    ),
    "auditory": dict(
        learning_rate=0.12, decay_rate=0.08, wm_capacity=6, processing_speed=0.8,
        modality_weights={"visual": 0.15, "auditory": 0.55, "reading": 0.15, "kinesthetic": 0.15},
        prior_knowledge=0.10, difficulty_sensitivity=1.0,
        baseline_engagement=0.80, motivation=1.0, anxiety=0.2,
        self_monitoring=0.6, help_seeking=0.35, peer_influence=0.30, peer_contribution=0.3,
    ),
}

ATTENDANCE_RATES: dict[str, float] = {
    "diligent":   0.95,
    "average":    0.75,
    "struggling": 0.60,
    "visual":     0.80,
    "auditory":   0.85,
}

NAMES = [
    "Alice", "Bob", "Charlie", "Diana", "Ethan", "Fiona", "George", "Hannah", "Ivan", "Julia",
    "Kevin", "Laura", "Marcus", "Nina", "Oscar", "Petra", "Quinn", "Rachel", "Sam", "Tina",
    "Ulrich", "Vera", "Walter", "Xena", "Yusuf", "Zara", "Aaron", "Beth", "Carlos", "Daisy",
]

# Per-param Gaussian jitter std (as fraction of the base value range)
_JITTER = {
    "learning_rate": 0.02, "decay_rate": 0.02, "processing_speed": 0.05,
    "prior_knowledge": 0.03, "difficulty_sensitivity": 0.1,
    "baseline_engagement": 0.05, "motivation": 0.1, "anxiety": 0.05,
    "self_monitoring": 0.05, "help_seeking": 0.05,
    "peer_influence": 0.05, "peer_contribution": 0.05,
}


def _jitter(base: dict) -> dict:
    out = dict(base)
    for key, std in _JITTER.items():
        if key in out:
            out[key] = max(0.0, out[key] + random.gauss(0, std))
    # Clamp floats that must stay in [0, 1]
    for key in ("decay_rate", "processing_speed", "prior_knowledge", "baseline_engagement",
                "motivation", "anxiety", "self_monitoring", "help_seeking",
                "peer_influence", "peer_contribution"):
        if key in out:
            out[key] = max(0.0, min(1.5, out[key]))
    out["learning_rate"] = max(0.01, out["learning_rate"])
    return out


class StudentFactory:
    def create_cohort(
        self,
        count: int,
        archetypes: list[str],
        ckg: KnowledgeGraph,
        simulation_id: str,
    ) -> list[StudentAgent]:
        students = []
        for i in range(count):
            archetype = archetypes[i % len(archetypes)]
            name = NAMES[i % len(NAMES)]

            base = ARCHETYPE_PARAMS.get(archetype, ARCHETYPE_PARAMS["average"])
            params_dict = _jitter(base)
            params = LearningParams(**params_dict)

            # Initialize node_states: low baseline p_base = p_eff, aoi = 0, rs = 0
            node_states = {
                c.id: NodeState(
                    p_base=round(random.uniform(0.05, 0.15), 3),
                    p_eff=round(random.uniform(0.05, 0.15), 3),
                    aoi=0.0,
                    rs=0.0,
                )
                for c in ckg.concepts
            }

            base_attendance = ATTENDANCE_RATES.get(archetype, 0.75)
            attendance = max(0.0, min(1.0, base_attendance + random.uniform(-0.05, 0.05)))

            students.append(StudentAgent(
                id=f"student-{i + 1}",
                name=name,
                archetype=archetype,
                node_states=node_states,
                sskg_distance=1.0,
                attendance_rate=round(attendance, 3),
                engagement=round(params.baseline_engagement, 3),
                learning_params=params,
                simulation_id=simulation_id,
            ))
        return students
