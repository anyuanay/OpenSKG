'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { simulationApi } from '@/lib/api';
import { ArrowUpDown } from 'lucide-react';
import type { StudentAgent } from '@/types/student';

const ARCHETYPE_COLORS: Record<string, string> = {
  diligent: 'bg-green-50 text-green-700 border-green-200',
  average: 'bg-blue-50 text-blue-700 border-blue-200',
  struggling: 'bg-red-50 text-red-700 border-red-200',
  visual: 'bg-purple-50 text-purple-700 border-purple-200',
  auditory: 'bg-yellow-50 text-yellow-700 border-yellow-200',
};

export function StudentTable({ simulationId }: { simulationId: string }) {
  const [sortAsc, setSortAsc] = useState(false);

  const { data: students, isLoading } = useQuery<StudentAgent[]>({
    queryKey: ['students', simulationId],
    queryFn: () => simulationApi.students(simulationId),
    refetchInterval: 5000,
  });

  const sorted = students
    ? [...students].sort((a, b) =>
        sortAsc
          ? a.sskg_distance - b.sskg_distance
          : b.sskg_distance - a.sskg_distance
      )
    : [];

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-2 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-10 bg-gray-100 rounded" />
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Archetype</TableHead>
            <TableHead>
              <button
                className="flex items-center gap-1 hover:text-gray-900"
                onClick={() => setSortAsc((v) => !v)}
              >
                Distance
                <ArrowUpDown className="h-3.5 w-3.5" />
              </button>
            </TableHead>
            <TableHead>Attendance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="font-medium">{s.name}</TableCell>
              <TableCell>
                <Badge variant="outline" className={`text-xs ${ARCHETYPE_COLORS[s.archetype] ?? ''}`}>
                  {s.archetype}
                </Badge>
              </TableCell>
              <TableCell>
                <span
                  className={`font-mono text-sm ${
                    s.sskg_distance > 0.6 ? 'text-red-600 font-semibold' : 'text-gray-700'
                  }`}
                >
                  {s.sskg_distance.toFixed(3)}
                </span>
              </TableCell>
              <TableCell className="font-mono text-sm">
                {(s.attendance_rate * 100).toFixed(0)}%
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
