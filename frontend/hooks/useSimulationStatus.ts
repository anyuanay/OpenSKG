import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { simulationApi } from '@/lib/api';
import { useSimulationStore } from '@/store/simulationStore';
import type { SimulationState } from '@/types/simulation';

export function useSimulationStatus(simulationId: string, initialData?: SimulationState) {
  const updateProgress = useSimulationStore((s) => s.updateProgress);
  const setStatus = useSimulationStore((s) => s.setStatus);

  const query = useQuery<SimulationState>({
    queryKey: ['simulation-status', simulationId],
    queryFn: () => simulationApi.status(simulationId),
    initialData,
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      if (status === 'completed' || status === 'stopped') return false;
      return 3000;
    },
  });

  const data = query.data;

  useEffect(() => {
    if (data) {
      updateProgress(data.current_week);
      setStatus(data.status);
    }
  }, [data, updateProgress, setStatus]);

  return {
    simulation: data,
    isRunning: data?.status === 'running',
    isPaused: data?.status === 'paused',
    isReady: data?.status === 'ready',
    isCompleted: data?.status === 'completed',
    isStopped: data?.status === 'stopped',
    isLoading: query.isLoading,
  };
}
