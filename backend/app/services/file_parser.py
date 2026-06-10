import fitz  # PyMuPDF
from charset_normalizer import from_bytes
from pathlib import Path

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB


class FileParser:
    def parse(self, file_path: Path) -> str:
        if file_path.stat().st_size > MAX_FILE_SIZE:
            raise ValueError(f"File too large: {file_path.name}")

        suffix = file_path.suffix.lower()
        if suffix == ".pdf":
            return self._parse_pdf(file_path)
        elif suffix in {".txt", ".md"}:
            return self._parse_text(file_path)
        else:
            raise ValueError(f"Unsupported file type: {suffix}")

    def _parse_pdf(self, file_path: Path) -> str:
        doc = fitz.open(str(file_path))
        texts = []
        for page in doc:
            texts.append(page.get_text())
        doc.close()
        return "\n".join(texts)

    def _parse_text(self, file_path: Path) -> str:
        raw = file_path.read_bytes()
        result = from_bytes(raw)
        best = result.best()
        if best is None:
            return raw.decode("utf-8", errors="replace")
        return str(best)
