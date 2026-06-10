'use client';

import { useReportStream } from '@/hooks/useReportStream';
import { ReportSectionCard } from './ReportSectionCard';
import { Loader2 } from 'lucide-react';

export function StreamingReportSections({ reportId }: { reportId: string }) {
  const { sections, isGenerating, completedCount, totalCount, error } = useReportStream(reportId);

  if (error) {
    return (
      <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isGenerating && (
        <div className="flex items-center gap-2 text-sm text-gray-500 font-mono">
          <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
          Generating report… ({completedCount}/{totalCount || '?'} sections)
        </div>
      )}

      {sections.filter(Boolean).map((section) => (
        <ReportSectionCard key={section.index} section={section} />
      ))}

      {!isGenerating && sections.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-12">No sections available</p>
      )}
    </div>
  );
}
