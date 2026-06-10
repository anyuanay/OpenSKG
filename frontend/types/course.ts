export type CourseStatus = 'created' | 'ckg_building' | 'ckg_completed';

export interface Course {
  id: string;
  name: string;
  file_count: number;
  status: CourseStatus;
  created_at: string;
  graph_id?: string;
}

export interface IngestResponse {
  course_id: string;
  name: string;
  file_count: number;
}

export interface CKGBuildTask {
  task_id: string;
  status: TaskStatusType;
  progress: number;
  message: string;
  result?: {
    node_count: number;
    edge_count: number;
    ontology?: string[];
  };
}

export type TaskStatusType = 'pending' | 'processing' | 'completed' | 'failed';

export interface WeeklyPlan {
  week: number;
  topics: string[];
  activities: string[];
}
