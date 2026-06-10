import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { courseApi } from '@/lib/api';

export function useCKGGraph(courseId: string, page = 1) {
  const query = useQuery({
    queryKey: ['ckg-data', courseId, page],
    queryFn: () => courseApi.ckgData(courseId, page),
    enabled: !!courseId,
    staleTime: 60_000,
  });

  const { nodes, links } = useMemo(() => {
    if (!query.data) return { nodes: [], links: [] };
    return {
      nodes: query.data.nodes,
      links: query.data.edges.map((e) => ({ source: e.source, target: e.target, value: e.weight })),
    };
  }, [query.data]);

  return {
    nodes,
    links,
    totalPages: query.data?.total_pages ?? 1,
    isLoading: query.isLoading,
    error: query.error,
  };
}
