export interface SSKGNode {
  id: string;
  label: string;
  weight: number;
  is_root: boolean;
  x?: number;
  y?: number;
}

export interface SSKGEdge {
  source: string;
  target: string;
  relation: 'prerequisite' | 'co_occurrence' | 'related';
  weight: number;
}

export interface DistanceTimeline {
  weeks: number[];
  cohort_mean: number[];
  students: {
    id: string;
    name: string;
    distances: number[];
  }[];
}
