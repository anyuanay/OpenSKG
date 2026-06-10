'use client';

import { Button } from '@/components/ui/button';
import { reportApi } from '@/lib/api';
import { Download } from 'lucide-react';

export function ReportDownloadButton({ reportId }: { reportId: string }) {
  return (
    <Button
      variant="outline"
      onClick={() => window.open(reportApi.download(reportId), '_blank')}
    >
      <Download className="h-4 w-4 mr-2" />
      Download Report
    </Button>
  );
}
