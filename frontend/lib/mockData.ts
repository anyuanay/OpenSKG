import type { Course } from '@/types/course';
import type { Task } from '@/types/task';
import type { SimulationState } from '@/types/simulation';
import type { StudentAgent } from '@/types/student';
import type { SSKGNode, SSKGEdge, DistanceTimeline } from '@/types/sskg';
import type { Report, ReportSection, AgentLogEntry } from '@/types/report';
import type { WeekEvent } from '@/types/student';

export const mockCourseList: Course[] = [
  {
    id: 'mock-course-1',
    name: 'Introduction to Machine Learning',
    file_count: 5,
    status: 'ckg_completed',
    created_at: '2026-03-01T10:00:00Z',
    graph_id: 'graph-1',
  },
  {
    id: 'mock-course-2',
    name: 'Data Structures & Algorithms',
    file_count: 3,
    status: 'ckg_building',
    created_at: '2026-03-10T14:30:00Z',
  },
  {
    id: 'mock-course-3',
    name: 'Linear Algebra',
    file_count: 2,
    status: 'created',
    created_at: '2026-03-15T09:15:00Z',
  },
];

export const mockTask: Task = {
  task_id: 'mock-task-1',
  status: 'completed',
  progress: 100,
  message: 'CKG built successfully',
  result: {
    node_count: 42,
    edge_count: 87,
    ontology: ['supervised learning', 'neural networks', 'gradient descent', 'regularization'],
  },
};

export const mockSimulationState: SimulationState = {
  id: 'mock-sim-1',
  course_id: 'mock-course-1',
  status: 'ready',
  current_week: 0,
  total_weeks: 12,
  student_count: 30,
  graph_id: 'graph-1',
  created_at: '2026-03-20T10:00:00Z',
};

export const mockSimulationList: SimulationState[] = [
  mockSimulationState,
  {
    id: 'mock-sim-2',
    course_id: 'mock-course-1',
    status: 'completed',
    current_week: 12,
    total_weeks: 12,
    student_count: 25,
    graph_id: 'graph-1',
    created_at: '2026-03-05T10:00:00Z',
  },
];

export const mockStudentList: StudentAgent[] = Array.from({ length: 10 }, (_, i) => ({
  id: `student-${i + 1}`,
  name: ['Alice', 'Bob', 'Charlie', 'Diana', 'Ethan', 'Fiona', 'George', 'Hannah', 'Ivan', 'Julia'][i],
  archetype: (['diligent', 'average', 'struggling', 'visual', 'auditory', 'average', 'diligent', 'struggling', 'visual', 'average'] as const)[i],
  sskg_distance: parseFloat((0.2 + Math.random() * 0.6).toFixed(3)),
  attendance_rate: parseFloat((0.6 + Math.random() * 0.4).toFixed(2)),
  simulation_id: 'mock-sim-1',
}));

export const mockDistanceTimeline: DistanceTimeline = {
  weeks: Array.from({ length: 12 }, (_, i) => i + 1),
  cohort_mean: [0.85, 0.78, 0.72, 0.68, 0.63, 0.58, 0.52, 0.47, 0.43, 0.38, 0.34, 0.30],
  students: mockStudentList.slice(0, 5).map((s) => ({
    id: s.id,
    name: s.name,
    distances: Array.from({ length: 12 }, (_, i) =>
      parseFloat((0.9 - i * 0.05 + (Math.random() - 0.5) * 0.1).toFixed(3))
    ),
  })),
};

export const mockWeekEvents: WeekEvent[] = [
  {
    week: 1,
    student_id: 'student-1',
    event_type: 'study',
    concept: 'gradient descent',
    mastery_delta: 0.12,
    description: 'Alice studied gradient descent and made progress.',
  },
  {
    week: 1,
    student_id: 'student-2',
    event_type: 'quiz',
    concept: 'neural networks',
    mastery_delta: 0.08,
    description: 'Bob completed a quiz on neural networks.',
  },
];

export const mockReport: Report = {
  id: 'mock-report-1',
  simulation_id: 'mock-sim-1',
  status: 'completed',
  total_sections: 5,
  completed_sections: 5,
  created_at: '2026-03-21T12:00:00Z',
};

