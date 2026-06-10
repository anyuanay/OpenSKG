import { useState, useEffect, useRef } from 'react';
import { reportApi } from '@/lib/api';
import type { ReportSection, Report } from '@/types/report';

export function useReportStream(reportId: string) {
  const [sections, setSections] = useState<ReportSection[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchedIndices = useRef<Set<number>>(new Set());

  useEffect(() => {
    let stopped = false;

    const poll = async () => {
      while (!stopped) {
        try {
          const status = await reportApi.genStatus(reportId);
          setReport(status);

          if (status.status === 'completed' || status.status === 'failed') {
            setIsGenerating(false);
          }

          const sectionList = await reportApi.sections(reportId);

          for (const sec of sectionList) {
            if (
              sec.status === 'completed' &&
              !fetchedIndices.current.has(sec.index)
            ) {
              const full = await reportApi.section(reportId, sec.index);
              fetchedIndices.current.add(sec.index);
              setSections((prev) => {
                const next = [...prev];
                next[sec.index] = full;
                return next;
              });
            }
          }

          if (!isGenerating || status.status === 'completed' || status.status === 'failed') break;
        } catch (err) {
          setError('Failed to load report');
          setIsGenerating(false);
          break;
        }

        await new Promise((r) => setTimeout(r, 3000));
      }
    };

    poll();
    return () => { stopped = true; };
  }, [reportId]); // eslint-disable-line react-hooks/exhaustive-deps

  const completedCount = sections.filter((s) => s?.status === 'completed').length;
  const totalCount = report?.total_sections ?? 0;

  return { sections, report, completedCount, totalCount, isGenerating, error };
}
