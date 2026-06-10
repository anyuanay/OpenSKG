'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { courseApi } from '@/lib/api';
import { useTaskStatus } from '@/hooks/useTaskStatus';
import { CheckCircle2, AlertCircle, Tag } from 'lucide-react';

interface CKGBuildStepProps {
  courseId: string;
  onComplete: () => void;
}

export function CKGBuildStep({ courseId, onComplete }: CKGBuildStepProps) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  const { task, isCompleted, isFailed, isLoading } = useTaskStatus(taskId);

  useEffect(() => {
    courseApi
      .buildCKG(courseId)
      .then((res) => setTaskId(res.task_id))
      .catch((err) => {
        setStartError('Failed to start CKG build');
        toast.error('Failed to start CKG build');
        console.error(err);
      });
  }, [courseId]);

  useEffect(() => {
    if (isCompleted) {
      toast.success('Knowledge graph built successfully!');
    }
    if (isFailed) {
      toast.error('CKG build failed');
    }
  }, [isCompleted, isFailed]);

  const ontology = (task?.result?.ontology as string[] | undefined) ?? [];
  const nodeCount = (task?.result?.node_count as number | undefined) ?? 0;
  const edgeCount = (task?.result?.edge_count as number | undefined) ?? 0;

  if (startError) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="text-sm text-red-600">{startError}</p>
        <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-gray-700">Building knowledge graph…</p>
          <span className="text-sm font-mono text-gray-500">{task?.progress ?? 0}%</span>
        </div>
        <Progress value={task?.progress ?? 0} className="h-2" />
        <p className="mt-2 text-xs text-gray-500 font-mono">
          {task?.message ?? (isLoading ? 'Starting...' : 'Waiting...')}
        </p>
      </div>

      {isCompleted && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Knowledge graph ready</p>
              <p className="text-xs text-green-600">
                {nodeCount} concepts · {edgeCount} relationships
              </p>
            </div>
          </div>

          {ontology.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tag className="h-4 w-4 text-gray-400" />
                <p className="text-sm font-medium text-gray-700">Extracted ontology tags</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {ontology.map((tag) => (
                  <span
                    key={tag}
                    className="inline-block px-2.5 py-1 text-xs bg-orange-50 text-brand-orange border border-orange-200 rounded-full font-mono"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Button onClick={onComplete} className="w-full bg-brand-orange hover:bg-orange-600 text-white">
            Continue to Agent Setup
          </Button>
        </div>
      )}

      {isFailed && (
        <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm">CKG build failed. Please try again.</p>
        </div>
      )}
    </div>
  );
}
