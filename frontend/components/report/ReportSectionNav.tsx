'use client';

import { useQuery } from '@tanstack/react-query';
import { reportApi } from '@/lib/api';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, CheckCircle2 } from 'lucide-react';
import type { ReportSection } from '@/types/report';

export function ReportSectionNav({ reportId }: { reportId: string }) {
  const { data: sections } = useQuery<ReportSection[]>({
    queryKey: ['report-sections', reportId],
    queryFn: () => reportApi.sections(reportId),
    refetchInterval: 3000,
  });

  return (
    <ScrollArea className="h-full py-4 pr-2">
      <p className="text-xs font-mono text-gray-400 uppercase tracking-wider mb-3 px-3">
        Contents
      </p>
      <nav className="space-y-1">
        {(sections ?? []).map((sec) => (
          <a
            key={sec.index}
            href={`#section-${sec.index}`}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            {sec.status === 'completed' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
            ) : (
              <Loader2 className="h-3.5 w-3.5 text-gray-300 animate-spin shrink-0" />
            )}
            <span className="truncate">{sec.title}</span>
          </a>
        ))}
      </nav>
    </ScrollArea>
  );
}
