'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportApi } from '@/lib/api';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronUp, Bot } from 'lucide-react';
import type { AgentLogEntry } from '@/types/report';

const TYPE_STYLES: Record<string, string> = {
  think: 'bg-blue-50 text-blue-700 border-blue-200',
  act: 'bg-orange-50 text-brand-orange border-orange-200',
  observe: 'bg-gray-50 text-gray-700 border-gray-200',
  reflect: 'bg-purple-50 text-purple-700 border-purple-200',
  write: 'bg-green-50 text-green-700 border-green-200',
};

export function AgentLogViewer({ reportId }: { reportId: string }) {
  const [open, setOpen] = useState(false);

  const { data: log } = useQuery<AgentLogEntry[]>({
    queryKey: ['agent-log', reportId],
    queryFn: () => reportApi.agentLog(reportId),
    enabled: open,
    staleTime: Infinity,
  });

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <Bot className="h-4 w-4 text-gray-400" />
          Agent Log
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
      </button>

      {open && (
        <ScrollArea className="h-64 bg-white">
          <div className="p-4 space-y-2">
            {(log ?? []).map((entry) => (
              <div key={entry.index} className="flex items-start gap-3">
                <Badge
                  variant="outline"
                  className={`text-xs shrink-0 mt-0.5 ${TYPE_STYLES[entry.type] ?? ''}`}
                >
                  {entry.type}
                </Badge>
                <p className="text-xs text-gray-600 leading-relaxed">{entry.content}</p>
              </div>
            ))}
            {!log?.length && (
              <p className="text-xs text-gray-400 text-center py-4">No log entries yet</p>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
