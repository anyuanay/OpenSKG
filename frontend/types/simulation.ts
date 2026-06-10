export type SimulationStatus =
  | 'created'
  | 'preparing'
  | 'ready'
  | 'running'
  | 'paused'
  | 'completed'
  | 'stopped';

export interface SimulationState {
  id: string;
  course_id: string;
  status: SimulationStatus;
  current_week: number;
  total_weeks: number;
  student_count: number;
  graph_id?: string;
  created_at: string;
}

export interface PrepareBody {
  course_id: string;
  student_count: number;
  archetypes: string[];
  weeks: number;
}

export interface TeachingStrategy {
  lecture_attendance: number;
  material_reading: number;
  retrieval_practice: number;
  spaced_review: number;
  quiz: number;
  problem_solving: number;
  peer_discussion: number;
}
