import { Badge } from '@/components/ui/badge';
import { Circle, Loader2, CheckCircle2 } from 'lucide-react';
import type { CourseStatus } from '@/types/course';

const config: Record<CourseStatus, { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }> = {
  created: {
    label: 'Created',
    className: 'bg-gray-100 text-gray-700 border-gray-200',
    Icon: Circle,
  },
  ckg_building: {
    label: 'Building CKG',
    className: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    Icon: Loader2,
  },
  ckg_completed: {
    label: 'Ready',
    className: 'bg-green-50 text-green-700 border-green-200',
    Icon: CheckCircle2,
  },
};

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  const { label, className, Icon } = config[status];
  return (
    <Badge variant="outline" className={`gap-1.5 ${className}`}>
      <Icon className={`h-3.5 w-3.5 ${status === 'ckg_building' ? 'animate-spin' : ''}`} />
      {label}
    </Badge>
  );
}
