from flask import Blueprint, request, jsonify, current_app, send_file
import uuid
import threading
import json
import io
from pathlib import Path

simulation_bp = Blueprint("simulation", __name__)

# Track running simulation threads keyed by sim_id
_running_threads: dict[str, threading.Thread] = {}


def get_upload_dir() -> str:
    return current_app.config["UPLOAD_DIR"]


def _load_students(sim_id: str, upload_dir: str):
    from app.models.simulation import StudentAgent
    path = Path(upload_dir) / "simulations" / sim_id / "students.json"
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return [StudentAgent.model_validate(s) for s in data]


def _save_students(sim_id: str, students, upload_dir: str):
    path = Path(upload_dir) / "simulations" / sim_id / "students.json"
    path.write_text(
        json.dumps([s.model_dump(mode="json") for s in students], indent=2),
        encoding="utf-8",
    )


def _run_simulation(sim_id: str, upload_dir: str, app):
    """Background thread: advance the simulation week by week."""
    with app.app_context():
        from app.models.simulation import SimulationState, SimulationStatus, WeeklyStrategy
        from app.models.course import Course
        from app.services.learning_simulator import LearningSimulator
        from app.services.sskg_distance import SSKGDistanceCalculator
        from app.services.ckg_builder import CKGBuilder

        try:
            sim = SimulationState.load(sim_id, upload_dir)
            course = Course.load(sim.course_id, upload_dir)
            students = _load_students(sim_id, upload_dir)

            if not course.ckg_graph:
                return

            builder = CKGBuilder()
            ckg_graph = builder.build(course.ckg_graph)
            simulator = LearningSimulator()
            distance_calc = SSKGDistanceCalculator()
            strategy = sim.strategy or WeeklyStrategy.default()

            for week in range(sim.current_week + 1, sim.total_weeks + 1):
                # Reload sim to check for pause/stop signals
                sim = SimulationState.load(sim_id, upload_dir)
                if sim.status in (SimulationStatus.paused, SimulationStatus.stopped):
                    break

                # Simulate each student for this week
                new_students = []
                for student in students:
                    updated = simulator.simulate_week(
                        student, strategy, course.ckg_graph, week
                    )
                    dist = distance_calc.compute(updated, ckg_graph)
                    updated.sskg_distance = dist
                    updated.sskg_distance_history.append(dist)
                    new_students.append(updated)
                students = new_students

                # Update simulation state
                mean_dist = sum(s.sskg_distance for s in students) / len(students)
                sim.current_week = week
                sim.cohort_distance_mean = round(mean_dist, 4)
                sim.cohort_distance_history.append(round(mean_dist, 4))

                if week == sim.total_weeks:
                    sim.status = SimulationStatus.completed

                sim.save(upload_dir)
                _save_students(sim_id, students, upload_dir)

                # Save per-week snapshot
                results_dir = Path(upload_dir) / "simulations" / sim_id / "results"
                results_dir.mkdir(exist_ok=True)
                week_data = {
                    "week": week,
                    "cohort_mean": mean_dist,
                    "students": [
                        {"id": s.id, "distance": s.sskg_distance}
                        for s in students
                    ],
                }
                (results_dir / f"week_{week:02d}.json").write_text(
                    json.dumps(week_data, indent=2), encoding="utf-8"
                )

        except Exception:
            try:
                from app.models.simulation import SimulationState, SimulationStatus
                sim = SimulationState.load(sim_id, upload_dir)
                sim.status = SimulationStatus.stopped
                sim.save(upload_dir)
            except Exception:
                pass