export const mockReportSections: ReportSection[] = [
  {
    index: 0,
    title: 'Executive Summary',
    content: `## Executive Summary\n\nThis simulation ran for 12 weeks with 30 students studying Introduction to Machine Learning. Overall, the cohort demonstrated **strong progress**, with the mean SSKG distance decreasing from 0.85 to 0.30.\n\n- **Best performers**: Alice and Diana (diligent archetype)\n- **At-risk students**: 3 students with final distance > 0.6\n- **Recommended interventions**: Additional spaced review for struggling students`,
    status: 'completed',
  },
  {
    index: 1,
    title: 'Cohort Learning Trajectory',
    content: `## Cohort Learning Trajectory\n\nThe cohort mean SSKG distance followed a steady downward trend throughout the simulation, indicating consistent knowledge acquisition.\n\n### Key Observations\n\n1. Weeks 1–3: Rapid initial learning as foundational concepts were mastered\n2. Weeks 4–7: Moderate progress as more complex concepts were introduced\n3. Weeks 8–12: Stabilization as the cohort consolidated knowledge`,
    status: 'completed',
    chart_type: 'distance',
  },
  {
    index: 2,
    title: 'Individual Student Analysis',
    content: `## Individual Student Analysis\n\nAmong the 30 students:\n\n- **Diligent archetype** (8 students): Avg final distance 0.22 — excellent mastery\n- **Average archetype** (12 students): Avg final distance 0.35 — meets expectations\n- **Struggling archetype** (6 students): Avg final distance 0.58 — needs attention\n- **Visual learners** (4 students): Responded well to diagram-heavy materials`,
    status: 'completed',
  },
  {
    index: 3,
    title: 'Teaching Strategy Effectiveness',
    content: `## Teaching Strategy Effectiveness\n\nThe applied teaching strategy showed the following activity contributions:\n\n| Activity | Allocation | Impact |\n|---|---|---|\n| Lecture attendance | 0.8 | High |\n| Material reading | 0.7 | High |\n| Retrieval practice | 0.6 | Medium |\n| Spaced review | 0.5 | Medium |\n| Quiz | 0.6 | High |\n| Problem solving | 0.7 | High |\n| Peer discussion | 0.4 | Low |\n\n**Recommendation**: Increase peer discussion allocation to 0.6 for better collaborative learning outcomes.`,
    status: 'completed',
  },
  {
    index: 4,
    title: 'Recommendations & Next Steps',
    content: `## Recommendations & Next Steps\n\n### Immediate Actions\n1. Schedule one-on-one sessions with the 3 at-risk students\n2. Introduce additional retrieval practice exercises in weeks 6–8\n3. Provide supplementary visual materials for abstract concepts\n\n### For Future Simulations\n- Increase total weeks to 16 for deeper mastery\n- Experiment with flipped classroom strategy\n- Add peer tutoring component for struggling students`,
    status: 'completed',
  },
];

export const mockAgentLog: AgentLogEntry[] = [
  { index: 0, type: 'think', content: 'Analyzing cohort performance data...', timestamp: '2026-03-21T12:00:01Z' },
  { index: 1, type: 'act', content: 'Fetching SSKG distance timeline for all students', timestamp: '2026-03-21T12:00:02Z' },
  { index: 2, type: 'observe', content: 'Cohort mean distance decreased from 0.85 to 0.30 over 12 weeks', timestamp: '2026-03-21T12:00:03Z' },
  { index: 3, type: 'reflect', content: 'Strong overall performance; 3 students at risk require intervention', timestamp: '2026-03-21T12:00:05Z' },
  { index: 4, type: 'write', content: 'Writing Executive Summary section...', timestamp: '2026-03-21T12:00:06Z' },
  { index: 5, type: 'think', content: 'Evaluating teaching strategy effectiveness...', timestamp: '2026-03-21T12:00:10Z' },
  { index: 6, type: 'act', content: 'Computing activity-to-outcome correlation matrix', timestamp: '2026-03-21T12:00:11Z' },
  { index: 7, type: 'observe', content: 'Peer discussion had the lowest impact among all activities', timestamp: '2026-03-21T12:00:12Z' },
  { index: 8, type: 'write', content: 'Writing Teaching Strategy Effectiveness section...', timestamp: '2026-03-21T12:00:15Z' },
  { index: 9, type: 'reflect', content: 'Report generation complete. All 5 sections written.', timestamp: '2026-03-21T12:00:20Z' },
];

export const mockCKGNodes: SSKGNode[] = [
  { id: 'n1', label: 'Machine Learning', weight: 1.0, is_root: true },
  { id: 'n2', label: 'Supervised Learning', weight: 0.9, is_root: false },
  { id: 'n3', label: 'Unsupervised Learning', weight: 0.8, is_root: false },
  { id: 'n4', label: 'Neural Networks', weight: 0.85, is_root: false },
  { id: 'n5', label: 'Gradient Descent', weight: 0.7, is_root: false },
  { id: 'n6', label: 'Backpropagation', weight: 0.65, is_root: false },
  { id: 'n7', label: 'Regularization', weight: 0.6, is_root: false },
  { id: 'n8', label: 'Clustering', weight: 0.55, is_root: false },
  { id: 'n9', label: 'Linear Regression', weight: 0.75, is_root: false },
  { id: 'n10', label: 'Decision Trees', weight: 0.7, is_root: false },
  { id: 'n11', label: 'Random Forests', weight: 0.6, is_root: false },
  { id: 'n12', label: 'Support Vector Machines', weight: 0.65, is_root: false },
];

export const mockCKGEdges: SSKGEdge[] = [
  { source: 'n1', target: 'n2', relation: 'prerequisite', weight: 0.9 },
  { source: 'n1', target: 'n3', relation: 'prerequisite', weight: 0.8 },
  { source: 'n2', target: 'n4', relation: 'prerequisite', weight: 0.85 },
  { source: 'n2', target: 'n9', relation: 'prerequisite', weight: 0.75 },
  { source: 'n2', target: 'n10', relation: 'prerequisite', weight: 0.7 },
  { source: 'n4', target: 'n5', relation: 'prerequisite', weight: 0.8 },
  { source: 'n4', target: 'n6', relation: 'prerequisite', weight: 0.75 },
  { source: 'n5', target: 'n7', relation: 'co_occurrence', weight: 0.6 },
  { source: 'n3', target: 'n8', relation: 'prerequisite', weight: 0.7 },
  { source: 'n10', target: 'n11', relation: 'prerequisite', weight: 0.65 },
  { source: 'n2', target: 'n12', relation: 'related', weight: 0.6 },
];
