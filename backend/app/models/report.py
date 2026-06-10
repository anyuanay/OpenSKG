from enum import Enum
from datetime import datetime
from pydantic import BaseModel
from typing import Optional
import shutil
from pathlib import Path


class ReportStatus(str, Enum):
    pending = "pending"
    generating = "generating"
    completed = "completed"
    failed = "failed"


class SectionStatus(str, Enum):
    pending = "pending"
    generating = "generating"
    completed = "completed"
    failed = "failed"


class ReportSection(BaseModel):
    index: int
    title: str
    content: str = ""
    status: SectionStatus = SectionStatus.pending
    chart_type: Optional[str] = None


class Report(BaseModel):
    id: str
    simulation_id: str
    status: ReportStatus = ReportStatus.pending
    sections: list[ReportSection] = []
    total_sections: int = 0
    created_at: datetime = datetime.utcnow()

    def report_dir(self, upload_dir: str) -> Path:
        return Path(upload_dir) / "reports" / self.id

    @property
    def completed_sections(self) -> int:
        return sum(1 for s in self.sections if s.status == SectionStatus.completed)

    def save(self, upload_dir: str):
        d = self.report_dir(upload_dir)
        d.mkdir(parents=True, exist_ok=True)
        (d / "report.json").write_text(self.model_dump_json(indent=2), encoding="utf-8")

    @classmethod
    def load(cls, report_id: str, upload_dir: str) -> "Report":
        path = Path(upload_dir) / "reports" / report_id / "report.json"
        if not path.exists():
            raise FileNotFoundError(f"Report not found: {report_id}")
        return cls.model_validate_json(path.read_text(encoding="utf-8"))

    @classmethod
    def find_by_simulation(cls, sim_id: str, upload_dir: str) -> Optional["Report"]:
        base = Path(upload_dir) / "reports"
        if not base.exists():
            return None
        for d in base.iterdir():
            try:
                r = cls.load(d.name, upload_dir)
                if r.simulation_id == sim_id:
                    return r
            except Exception:
                pass
        return None

    @classmethod
    def list_all(cls, upload_dir: str) -> list["Report"]:
        base = Path(upload_dir) / "reports"
        if not base.exists():
            return []
        reports = []
        for d in sorted(base.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            try:
                reports.append(cls.load(d.name, upload_dir))
            except Exception:
                pass
        return reports

    def to_api_dict(self) -> dict:
        return {
            "id": self.id,
            "simulation_id": self.simulation_id,
            "status": self.status.value,
            "total_sections": self.total_sections,
            "completed_sections": self.completed_sections,
            "created_at": self.created_at.isoformat(),
        }
