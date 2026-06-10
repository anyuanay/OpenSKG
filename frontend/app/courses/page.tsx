export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { courseApi } from '@/lib/api';
import { CourseCard } from '@/components/course/CourseCard';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/layout/Navbar';
import { Plus, BookOpen } from 'lucide-react';

export default async function CoursesPage() {
  const courses = await courseApi.list();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Courses</h1>
            <p className="mt-1 text-sm text-gray-500">
              {courses.length} course{courses.length !== 1 ? 's' : ''} total
            </p>
          </div>
          <Button asChild className="bg-brand-orange hover:bg-orange-600 text-white">
            <Link href="/course/new">
              <Plus className="h-4 w-4 mr-2" />
              New Course
            </Link>
          </Button>
        </div>

        {courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <BookOpen className="h-12 w-12 text-gray-300 mb-4" />
            <h2 className="text-lg font-semibold text-gray-700">No courses yet</h2>
            <p className="mt-2 text-sm text-gray-500 max-w-sm">
              Create your first course to get started with OpenSKG simulations.
            </p>
            <Button asChild className="mt-6 bg-brand-orange hover:bg-orange-600 text-white">
              <Link href="/course/new">Create your first course</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
