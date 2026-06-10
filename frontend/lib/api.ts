import axios from 'axios';
import type { Course, IngestResponse, CKGBuildTask } from '@/types/course';
import type { Task } from '@/types/task';
import type { SimulationState, PrepareBody, TeachingStrategy } from '@/types/simulation';
import type { StudentAgent, WeekEvent } from '@/types/student';
import type { SSKGNode, SSKGEdge, DistanceTimeline } from '@/types/sskg';
import type { Report, ReportSection, AgentLogEntry, ChatBody, ChatResponse } from '@/types/report';
import {
  mockCourseList,
  mockTask,
  mockSimulationState,
  mockSimulationList,
  mockStudentList,
  mockDistanceTimeline,
  mockWeekEvents,
  mockReport,
  mockReportSections,
  mockAgentLog,
  mockCKGNodes,
  mockCKGEdges,
} from '@/lib/mockData';

const MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_API === 'true';

const client = axios.create({
  baseURL: '/api',
  timeout: 300_000,
});

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callOrMock<T>(realCall: () => Promise<T>, mockData: T): Promise<T> {
  if (MOCK_MODE) {
    await delay(400 + Math.random() * 400);
    return mockData;
  }
  return realCall();
}

// ─── Mock simulation state (shared mutable state for mock mode) ───────────────

import type { SimulationStatus } from '@/types/simulation';

const _mockSimState = { ...mockSimulationState };

function _mockSimGet(): SimulationState {
  return { ..._mockSimState };
}

function _mockSimSet(status: SimulationStatus): SimulationState {
  _mockSimState.status = status;
  if (status === 'running') {
    // Simulate week advancement in mock mode
    _advanceWeeks();
  }
  return { ..._mockSimState };
}

let _weekTimer: ReturnType<typeof setInterval> | null = null;

function _advanceWeeks() {
  if (_weekTimer) clearInterval(_weekTimer);
  _weekTimer = setInterval(() => {
    if (_mockSimState.status !== 'running') {
      clearInterval(_weekTimer!);
      _weekTimer = null;
      return;
    }
    if (_mockSimState.current_week < _mockSimState.total_weeks) {
      _mockSimState.current_week += 1;
    } else {
      _mockSimState.status = 'completed';
      clearInterval(_weekTimer!);
      _weekTimer = null;
    }
  }, 2000);
}

// ─── Course API ───────────────────────────────────────────────────────────────