@simulation_bp.post("/prepare")
def prepare_simulation():
    from app.models.simulation import SimulationState, SimulationStatus
    from app.models.course import Course
    from app.services.student_factory import StudentFactory

    body = request.get_json() or {}
    course_id = body.get("course_id")
    student_count = int(body.get("student_count", 30))
    archetypes = body.get(
        "archetypes", ["diligent", "average", "struggling", "visual", "auditory"]
    )
    weeks = int(body.get("weeks", 12))

    upload_dir = get_upload_dir()

    if not course_id:
        return jsonify({"error": "course_id is required"}), 400

    try:
        course = Course.load(course_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404

    if not course.ckg_graph:
        return jsonify({"error": "CKG not built. Build CKG first."}), 400

    sim_id = f"sim-{uuid.uuid4().hex[:8]}"

    factory = StudentFactory()
    students = factory.create_cohort(student_count, archetypes, course.ckg_graph, sim_id)

    sim = SimulationState(
        id=sim_id,
        course_id=course_id,
        status=SimulationStatus.ready,
        total_weeks=weeks,
        student_count=student_count,
    )
    sim.save(upload_dir)
    _save_students(sim_id, students, upload_dir)

    return jsonify(sim.to_api_dict())


@simulation_bp.get("/list")
def list_simulations():
    from app.models.simulation import SimulationState
    sims = SimulationState.list_all(get_upload_dir())
    return jsonify([s.to_api_dict() for s in sims])


@simulation_bp.get("/<sim_id>")
def get_simulation(sim_id: str):
    from app.models.simulation import SimulationState
    try:
        sim = SimulationState.load(sim_id, get_upload_dir())
        return jsonify(sim.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404


@simulation_bp.get("/<sim_id>/status")
def get_simulation_status(sim_id: str):
    return get_simulation(sim_id)


@simulation_bp.post("/<sim_id>/run")
def run_simulation(sim_id: str):
    from app.models.simulation import SimulationState, SimulationStatus
    upload_dir = get_upload_dir()
    try:
        sim = SimulationState.load(sim_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404

    sim.status = SimulationStatus.running
    sim.save(upload_dir)

    thread = threading.Thread(
        target=_run_simulation,
        args=(sim_id, upload_dir, current_app._get_current_object()),
        daemon=True,
    )
    _running_threads[sim_id] = thread
    thread.start()

    return jsonify(sim.to_api_dict())


@simulation_bp.post("/<sim_id>/pause")
def pause_simulation(sim_id: str):
    from app.models.simulation import SimulationState, SimulationStatus
    upload_dir = get_upload_dir()
    try:
        sim = SimulationState.load(sim_id, upload_dir)
        sim.status = SimulationStatus.paused
        sim.save(upload_dir)
        return jsonify(sim.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404


@simulation_bp.post("/<sim_id>/resume")
def resume_simulation(sim_id: str):
    from app.models.simulation import SimulationState, SimulationStatus
    upload_dir = get_upload_dir()
    try:
        sim = SimulationState.load(sim_id, upload_dir)
        sim.status = SimulationStatus.running
        sim.save(upload_dir)
        thread = threading.Thread(
            target=_run_simulation,
            args=(sim_id, upload_dir, current_app._get_current_object()),
            daemon=True,
        )
        _running_threads[sim_id] = thread
        thread.start()
        return jsonify(sim.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404


@simulation_bp.post("/<sim_id>/stop")
def stop_simulation(sim_id: str):
    from app.models.simulation import SimulationState, SimulationStatus
    upload_dir = get_upload_dir()
    try:
        sim = SimulationState.load(sim_id, upload_dir)
        sim.status = SimulationStatus.stopped
        sim.save(upload_dir)
        return jsonify(sim.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404


@simulation_bp.get("/<sim_id>/students")
def get_students(sim_id: str):
    upload_dir = get_upload_dir()
    students = _load_students(sim_id, upload_dir)
    return jsonify([s.to_api_dict() for s in students])


@simulation_bp.get("/<sim_id>/distance")
def get_distance(sim_id: str):
    from app.models.simulation import SimulationState
    upload_dir = get_upload_dir()
    try:
        sim = SimulationState.load(sim_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404

    students = _load_students(sim_id, upload_dir)
    weeks_done = sim.current_week

    return jsonify({
        "weeks": list(range(1, weeks_done + 1)),
        "cohort_mean": sim.cohort_distance_history,
        "students": [
            {
                "id": s.id,
                "name": s.name,
                "distances": s.sskg_distance_history,
            }
            for s in students
        ],
    })


@simulation_bp.get("/<sim_id>/events/<int:week>")
def get_events(sim_id: str, week: int):
    """Return week events — stub returning empty list."""
    return jsonify([])


@simulation_bp.get("/<sim_id>/results")
def download_results(sim_id: str):
    from app.models.simulation import SimulationState
    upload_dir = get_upload_dir()
    try:
        sim = SimulationState.load(sim_id, upload_dir)
        students = _load_students(sim_id, upload_dir)
        data = {
            "simulation": sim.to_api_dict(),
            "students": [s.model_dump(mode="json") for s in students],
            "distance_history": sim.cohort_distance_history,
        }
        buf = io.BytesIO(json.dumps(data, indent=2).encode("utf-8"))
        buf.seek(0)
        return send_file(
            buf,
            mimetype="application/json",
            as_attachment=True,
            download_name=f"simulation_{sim_id}_results.json",
        )
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404
