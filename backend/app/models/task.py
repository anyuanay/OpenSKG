from enum import Enum
from datetime import datetime
from pydantic import BaseModel
from typing import Optional
import threading


class TaskStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"


class Task(BaseModel):
    task_id: str
    task_type: str
    status: TaskStatus = TaskStatus.pending
    progress: int = 0
    message: str = ""
    result: Optional[dict] = None
    error: Optional[str] = None
    created_at: datetime = datetime.utcnow()

    def to_api_dict(self) -> dict:
        return {
            "task_id": self.task_id,
            "task_type": self.task_type,
            "status": self.status.value,
            "progress": self.progress,
            "message": self.message,
            "result": self.result,
            "error": self.error,
        }


class TaskManager:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._tasks: dict[str, Task] = {}
                cls._instance._task_lock = threading.Lock()
        return cls._instance

    def create(self, task_id: str, task_type: str) -> Task:
        task = Task(task_id=task_id, task_type=task_type)
        with self._task_lock:
            self._tasks[task_id] = task
        return task

    def get(self, task_id: str) -> Optional[Task]:
        with self._task_lock:
            return self._tasks.get(task_id)

    def update(self, task_id: str, **kwargs):
        with self._task_lock:
            task = self._tasks.get(task_id)
            if task:
                for k, v in kwargs.items():
                    setattr(task, k, v)


task_manager = TaskManager()
