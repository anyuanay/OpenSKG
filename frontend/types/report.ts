export type ReportSectionStatus = 'pending' | 'generating' | 'completed' | 'failed';

export interface ReportSection {
  index: number;
  title: string;
  content: string;
  status: ReportSectionStatus;
  chart_type?: string;
}

export interface Report {
  id: string;
  simulation_id: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  total_sections: number;
  completed_sections: number;
  created_at: string;
}

export type AgentLogType = 'think' | 'act' | 'observe' | 'reflect' | 'write';

export interface AgentLogEntry {
  index: number;
  type: AgentLogType;
  content: string;
  timestamp: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatBody {
  report_id: string;
  message: string;
  chat_history: ChatMessage[];
  mode: 'strategy_advisor' | 'student_interview';
  student_id?: string;
}

export interface ChatResponse {
  message: string;
  role: 'assistant';
}
