'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import { CourseStatusBadge } from './CourseStatusBadge';
import { courseApi } from '@/lib/api';
import { FileText, Trash2, RotateCcw, ArrowRight } from 'lucide-react';
import type { Course } from '@/types/course';

export function CourseCard({ course }: { course: Course }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await courseApi.delete(course.id);
      toast.success('Course deleted');
      router.refresh();
    } catch {
      toast.error('Failed to delete course');
    } finally {
      setDeleting(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await courseApi.reset(course.id);
      toast.success('Course reset');
      router.push('/course/new');
    } catch {
      toast.error('Failed to reset course');
    } finally {
      setResetting(false);
    }
  };

  const handleOpen = () => {
    router.push(`/simulation/${course.id}`);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base font-semibold leading-tight">{course.name}</CardTitle>
          <CourseStatusBadge status={course.status} />
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-3">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <FileText className="h-4 w-4" />
          <span>{course.file_count} file{course.file_count !== 1 ? 's' : ''}</span>
        </div>
        <p className="mt-1 text-xs text-gray-400 font-mono">
          {new Date(course.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </p>
      </CardContent>

      <CardFooter className="gap-2 pt-0 flex-wrap">
        {course.status === 'ckg_completed' && (
          <Button size="sm" onClick={handleOpen} className="bg-brand-orange hover:bg-orange-600 text-white">
            Open <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        )}

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="outline" disabled={resetting}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset course?</AlertDialogTitle>
              <AlertDialogDescription>
                This will reset the course to its initial state and take you back to the setup wizard.
                All simulation data will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleReset} className="bg-yellow-600 hover:bg-yellow-700">
                Reset
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" disabled={deleting}>
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete course?</AlertDialogTitle>
              <AlertDialogDescription>
                This will delete all simulation data. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  );
}
