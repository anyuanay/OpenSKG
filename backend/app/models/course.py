from enum import Enum
from datetime import datetime
from pydantic import BaseModel
from typing import Optional, Literal
import shutil
from pathlib import Path


class CourseStatus(str, Enum):
    created = "created"
    ckg_building = "ckg_building"
    ckg_completed = "ckg_completed"


class FileInfo(BaseModel):
    filename: str
    size: int
    content_type: str


class Concept(BaseModel):
    id: str
    name: str
    provenance: str
    rationale: str
    difficulty: Optional[Literal["Easy", "Medium", "Hard"]] = None
    cognitive_level: Optional[Literal["Remember", "Understand", "Apply", "Analyze", "Evaluate"]] = None


class Relationship(BaseModel):
    source: str
    target: str
    name: str
    mcq_potential: Literal["high", "medium", "low"]
    provenance: str
    rationale: str


class KnowledgeGraph(BaseModel):
    concepts: list[Concept]
    relationships: list[Relationship]


class Course(BaseModel):
    id: str
    name: str
    status: CourseStatus
    files: list[FileInfo] = []
    ckg_graph: Optional[KnowledgeGraph] = None
    teaching_requirement: str = ""
    created_at: datetime = datetime.utcnow()

    def course_dir(self, upload_dir: str) -> Path:
        return Path(upload_dir) / "courses" / self.id

    def save(self, upload_dir: str):
        d = self.course_dir(upload_dir)
        d.mkdir(parents=True, exist_ok=True)
        (d / "course.json").write_text(self.model_dump_json(indent=2), encoding="utf-8")

    @classmethod
    def load(cls, course_id: str, upload_dir: str) -> "Course":
        path = Path(upload_dir) / "courses" / course_id / "course.json"
        if not path.exists():
            raise FileNotFoundError(f"Course not found: {course_id}")
        return cls.model_validate_json(path.read_text(encoding="utf-8"))

    @classmethod
    def list_all(cls, upload_dir: str) -> list["Course"]:
        base = Path(upload_dir) / "courses"
        if not base.exists():
            return []
        courses = []
        for d in sorted(base.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            try:
                courses.append(cls.load(d.name, upload_dir))
            except Exception:
                pass
        return courses

    def delete(self, upload_dir: str):
        d = self.course_dir(upload_dir)
        if d.exists():
            shutil.rmtree(d)

    def to_api_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "status": self.status.value,
            "file_count": len(self.files),
            "created_at": self.created_at.isoformat(),
            "graph_id": self.id if self.ckg_graph else None,
        }
