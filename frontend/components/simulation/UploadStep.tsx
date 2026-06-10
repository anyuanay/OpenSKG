'use client';

import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { courseApi } from '@/lib/api';
import { Upload, FileText, X } from 'lucide-react';

const schema = z.object({
  courseName: z.string().min(2, 'Course name must be at least 2 characters'),
  files: z.any().refine((f) => f instanceof FileList && f.length > 0, 'Please select at least one file'),
});

type FormValues = z.infer<typeof schema>;

interface UploadStepProps {
  onComplete: (courseId: string) => void;
}

const ACCEPTED_TYPES = ['.pdf', '.docx', '.txt', '.md'];
const MAX_FILE_SIZE_MB = 50;

export function UploadStep({ onComplete }: UploadStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const valid = Array.from(files).filter((f) => {
      const ext = '.' + f.name.split('.').pop()?.toLowerCase();
      if (!ACCEPTED_TYPES.includes(ext)) {
        toast.error(`${f.name}: unsupported file type`);
        return false;
      }
      if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        toast.error(`${f.name}: file too large (max ${MAX_FILE_SIZE_MB}MB)`);
        return false;
      }
      return true;
    });
    if (valid.length > 0) {
      setSelectedFiles((prev) => {
        const combined = [...prev, ...valid];
        const dt = new DataTransfer();
        combined.forEach((f) => dt.items.add(f));
        setValue('files', dt.files);
        return combined;
      });
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      const dt = new DataTransfer();
      next.forEach((f) => dt.items.add(f));
      setValue('files', dt.files);
      return next;
    });
  };

  const onSubmit = async (data: FormValues) => {
    setLoading(true);
    const formData = new FormData();
    formData.append('name', data.courseName);
    selectedFiles.forEach((f) => formData.append('files', f));

    try {
      const ingestPromise = courseApi.ingest(formData);
      toast.promise(ingestPromise, {
        loading: 'Uploading materials...',
        success: 'Materials uploaded!',
        error: 'Upload failed',
      });
      const result = await ingestPromise;
      onComplete(result.course_id);
    } catch {
      // toast already shown
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Course name</label>
        <input
          {...register('courseName')}
          placeholder="e.g. Introduction to Machine Learning"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
        />
        {errors.courseName && (
          <p className="mt-1 text-xs text-red-600">{errors.courseName.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Course materials <span className="text-gray-400">(PDF, DOCX, TXT, MD)</span>
        </label>

        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            dragging ? 'border-brand-orange bg-orange-50' : 'border-gray-200 hover:border-gray-300'
          }`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        >
          <Upload className="h-8 w-8 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Drag & drop files here, or click to browse</p>
          <p className="text-xs text-gray-400 mt-1">Max {MAX_FILE_SIZE_MB}MB per file</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {errors.files && (
          <p className="mt-1 text-xs text-red-600">{errors.files.message as string}</p>
        )}
      </div>

      {selectedFiles.length > 0 && (
        <ul className="space-y-2">
          {selectedFiles.map((file, i) => (
            <li key={i} className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg px-3 py-2">
              <FileText className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="flex-1 truncate text-gray-700">{file.name}</span>
              <span className="text-gray-400 text-xs shrink-0">
                {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
              <button type="button" onClick={() => removeFile(i)} className="text-gray-400 hover:text-red-500">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Button
        type="submit"
        disabled={loading || selectedFiles.length === 0}
        className="w-full bg-brand-orange hover:bg-orange-600 text-white"
      >
        {loading ? 'Uploading...' : 'Upload & Continue'}
      </Button>
    </form>
  );
}
