from flask import Blueprint, request, jsonify, current_app, send_file
import uuid
import threading
import json
import io
import shutil
from pathlib import Path

report_bp = Blueprint("report", __name__)


def get_upload_dir() -> str:
    return current_app.config["UPLOAD_DIR"]


@report_bp.post("/generate")
def generate_report():
    from app.models.report import Report, ReportStatus
    from app.models.simulation import SimulationState

    body = request.get_json() or {}
    sim_id = body.get("simulation_id")
    upload_dir = get_upload_dir()

    if not sim_id:
        return jsonify({"error": "simulation_id is required"}), 400

    try:
        SimulationState.load(sim_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Simulation not found"}), 404

    # Return existing report if one already exists for this simulation
    existing = Report.find_by_simulation(sim_id, upload_dir)
    if existing:
        return jsonify(existing.to_api_dict())

    report_id = f"report-{uuid.uuid4().hex[:8]}"
    report = Report(id=report_id, simulation_id=sim_id)
    report.save(upload_dir)

    app = current_app._get_current_object()

    def run_generation():
        with app.app_context():
            from app.services.report_agent import ReportAgent
            from app.models.report import Report, ReportStatus
            from app.models.simulation import SimulationState, StudentAgent

            try:
                sim = SimulationState.load(sim_id, upload_dir)
                students_path = (
                    Path(upload_dir) / "simulations" / sim_id / "students.json"
                )
                students = []
                if students_path.exists():
                    data = json.loads(students_path.read_text(encoding="utf-8"))
                    students = [StudentAgent.model_validate(s) for s in data]

                api_key = app.config.get("LLM_API_KEY")
                base_url = app.config.get("LLM_BASE_URL")
                model = app.config.get("LLM_MODEL_NAME", "qwen-plus")
                max_calls = int(app.config.get("REPORT_MAX_TOOL_CALLS", 5))
                temperature = float(app.config.get("REPORT_TEMPERATURE", 0.5))

                agent = ReportAgent(
                    api_key=api_key,
                    base_url=base_url,
                    model=model,
                    max_tool_calls=max_calls,
                    temperature=temperature,
                )

                report_obj = Report.load(report_id, upload_dir)
                agent.generate_report(report_obj, sim, students, upload_dir)

            except Exception as e:
                try:
                    r = Report.load(report_id, upload_dir)
                    r.status = ReportStatus.failed
                    r.save(upload_dir)
                except Exception:
                    pass

    thread = threading.Thread(target=run_generation, daemon=True)
    thread.start()

    report_fresh = Report.load(report_id, upload_dir)
    return jsonify(report_fresh.to_api_dict())


@report_bp.post("/generate/status")
def generate_status():
    from app.models.report import Report
    body = request.get_json() or {}
    report_id = body.get("report_id")
    if not report_id:
        return jsonify({"error": "report_id is required"}), 400
    try:
        report = Report.load(report_id, get_upload_dir())
        return jsonify(report.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.get("/list")
def list_reports():
    from app.models.report import Report
    reports = Report.list_all(get_upload_dir())
    return jsonify([r.to_api_dict() for r in reports])


@report_bp.get("/check/<sim_id>")
def check_report(sim_id: str):
    from app.models.report import Report
    report = Report.find_by_simulation(sim_id, get_upload_dir())
    if report:
        return jsonify({"exists": True, "report_id": report.id})
    return jsonify({"exists": False})


@report_bp.get("/by-simulation/<sim_id>")
def get_by_simulation(sim_id: str):
    from app.models.report import Report
    report = Report.find_by_simulation(sim_id, get_upload_dir())
    if not report:
        return jsonify({"error": "Report not found for this simulation"}), 404
    return jsonify(report.to_api_dict())


@report_bp.get("/<report_id>")
def get_report(report_id: str):
    from app.models.report import Report
    try:
        report = Report.load(report_id, get_upload_dir())
        return jsonify(report.to_api_dict())
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.delete("/<report_id>")
def delete_report(report_id: str):
    from app.models.report import Report
    try:
        report = Report.load(report_id, get_upload_dir())
        d = report.report_dir(get_upload_dir())
        if d.exists():
            shutil.rmtree(d)
        return jsonify({"success": True})
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.get("/<report_id>/sections")
def get_sections(report_id: str):
    from app.models.report import Report
    try:
        report = Report.load(report_id, get_upload_dir())
        return jsonify([
            {
                "index": s.index,
                "title": s.title,
                "status": s.status.value,
                "chart_type": s.chart_type,
            }
            for s in report.sections
        ])
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.get("/<report_id>/section/<int:index>")
def get_section(report_id: str, index: int):
    from app.models.report import Report
    try:
        report = Report.load(report_id, get_upload_dir())
        section = next((s for s in report.sections if s.index == index), None)
        if not section:
            return jsonify({"error": "Section not found"}), 404
        return jsonify({
            "index": section.index,
            "title": section.title,
            "content": section.content,
            "status": section.status.value,
            "chart_type": section.chart_type,
        })
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.get("/<report_id>/progress")
def get_progress(report_id: str):
    from app.models.report import Report
    try:
        report = Report.load(report_id, get_upload_dir())
        return jsonify({
            "completed": report.completed_sections,
            "total": report.total_sections,
        })
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.get("/<report_id>/download")
def download_report(report_id: str):
    from app.models.report import Report
    try:
        report = Report.load(report_id, get_upload_dir())
        lines = []
        for s in report.sections:
            lines.append(f"## {s.title}\n\n{s.content}\n\n---\n")
        content = "\n".join(lines)
        buf = io.BytesIO(content.encode("utf-8"))
        buf.seek(0)
        return send_file(
            buf,
            mimetype="text/markdown",
            as_attachment=True,
            download_name=f"report_{report_id}.md",
        )
    except FileNotFoundError:
        return jsonify({"error": "Report not found"}), 404


@report_bp.get("/<report_id>/agent-log")
def get_agent_log(report_id: str):
    """Return agent log — detailed logging not yet implemented."""
    return jsonify([])


@report_bp.post("/chat")
def chat():
    from app.models.report import Report
    from app.models.simulation import SimulationState, StudentAgent
    from app.services.report_agent import ReportAgent

    body = request.get_json() or {}
    report_id = body.get("report_id")
    message = body.get("message", "")
    chat_history = body.get("chat_history", [])
    mode = body.get("mode", "strategy_advisor")
    student_id = body.get("student_id")
    upload_dir = get_upload_dir()

    if not report_id:
        return jsonify({"error": "report_id is required"}), 400

    try:
        report = Report.load(report_id, upload_dir)
        sim = SimulationState.load(report.simulation_id, upload_dir)
    except FileNotFoundError:
        return jsonify({"error": "Report or simulation not found"}), 404

    students_path = Path(upload_dir) / "simulations" / report.simulation_id / "students.json"
    students: list[StudentAgent] = []
    if students_path.exists():
        data = json.loads(students_path.read_text(encoding="utf-8"))
        students = [StudentAgent.model_validate(s) for s in data]

    student_name = None
    if student_id and students:
        student = next((s for s in students if s.id == student_id), None)
        if student:
            student_name = student.name

    api_key = current_app.config.get("LLM_API_KEY")
    base_url = current_app.config.get("LLM_BASE_URL")
    model_name = current_app.config.get("LLM_MODEL_NAME", "qwen-plus")
    temperature = float(current_app.config.get("REPORT_TEMPERATURE", 0.5))

    agent = ReportAgent(
        api_key=api_key,
        base_url=base_url,
        model=model_name,
        temperature=temperature,
    )

    n = len(students)
    mean_dist = sum(s.sskg_distance for s in students) / n if n > 0 else None
    mean_dist_str = f"{mean_dist:.3f}" if mean_dist is not None else "N/A"
    context = (
        f"Course: {sim.course_id}, Weeks: {sim.total_weeks}, "
        f"Students: {sim.student_count}, Mean distance: {mean_dist_str}"
    )

    response_text = agent.chat(
        message=message,
        chat_history=chat_history,
        mode=mode,
        context=context,
        student_name=student_name,
    )

    return jsonify({"message": response_text, "role": "assistant"})
