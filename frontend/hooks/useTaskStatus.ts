import { useQuery } from '@tanstack/react-query';
import { courseApi } from '@/lib/api';
import type { Task } from '@/types/task';

export function useTaskStatus(taskId: string | null) {
  const query = useQuery<Task>({
    queryKey: ['task', taskId],
    queryFn: () => courseApi.task(taskId!),
    enabled: !!taskId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'completed' || status === 'failed') return false;
      return 2000;
    },
  });

  const task = query.data;

  return {
    task,
    isPending: task?.status === 'pending',
    isProcessing: task?.status === 'processing',
    isCompleted: task?.status === 'completed',
    isFailed: task?.status === 'failed',
    isLoading: query.isLoading,
    error: query.error,
  };
}
