export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import Link from 'next/link';
import { reportApi } from '@/lib/api';
import { ReportSectionNav } from '@/components/report/ReportSectionNav';
import { StreamingReportSections } from '@/components/report/StreamingReportSections';
import { AgentLogViewer } from '@/components/report/AgentLogViewer';
import { ReportDownloadButton } from '@/components/report/ReportDownloadButton';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';

function ReportSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
          <div className="h-4 w-1/3 bg-gray-200 rounded mb-4" />
          <div className="space-y-2">
            <div className="h-3 bg-gray-100 rounded w-full" />
            <div className="h-3 bg-gray-100 rounded w-5/6" />
            <div className="h-3 bg-gray-100 rounded w-4/6" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await reportApi.bySim(id);
  const reportId = report.id;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Simulation Report</h1>
            <p className="mt-1 text-sm text-gray-500 font-mono">
              {report.total_sections} sections · {new Date(report.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline">
              <Link href={`/chat/${reportId}`}>
                <MessageSquare className="h-4 w-4 mr-2" />
                Chat with Report
              </Link>
            </Button>
            <ReportDownloadButton reportId={reportId} />
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-[220px_1fr] gap-8">
          {/* TOC */}
          <aside className="sticky top-20 h-[calc(100vh-8rem)]">
            <ReportSectionNav reportId={reportId} />
          </aside>

          {/* Sections */}
          <main className="min-w-0 space-y-6">
            <Suspense fallback={<ReportSkeleton />}>
              <StreamingReportSections reportId={reportId} />
            </Suspense>

            <AgentLogViewer reportId={reportId} />
          </main>
        </div>
      </div>
    </div>
  );
}
