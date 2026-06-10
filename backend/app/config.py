import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from the backend root directory
_backend_root = Path(__file__).parent.parent
load_dotenv(_backend_root / ".env")


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "change-me-in-production")

    GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY", "")
    LLM_API_KEY = os.environ.get("LLM_API_KEY", "")
    LLM_BASE_URL = os.environ.get("LLM_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
    LLM_MODEL_NAME = os.environ.get("LLM_MODEL_NAME", "qwen-plus")

    # Resolve UPLOAD_DIR relative to the backend root
    UPLOAD_DIR = os.environ.get("UPLOAD_DIR", str(_backend_root / "uploads"))

    DEFAULT_TOTAL_WEEKS = int(os.environ.get("DEFAULT_TOTAL_WEEKS", 12))
    DEFAULT_STUDENT_COUNT = int(os.environ.get("DEFAULT_STUDENT_COUNT", 30))
    MAX_GW_ITERATIONS = int(os.environ.get("MAX_GW_ITERATIONS", 100))

    CKG_EXTRACTION_MODEL = os.environ.get("CKG_EXTRACTION_MODEL", "gemini-2.5-flash")
    ENABLE_CKG_REFINEMENT = os.environ.get("ENABLE_CKG_REFINEMENT", "false").lower() == "true"

    REPORT_MAX_TOOL_CALLS = int(os.environ.get("REPORT_MAX_TOOL_CALLS", 5))
    REPORT_TEMPERATURE = float(os.environ.get("REPORT_TEMPERATURE", 0.5))
