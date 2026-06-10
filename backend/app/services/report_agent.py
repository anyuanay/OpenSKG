from openai import OpenAI
from app.models.report import Report, ReportSection, ReportStatus, SectionStatus
from app.models.simulation import SimulationState, StudentAgent

SECTION_TITLES = [
    "Executive Summary",
    "Cohort Learning Trajectory",
    "Individual Student Analysis",
    "Teaching Strategy Effectiveness",
    "Recommendations & Next Steps",
]


class ReportAgent:
    def __init__(
        self,
        api_key: str,
        base_url: str,
        model: str,
        max_tool_calls: int = 5,
        temperature: float = 0.5,
    ):
        self.client = OpenAI(api_key=api_key, base_url=base_url)
        self.model = model
        self.max_tool_calls = max_tool_calls
        self.temperature = temperature

    def generate_report(
        self,
        report: Report,
        sim: SimulationState,
        students: list[StudentAgent],
        upload_dir: str,
    ):
        """Generate report sections one by one, saving each immediately.

        Updates the report object in place and saves to disk after each section.
        """
        report.status = ReportStatus.generating
        report.total_sections = len(SECTION_TITLES)
        report.sections = [
            ReportSection(index=i, title=t, status=SectionStatus.pending)
            for i, t in enumerate(SECTION_TITLES)
        ]
        report.save(upload_dir)

        # Build context summary once
        context = self._build_context(sim, students)

        for i, title in enumerate(SECTION_TITLES):
            report.sections[i].status = SectionStatus.generating
            report.save(upload_dir)

            try:
                content = self._generate_section(title, context, i)
                report.sections[i].content = content
                report.sections[i].status = SectionStatus.completed
            except Exception as e:
                report.sections[i].content = f"Section generation failed: {e}"
                report.sections[i].status = SectionStatus.failed

            report.save(upload_dir)

        all_done = all(s.status == SectionStatus.completed for s in report.sections)
        report.status = ReportStatus.completed if all_done else ReportStatus.failed
        report.save(upload_dir)

    def _build_context(self, sim: SimulationState, students: list[StudentAgent]) -> str:
        n = len(students)
        if n == 0:
            mean_dist_str = "N/A"
            distances: list[float] = []
        else:
            distances = [s.sskg_distance for s in students]
            mean_dist = sum(distances) / n
            mean_dist_str = f"{mean_dist:.3f}"

        history = sim.cohort_distance_history
        archetype_counts: dict[str, int] = {}
        for s in students:
            archetype_counts[s.archetype] = archetype_counts.get(s.archetype, 0) + 1

        top_at_risk = sorted(distances, reverse=True)[:3] if distances else []

        return (
            f"Simulation ID: {sim.id}\n"
            f"Course ID: {sim.course_id}\n"
            f"Total weeks: {sim.total_weeks}\n"
            f"Student count: {sim.student_count}\n"
            f"Final mean SSKG distance: {mean_dist_str}\n"
            f"Distance history (week by week): {history}\n"
            f"Archetypes: {archetype_counts}\n"
            f"Top 3 at-risk students (highest distance): {top_at_risk}\n"
            f"Strategy: {sim.strategy.model_dump() if sim.strategy else 'default'}\n"
        )

    def _generate_section(self, title: str, context: str, index: int) -> str:
        """Generate one report section using the LLM."""
        system_prompt = (
            "You are an educational analytics expert generating a structured learning analytics report. "
            "Write clear, data-driven markdown content for the given section. "
            "Be specific, cite numbers from the context, and provide actionable insights. "
            "Do NOT include a heading at the start — the section title is already shown separately."
        )
        user_prompt = (
            f"Section to write: {title}\n\n"
            f"Simulation context:\n{context}\n\n"
            "Write the markdown content for this section. Be concise but thorough (200-400 words).\n"
            "Include bullet points, bold highlights, and a table if appropriate."
        )

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=self.temperature,
            max_tokens=800,
        )
        return response.choices[0].message.content or ""

    def chat(
        self,
        message: str,
        chat_history: list[dict],
        mode: str,
        context: str,
        student_name: str | None = None,
    ) -> str:
        """Chat with the report agent in either strategy_advisor or student_interview mode."""
        if mode == "student_interview" and student_name:
            system_prompt = (
                f"You are {student_name}, a student in this course simulation. "
                "Respond in character as this student based on their learning profile. "
                f"Context: {context}"
            )
        else:
            system_prompt = (
                "You are a teaching strategy advisor analyzing learning simulation results. "
                "Provide data-driven recommendations to improve teaching effectiveness. "
                f"Context: {context}"
            )

        messages: list[dict] = [{"role": "system", "content": system_prompt}]
        # Include last 10 messages from history
        for msg in chat_history[-10:]:
            messages.append({"role": msg["role"], "content": msg["content"]})
        messages.append({"role": "user", "content": message})

        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=self.temperature,
            max_tokens=500,
        )
        return response.choices[0].message.content or ""