export const courseApi = {
  list: () =>
    callOrMock<Course[]>(
      () => client.get('/course/list').then((r) => r.data),
      mockCourseList
    ),

  get: (id: string) =>
    callOrMock<Course>(
      () => client.get(`/course/${id}`).then((r) => r.data),
      mockCourseList[0]
    ),

  delete: (id: string) =>
    callOrMock<void>(
      () => client.delete(`/course/${id}`).then(() => undefined),
      undefined
    ),

  reset: (id: string) =>
    callOrMock<void>(
      () => client.post(`/course/${id}/reset`).then(() => undefined),
      undefined
    ),

  ingest: (formData: FormData) =>
    callOrMock<IngestResponse>(
      () => client.post('/course/ingest', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then((r) => r.data),
      { course_id: 'mock-course-1', name: 'Mock Course', file_count: 2 }
    ),

  buildCKG: (id: string) =>
    callOrMock<CKGBuildTask>(
      () => client.post(`/course/${id}/ckg/build`).then((r) => r.data),
      { task_id: 'mock-task-1', status: 'pending', progress: 0, message: 'Starting...' }
    ),

  task: (taskId: string) =>
    callOrMock<Task>(
      () => client.get(`/course/task/${taskId}`).then((r) => r.data),
      mockTask
    ),

  ckgData: (id: string, page?: number) =>
    callOrMock<{ nodes: SSKGNode[]; edges: SSKGEdge[]; total_pages: number }>(
      () => client.get(`/course/${id}/ckg/data`, { params: { page } }).then((r) => r.data),
      { nodes: mockCKGNodes, edges: mockCKGEdges, total_pages: 1 }
    ),

  strategySuggest: (id: string) =>
    callOrMock<TeachingStrategy>(
      () => client.post(`/course/${id}/strategy/suggest`).then((r) => r.data),
      {
        lecture_attendance: 0.8,
        material_reading: 0.7,
        retrieval_practice: 0.6,
        spaced_review: 0.5,
        quiz: 0.6,
        problem_solving: 0.7,
        peer_discussion: 0.4,
      }
    ),

  setStrategy: (id: string, strategy: TeachingStrategy) =>
    callOrMock<void>(
      () => client.post(`/course/${id}/strategy`, strategy).then(() => undefined),
      undefined
    ),
};

// ─── Simulation API ───────────────────────────────────────────────────────────

export const simulationApi = {
  prepare: (body: PrepareBody) =>
    MOCK_MODE
      ? delay(600).then(() => {
          Object.assign(_mockSimState, mockSimulationState, {
            course_id: body.course_id,
            student_count: body.student_count,
            total_weeks: body.weeks,
            current_week: 0,
            status: 'ready',
          });
          return _mockSimGet();
        })
      : client.post('/simulation/prepare', body).then((r) => r.data),

  get: (id: string) =>
    callOrMock<SimulationState>(
      () => client.get(`/simulation/${id}`).then((r) => r.data),
      _mockSimGet()
    ),

  list: () =>
    callOrMock<SimulationState[]>(
      () => client.get('/simulation/list').then((r) => r.data),
      mockSimulationList
    ),

  run: (id: string) =>
    MOCK_MODE
      ? delay(300).then(() => _mockSimSet('running'))
      : client.post(`/simulation/${id}/run`).then((r) => r.data),

  status: (id: string) =>
    MOCK_MODE
      ? delay(200).then(() => _mockSimGet())
      : client.get(`/simulation/${id}/status`).then((r) => r.data),

  pause: (id: string) =>
    MOCK_MODE
      ? delay(300).then(() => _mockSimSet('paused'))
      : client.post(`/simulation/${id}/pause`).then((r) => r.data),

  resume: (id: string) =>
    MOCK_MODE
      ? delay(300).then(() => _mockSimSet('running'))
      : client.post(`/simulation/${id}/resume`).then((r) => r.data),

  stop: (id: string) =>
    MOCK_MODE
      ? delay(300).then(() => { if (_weekTimer) { clearInterval(_weekTimer); _weekTimer = null; } return _mockSimSet('stopped'); })
      : client.post(`/simulation/${id}/stop`).then((r) => r.data),

  students: (id: string) =>
    callOrMock<StudentAgent[]>(
      () => client.get(`/simulation/${id}/students`).then((r) => r.data),
      mockStudentList
    ),

  distance: (id: string) =>
    callOrMock<DistanceTimeline>(
      () => client.get(`/simulation/${id}/distance`).then((r) => r.data),
      mockDistanceTimeline
    ),

  events: (id: string, week: number) =>
    callOrMock<WeekEvent[]>(
      () => client.get(`/simulation/${id}/events/${week}`).then((r) => r.data),
      mockWeekEvents
    ),

  results: (id: string) => `/api/simulation/${id}/results`,
};

// ─── Report API ───────────────────────────────────────────────────────────────

export const reportApi = {
  generate: (simId: string) =>
    callOrMock<Report>(
      () => client.post('/report/generate', { simulation_id: simId }).then((r) => r.data),
      mockReport
    ),

  genStatus: (id: string) =>
    callOrMock<Report>(
      () => client.post('/report/generate/status', { report_id: id }).then((r) => r.data),
      mockReport
    ),

  get: (id: string) =>
    callOrMock<Report>(
      () => client.get(`/report/${id}`).then((r) => r.data),
      mockReport
    ),

  bySim: (simId: string) =>
    callOrMock<Report>(
      () => client.get(`/report/by-simulation/${simId}`).then((r) => r.data),
      mockReport
    ),

  list: () =>
    callOrMock<Report[]>(
      () => client.get('/report/list').then((r) => r.data),
      [mockReport]
    ),

  download: (id: string) => `/api/report/${id}/download`,

  delete: (id: string) =>
    callOrMock<void>(
      () => client.delete(`/report/${id}`).then(() => undefined),
      undefined
    ),

  sections: (id: string) =>
    callOrMock<ReportSection[]>(
      () => client.get(`/report/${id}/sections`).then((r) => r.data),
      mockReportSections
    ),

  section: (id: string, index: number) =>
    callOrMock<ReportSection>(
      () => client.get(`/report/${id}/section/${index}`).then((r) => r.data),
      mockReportSections[index] ?? mockReportSections[0]
    ),

  progress: (id: string) =>
    callOrMock<{ completed: number; total: number }>(
      () => client.get(`/report/${id}/progress`).then((r) => r.data),
      { completed: mockReportSections.filter((s) => s.status === 'completed').length, total: mockReportSections.length }
    ),

  agentLog: (id: string) =>
    callOrMock<AgentLogEntry[]>(
      () => client.get(`/report/${id}/agent-log`).then((r) => r.data),
      mockAgentLog
    ),

  check: (simId: string) =>
    callOrMock<{ exists: boolean; report_id?: string }>(
      () => client.get(`/report/check/${simId}`).then((r) => r.data),
      { exists: true, report_id: 'mock-report-1' }
    ),

  chat: (body: ChatBody) =>
    callOrMock<ChatResponse>(
      () => client.post('/report/chat', body).then((r) => r.data),
      { message: 'This is a mock response from the AI assistant. The cohort shows strong progress overall with some students at risk of falling behind.', role: 'assistant' }
    ),
};
