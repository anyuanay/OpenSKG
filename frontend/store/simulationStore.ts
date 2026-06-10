import { create } from 'zustand';
import type { SimulationStatus } from '@/types/simulation';

interface SimulationStoreState {
  courseId: string | null;
  simulationId: string | null;
  currentWeek: number;
  totalWeeks: number;
  status: SimulationStatus | null;

  setCourse: (courseId: string) => void;
  setSimulation: (simulationId: string, totalWeeks: number) => void;
  updateProgress: (currentWeek: number) => void;
  setStatus: (status: SimulationStatus) => void;
  reset: () => void;
}

export const useSimulationStore = create<SimulationStoreState>((set) => ({
  courseId: null,
  simulationId: null,
  currentWeek: 0,
  totalWeeks: 0,
  status: null,

  setCourse: (courseId) => set({ courseId }),

  setSimulation: (simulationId, totalWeeks) =>
    set({ simulationId, totalWeeks, currentWeek: 0 }),

  updateProgress: (currentWeek) => set({ currentWeek }),

  setStatus: (status) => set({ status }),

  reset: () =>
    set({
      courseId: null,
      simulationId: null,
      currentWeek: 0,
      totalWeeks: 0,
      status: null,
    }),
}));
