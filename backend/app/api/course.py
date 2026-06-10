from flask import Blueprint, request, jsonify, current_app
import uuid
import threading
from pathlib import Path

course_bp = Blueprint("course", __name__)


def get_upload_dir() -> str:
    return current_app.config["UPLOAD_DIR"]


@course_bp.get("/list")
def list_courses():
    from app.models.course import Course
    courses = Course.list_all(get_upload_dir())
    return jsonify([c.to_api_dict() for c in courses])


@course_bp.get("/<course_id>")
def get_course(course_id: str):
    from app.models.course import Course
    try:
        course = Course.load(course_id, get_upload_dir())
        return jsonify(course.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404


@course_bp.delete("/<course_id>")
def delete_course(course_id: str):
    from app.models.course import Course
    try:
        course = Course.load(course_id, get_upload_dir())
        course.delete(get_upload_dir())
        return jsonify({"success": True})
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404


@course_bp.post("/<course_id>/reset")
def reset_course(course_id: str):
    from app.models.course import Course, CourseStatus
    try:
        course = Course.load(course_id, get_upload_dir())
        course.status = CourseStatus.created
        course.ckg_graph = None
        course.save(get_upload_dir())
        return jsonify(course.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404


@course_bp.post("/ingest")
def ingest_course():
    from app.models.course import Course, CourseStatus, FileInfo
    from app.services.file_parser import FileParser

    name = request.form.get("name", "Untitled Course")
    teaching_req = request.form.get("teaching_requirement", "")
    files = request.files.getlist("files")

    if not files or all(not f.filename for f in files):
        return jsonify({"error": "No files provided"}), 400

    course_id = f"course-{uuid.uuid4().hex[:8]}"
    upload_dir = get_upload_dir()
    course_files_dir = Path(upload_dir) / "courses" / course_id / "files"
    course_files_dir.mkdir(parents=True, exist_ok=True)

    parser = FileParser()
    file_infos = []
    all_text = []

    for f in files:
        if not f.filename:
            continue
        safe_name = Path(f.filename).name
        dest = course_files_dir / safe_name
        f.save(str(dest))
        try:
            text = parser.parse(dest)
            all_text.append(text)
        except Exception as e:
            current_app.logger.warning(f"Could not parse {safe_name}: {e}")
        file_infos.append(FileInfo(
            filename=safe_name,
            size=dest.stat().st_size,
            content_type=f.content_type or "application/octet-stream",
        ))

    # Save combined extracted text one level up from files/
    text_path = Path(upload_dir) / "courses" / course_id / "extracted_text.txt"
    text_path.write_text("\n\n".join(all_text), encoding="utf-8")

    course = Course(
        id=course_id,
        name=name,
        status=CourseStatus.created,
        files=file_infos,
        teaching_requirement=teaching_req,
    )
    course.save(upload_dir)

    return jsonify({
        "course_id": course.id,
        "name": course.name,
        "file_count": len(course.files),
    })


@course_bp.post("/<course_id>/ckg/build")
def build_ckg(course_id: str):
    from app.models.course import Course, CourseStatus
    from app.models.task import task_manager

    upload_dir = get_upload_dir()
    try:
        course = Course.load(course_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404

    task_id = f"ckg-{uuid.uuid4().hex[:8]}"
    task = task_manager.create(task_id, "ckg_build")

    course.status = CourseStatus.ckg_building
    course.save(upload_dir)

    # Capture app reference for use inside thread
    app = current_app._get_current_object()

    def run_extraction():
        from app.services.ckg_extractor import CKGExtractor
        from app.models.task import TaskStatus

        with app.app_context():
            try:
                task_manager.update(
                    task_id, status=TaskStatus.processing, progress=10,
                    message="Reading course text...",
                )

                text_path = Path(upload_dir) / "courses" / course_id / "extracted_text.txt"
                if not text_path.exists():
                    raise FileNotFoundError(
                        "No extracted text found. Re-ingest the course."
                    )
                text = text_path.read_text(encoding="utf-8")

                api_key = app.config.get("GOOGLE_API_KEY")
                if not api_key:
                    raise ValueError("GOOGLE_API_KEY not configured")

                model = app.config.get("CKG_EXTRACTION_MODEL", "gemini-2.5-flash")
                extractor = CKGExtractor(api_key=api_key, model=model)

                def progress_cb(pct: int, msg: str):
                    task_manager.update(
                        task_id,
                        progress=10 + int(pct * 0.8),
                        message=msg,
                    )

                kg = extractor.extract(text, progress_cb=progress_cb)

                task_manager.update(task_id, progress=92, message="Saving knowledge graph...")
                course2 = Course.load(course_id, upload_dir)
                course2.ckg_graph = kg
                course2.status = CourseStatus.ckg_completed
                course2.save(upload_dir)

                task_manager.update(
                    task_id,
                    status=TaskStatus.completed,
                    progress=100,
                    message=(
                        f"Extracted {len(kg.concepts)} concepts, "
                        f"{len(kg.relationships)} relationships"
                    ),
                    result={
                        "node_count": len(kg.concepts),
                        "edge_count": len(kg.relationships),
                        "ontology": [c.name for c in kg.concepts[:10]],
                    },
                )
            except Exception as e:
                task_manager.update(
                    task_id,
                    status=TaskStatus.failed,
                    message=str(e),
                    error=str(e),
                )
                try:
                    c = Course.load(course_id, upload_dir)
                    c.status = CourseStatus.created
                    c.save(upload_dir)
                except Exception:
                    pass

    thread = threading.Thread(target=run_extraction, daemon=True)
    thread.start()

    return jsonify(task.to_api_dict())


@course_bp.get("/task/<task_id>")
def get_task(task_id: str):
    from app.models.task import task_manager
    task = task_manager.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    return jsonify(task.to_api_dict())


@course_bp.get("/<course_id>/ckg/data")
def get_ckg_data(course_id: str):
    from app.models.course import Course
    upload_dir = get_upload_dir()
    try:
        course = Course.load(course_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404

    if not course.ckg_graph:
        return jsonify({"error": "CKG not built yet"}), 400

    kg = course.ckg_graph
    nodes = [
        {
            "id": c.id,
            "label": c.name,
            "weight": 0.5 + (0.5 / max(len(kg.concepts), 1)),
            "is_root": not any(r.target == c.id for r in kg.relationships),
        }
        for c in kg.concepts
    ]
    edges = [
        {
            "source": r.source,
            "target": r.target,
            "relation": "prerequisite" if r.mcq_potential == "high" else "related",
            "weight": {"high": 0.9, "medium": 0.6, "low": 0.3}.get(r.mcq_potential, 0.5),
        }
        for r in kg.relationships
    ]
    return jsonify({"nodes": nodes, "edges": edges, "total_pages": 1})


@course_bp.post("/<course_id>/strategy/suggest")
def suggest_strategy(course_id: str):
    """Return a default strategy suggestion."""
    from app.models.simulation import WeeklyStrategy
    return jsonify(WeeklyStrategy.default().model_dump())


@course_bp.post("/<course_id>/strategy")
def set_strategy(course_id: str):
    from app.models.course import Course
    upload_dir = get_upload_dir()
    try:
        Course.load(course_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Course not found"}), 404
    # Strategy is stored on the simulation, not the course — just acknowledge
    return jsonify({"success": True})
