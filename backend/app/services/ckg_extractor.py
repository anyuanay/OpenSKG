import json
import re
from google import genai
from google.genai import types as genai_types
from app.models.course import KnowledgeGraph, Concept, Relationship

PROMPT_TEMPLATE = """\
<task>
You are an assessment expert on generating Multiple Choice Questions (MCQs) from course content. \
To better assess students' mastery on concepts and relationships of the course content, \
you should first extract a knowledge graph from the course content.
</task>

<KG_relationship>
Define and convert the course content to a list of chronological, logical, and pedagogical \
relationships that are targeted on generating high-quality MCQs for assessing students' ability.
</KG_relationship>

<output>
Output strictly valid JSON with this structure:
{{
  "concepts": [
    {{
      "id": "C1",
      "name": "Concept Name",
      "provenance": "original text from the content",
      "rationale": "Concise explanation of why this concept matters"
    }}
  ],
  "relationships": [
    {{
      "source": "C1",
      "target": "C2",
      "name": "relationship name",
      "mcq_potential": "high | medium | low",
      "provenance": "original text from the content",
      "rationale": "Short explanation of why this relationship exists"
    }}
  ]
}}
</output>

<course_content>
{content}
</course_content>
"""


def fix_invalid_json_escapes(s: str) -> str:
    result = []
    i = 0
    while i < len(s):
        if s[i] == '\\' and i + 1 < len(s):
            next_char = s[i + 1]
            if next_char in '"\\/bfnrt':
                result.append(s[i:i+2])
                i += 2
            elif next_char == 'u' and i + 5 < len(s):
                hex_chars = s[i+2:i+6]
                if all(c in '0123456789abcdefABCDEF' for c in hex_chars):
                    result.append(s[i:i+6])
                    i += 6
                else:
                    result.append('\\\\')
                    i += 1
            else:
                result.append('\\\\')
                i += 1
        else:
            result.append(s[i])
            i += 1
    return ''.join(result)


def extract_json_from_response(text: str):
    if not text:
        return None
    original_text = text
    json_block_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
    if json_block_match:
        text = json_block_match.group(1)
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    for pattern in (r"(\{[\s\S]*\})", r"(\[[\s\S]*\])"):
        json_match = re.search(pattern, text)
        if not json_match and text != original_text:
            json_match = re.search(pattern, original_text)
        if json_match:
            candidate = json_match.group(1)
            try:
                return json.loads(candidate)
            except json.JSONDecodeError:
                pass
            fixed = re.sub(r",(\s*[}\]])", r"\1", candidate)
            try:
                return json.loads(fixed)
            except json.JSONDecodeError:
                pass
            try:
                return json.loads(fix_invalid_json_escapes(fixed))
            except json.JSONDecodeError:
                pass
    return None


class CKGExtractor:
    def __init__(self, api_key: str, model: str = "gemini-2.5-flash"):
        self.client = genai.Client(api_key=api_key)
        self.model = model

    def extract(self, text: str, progress_cb=None) -> KnowledgeGraph:
        """Extract a KnowledgeGraph from the given text.

        Args:
            text: Course content text to extract from.
            progress_cb: Optional callable(progress: int, message: str).
        """
        if progress_cb:
            progress_cb(20, "Preparing extraction prompt...")

        prompt = PROMPT_TEMPLATE.format(content=text)

        if progress_cb:
            progress_cb(40, "Calling Gemini API...")

        response = self.client.models.generate_content(
            model=self.model,
            contents=[genai_types.Part.from_text(text=prompt)],
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=KnowledgeGraph,
            ),
        )

        if progress_cb:
            progress_cb(80, "Parsing response...")

        kg_data = extract_json_from_response(response.text)
        if kg_data is None:
            raise ValueError("Failed to parse KG from LLM response")

        kg = KnowledgeGraph(
            concepts=[Concept(**c) for c in kg_data.get("concepts", [])],
            relationships=[Relationship(**r) for r in kg_data.get("relationships", [])],
        )

        if progress_cb:
            progress_cb(
                100,
                f"Extracted {len(kg.concepts)} concepts, {len(kg.relationships)} relationships",
            )

        return kg
