export type StudentArchetype =
  | 'diligent'
  | 'average'
  | 'struggling'
  | 'visual'
  | 'auditory';

export interface NodeState {
  p_base: number;   // stored mastery (long-term memory)
  p_eff: number;    // retrievable mastery right now (AoI-gated)
  aoi: number;      // Age of Information: time since last engagement
  rs: number;       // retrieval strength
}

export interface StudentAgent {
  id: string;
  name: string;
  archetype: StudentArchetype;
  sskg_distance: number;
  attendance_rate: number;
  engagement: number;
  simulation_id: string;
  node_states?: Record<string, NodeState>;
}

export interface WeekEvent {
  week: number;
  student_id: string;
  event_type: string;
  concept: string;
  mastery_delta: number;
  description: string;
}
