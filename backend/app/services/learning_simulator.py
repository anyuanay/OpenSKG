import math
import random
from app.models.simulation import StudentAgent, WeeklyStrategy, TeachingEvent, NodeState
from app.models.course import KnowledgeGraph

# AoI reset multipliers and RS deltas per event outcome
# (event_type, correct/feedback) → (aoi_factor, rs_delta)
_AOI_RS: dict[tuple[str, str], tuple[float, float]] = {
    ("expose",        "matched"):   (0.0,  0.0),
    ("expose",        "mismatched"):(0.5,  0.0),
    ("quiz",          "correct_fb"):(0.0,  1.0),
    ("quiz",          "correct"):   (0.0,  0.5),
    ("quiz",          "wrong_fb"):  (0.3, -0.25),
    ("quiz",          "wrong"):     (0.7,  0.0),
    ("discuss",       "explained"): (0.0,  0.75),
    ("discuss",       "listened"):  (None, 0.0),   # None → scale by peer_influence
    ("worked_example","default"):   (0.0,  0.0),
    ("summarize",     "default"):   (0.0,  0.25),
}

# Engagement spike per event type (additive after decay)
_ENGAGEMENT_SPIKE: dict[str, float] = {
    "expose":        0.0,
    "quiz":          0.15,
    "discuss":       0.20,
    "worked_example":0.05,
    "summarize":     0.05,
}

# Cognitive fatigue decay per event (multiplicative)
_FATIGUE_DECAY = 0.92

# κ: retrieval-stabilization constant (λ_eff = λ / (1 + κ·RS))
_KAPPA = 0.3


def _modality_match(event_modality: str, weights: dict[str, float]) -> float:
    """Return the student's weight for the event's modality."""
    mapping = {
        "verbal": "auditory",
        "auditory": "auditory",
        "visual": "visual",
        "reading": "reading",
        "kinesthetic": "kinesthetic",
    }
    key = mapping.get(event_modality, "auditory")
    return weights.get(key, 0.25)


def _p_eff(state: NodeState, lp) -> float:
    """Compute retrievable mastery from NodeState using AoI power-law decay."""
    lam_eff = lp.decay_rate / (1.0 + _KAPPA * state.rs)
    return state.p_base * ((1.0 + state.aoi) ** (-lam_eff))


def _learning_gain(event: TeachingEvent, student: StudentAgent, d_v: float) -> float:
    """Compute β(Mₜ, s) — joint teaching-method × student-profile learning gain."""
    lp = student.learning_params
    mm = _modality_match(event.modality, lp.modality_weights)
    difficulty_penalty = (1.0 - d_v) ** lp.difficulty_sensitivity
    gain = lp.learning_rate * mm * lp.processing_speed * lp.motivation * difficulty_penalty
    if event.type == "quiz":
        gain *= max(0.0, 1.0 - lp.anxiety)
    return gain


def _apply_event(
    student: StudentAgent,
    event: TeachingEvent,
    concept_map: dict,
    ckg: KnowledgeGraph,
) -> None:
    """Apply one TeachingEvent to the student's node_states in-place."""
    lp = student.learning_params
    mm = _modality_match(event.modality, lp.modality_weights)

    # Engagement update: fatigue then spike
    student.engagement = min(1.0, student.engagement * _FATIGUE_DECAY + _ENGAGEMENT_SPIKE.get(event.type, 0.0))
    E = student.engagement

    # Target concepts: explicit list or all concepts (capped by WM)
    targets = event.target_concepts if event.target_concepts else [c.id for c in ckg.concepts]
    # Working-memory cap: process at most wm_capacity concepts per event
    if len(targets) > lp.wm_capacity:
        targets = random.sample(targets, lp.wm_capacity)

    for cid in targets:
        if cid not in student.node_states:
            student.node_states[cid] = NodeState()
        state = student.node_states[cid]
        concept = concept_map.get(cid)
        d_v = float(getattr(concept, "difficulty", 0.5) or 0.5)

        # Prerequisite gate: product of p_eff of parent concepts
        # (simplified: use CKG relationship list for prerequisites)
        prereq_gate = 1.0
        if hasattr(ckg, "relationships"):
            for rel in ckg.relationships:
                if getattr(rel, "target_id", None) == cid and getattr(rel, "type", "") == "prerequisite":
                    src = student.node_states.get(rel.source_id)
                    if src:
                        prereq_gate *= _p_eff(src, lp)

        # Effective stimulus
        effective_stimulus = E * mm * prereq_gate

        if event.type in ("expose", "worked_example", "summarize"):
            # Passive learning: logistic p_base update
            beta = _learning_gain(event, student, d_v)
            p = _p_eff(state, lp)
            delta = beta * effective_stimulus * (1.0 - p)
            state.p_base = min(1.0, state.p_base + delta)

            # AoI reset
            if mm >= 0.4:  # matched modality
                state.aoi = 0.0
                _AOI_RS[("expose", "matched")]  # noqa (just a reference check)
            else:
                state.aoi *= 0.5

        elif event.type == "quiz":
            # Retrieval attempt
            p = _p_eff(state, lp)
            p_retrieve = p * (1.0 - lp.anxiety) + 0.02  # floor
            correct = random.random() < p_retrieve

            beta = _learning_gain(event, student, d_v)
            if correct:
                state.p_base = min(1.0, state.p_base + beta * 0.3 * (1.0 - state.p_base))
                state.rs = max(0.0, state.rs + (1.0 if event.feedback else 0.5))
                state.aoi = 0.0
            else:
                if event.feedback:
                    # Corrective: moderate p_base update, partial AoI reset
                    state.p_base = min(1.0, state.p_base + beta * 0.5 * (1.0 - state.p_base))
                    state.rs = max(0.0, state.rs - 0.25)
                    state.aoi *= 0.3
                else:
                    state.aoi *= 0.7

        elif event.type == "discuss":
            # Peer learning: small p_base update proportional to peer_influence
            peer_gain = lp.peer_influence * effective_stimulus * 0.5
            state.p_base = min(1.0, state.p_base + peer_gain * (1.0 - state.p_base))
            state.rs = max(0.0, state.rs + 0.75 * lp.peer_contribution)
            state.aoi = 0.0 if lp.peer_contribution > 0.3 else state.aoi * lp.peer_influence

        # Recompute p_eff
        state.p_eff = round(_p_eff(state, lp), 4)
        state.p_base = round(state.p_base, 4)

    # Propagate AoI partial reset to CKG neighbors (non-targeted concepts)
    all_ids = {c.id for c in ckg.concepts}
    non_targets = all_ids - set(targets)
    for cid in non_targets:
        state = student.node_states.get(cid)
        if state:
            # Upstream: small reverse activation
            state.aoi = max(0.0, state.aoi - 0.15 * state.aoi)
            state.p_eff = round(_p_eff(state, student.learning_params), 4)


class LearningSimulator:
    def simulate_week(
        self,
        student: StudentAgent,
        strategy: WeeklyStrategy,
        ckg: KnowledgeGraph,
        week: int,
    ) -> StudentAgent:
        concept_map = {c.id: c for c in ckg.concepts}

        # Increment AoI for all nodes at start of week (time passing)
        for state in student.node_states.values():
            state.aoi += 1.0

        # Attendance check (skip all events if absent — simplification)
        if random.random() > student.attendance_rate:
            # Still update p_eff for decay
            for state in student.node_states.values():
                state.p_eff = round(_p_eff(state, student.learning_params), 4)
            return student

        events = strategy.events if strategy.events else WeeklyStrategy.default().events
        for event in events:
            _apply_event(student, event, concept_map, ckg)

        return student
