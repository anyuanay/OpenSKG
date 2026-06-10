import { Progress } from '@/components/ui/progress';

interface WeekProgressBarProps {
  currentWeek: number;
  totalWeeks: number;
}

export function WeekProgressBar({ currentWeek, totalWeeks }: WeekProgressBarProps) {
  const pct = totalWeeks > 0 ? Math.round((currentWeek / totalWeeks) * 100) : 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-mono text-gray-500">Week {currentWeek} / {totalWeeks}</span>
        <span className="text-xs font-mono text-gray-400">{pct}%</span>
      </div>
      <Progress value={pct} className="h-2" />
    </div>
  );
}
