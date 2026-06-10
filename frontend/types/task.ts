export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Task {
  task_id: string;
  status: TaskStatus;
  progress: number;
  message: string;
  result?: Record<string, unknown>;
}
