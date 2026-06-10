'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { WeekProgressBar } from '@/components/simulation/WeekProgressBar';
import { useSimulationStatus } from '@/hooks/useSimulationStatus';
import { simulationApi } from '@/lib/api';
import type { SimulationState } from '@/types/simulation';
import {
  Play,
  Pause,
  Square,
  Download,
  FileText,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const STATUS_COLORS: Record<string, string> = {
  created: 'bg-gray-100 text-gray-700',
  preparing: 'bg-yellow-50 text-yellow-700',
  ready: 'bg-blue-50 text-blue-700',
  running: 'bg-green-50 text-green-700',
  paused: 'bg-yellow-50 text-yellow-700',
  completed: 'bg-green-100 text-green-800',
  stopped: 'bg-red-50 text-red-700',
};

interface SimulationSidebarProps {
  simulationId: string;
  initialStatus: SimulationState;
}

export function SimulationSidebar({ simulationId, initialStatus }: SimulationSidebarProps) {
  const { simulation, isRunning, isPaused, isReady, isCompleted, isStopped } =
    useSimulationStatus(simulationId, initialStatus);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const status = simulation?.status ?? initialStatus.status;

  const runAction = async (label: string, fn: () => Promise<unknown>) => {
    setActionLoading(label);
    try {
      await fn();
    } catch {
      toast.error(`Failed to ${label.toLowerCase()}`);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <aside className="h-full flex flex-col bg-white border-l border-gray-200 overflow-y-auto">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-100">
        <p className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-1">
          Simulation Control
        </p>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-700'}`}>
            {status === 'running' && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
            {status}
          </span>
        </div>
      </div>

      {/* Progress */}
      <div className="px-6 py-4 border-b border-gray-100">
        <WeekProgressBar
          currentWeek={simulation?.current_week ?? initialStatus.current_week}
          totalWeeks={simulation?.total_weeks ?? initialStatus.total_weeks}
        />
        <p className="mt-2 text-xs text-gray-500">
          {simulation?.student_count ?? initialStatus.student_count} students
        </p>
      </div>

      {/* Controls */}
      <div className="px-6 py-4 space-y-2 border-b border-gray-100">
        {isReady && (
          <Button
            className="w-full bg-brand-orange hover:bg-orange-600 text-white"
            disabled={actionLoading !== null}
            onClick={() => runAction('Run', () => simulationApi.run(simulationId))}
          >
            <Play className="h-4 w-4 mr-2" />
            {actionLoading === 'Run' ? 'Starting...' : 'Run Simulation'}
          </Button>
        )}

        {isRunning && (
          <>
            <Button
              variant="outline"
              className="w-full"
              disabled={actionLoading !== null}
              onClick={() => runAction('Pause', () => simulationApi.pause(simulationId))}
            >
              <Pause className="h-4 w-4 mr-2" />
              {actionLoading === 'Pause' ? 'Pausing...' : 'Pause'}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full text-red-600 hover:text-red-700">
                  <Square className="h-4 w-4 mr-2" />
                  Stop
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Stop simulation?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The current simulation progress will be lost.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={() => runAction('Stop', () => simulationApi.stop(simulationId))}
                  >
                    Stop
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}

        {isPaused && (
          <>
            <Button
              className="w-full bg-brand-orange hover:bg-orange-600 text-white"
              disabled={actionLoading !== null}
              onClick={() => runAction('Resume', () => simulationApi.resume(simulationId))}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              {actionLoading === 'Resume' ? 'Resuming...' : 'Resume'}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full text-red-600 hover:text-red-700">
                  <Square className="h-4 w-4 mr-2" />
                  Stop
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Stop simulation?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The current simulation progress will be lost.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={() => runAction('Stop', () => simulationApi.stop(simulationId))}
                  >
                    Stop
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}

        {(isCompleted || isStopped) && (
          <div className="space-y-2">
            <Button asChild className="w-full bg-brand-orange hover:bg-orange-600 text-white">
              <Link href={`/report/${simulationId}`}>
                <FileText className="h-4 w-4 mr-2" />
                View Report
              </Link>
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => window.open(simulationApi.results(simulationId), '_blank')}
            >
              <Download className="h-4 w-4 mr-2" />
              Download Results
            </Button>
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="px-6 py-4 text-xs text-gray-400 font-mono space-y-1">
        <p>ID: {simulationId.slice(0, 12)}…</p>
        <p>Created: {new Date(initialStatus.created_at).toLocaleDateString()}</p>
      </div>
    </aside>
  );
}
