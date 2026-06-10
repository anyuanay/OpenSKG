'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { simulationApi } from '@/lib/api';
import { useSimulationStore } from '@/store/simulationStore';
import { Users } from 'lucide-react';
import type { StudentArchetype } from '@/types/student';

const ARCHETYPES: { id: StudentArchetype; label: string; description: string }[] = [
  { id: 'diligent', label: 'Diligent', description: 'High attendance, thorough study habits' },
  { id: 'average', label: 'Average', description: 'Typical engagement and performance' },
  { id: 'struggling', label: 'Struggling', description: 'Needs extra support and interventions' },
  { id: 'visual', label: 'Visual Learner', description: 'Learns best through diagrams and visuals' },
  { id: 'auditory', label: 'Auditory Learner', description: 'Learns best through discussion and lectures' },
];

const schema = z.object({
  studentCount: z.number().min(5, 'At least 5 students').max(100, 'Max 100 students'),
  archetypes: z.array(z.string()).min(1, 'Select at least one archetype'),
  weeks: z.number().min(4).max(52),
});

type FormValues = z.infer<typeof schema>;

interface AgentSetupStepProps {
  courseId: string;
  onComplete: () => void;
}

export function AgentSetupStep({ courseId, onComplete }: AgentSetupStepProps) {
  const [loading, setLoading] = useState(false);
  const setSimulation = useSimulationStore((s) => s.setSimulation);
  const setCourse = useSimulationStore((s) => s.setCourse);

  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      studentCount: 30,
      archetypes: ['diligent', 'average', 'struggling'],
      weeks: 12,
    },
  });

  const selectedArchetypes = watch('archetypes');

  const toggleArchetype = (id: string, current: string[], onChange: (v: string[]) => void) => {
    if (current.includes(id)) {
      onChange(current.filter((a) => a !== id));
    } else {
      onChange([...current, id]);
    }
  };

  const onSubmit = async (data: FormValues) => {
    setLoading(true);
    try {
      const preparePromise = simulationApi.prepare({
        course_id: courseId,
        student_count: data.studentCount,
        archetypes: data.archetypes,
        weeks: data.weeks,
      });
      toast.promise(preparePromise, {
        loading: 'Setting up agents...',
        success: 'Simulation prepared!',
        error: 'Failed to prepare simulation',
      });
      const sim = await preparePromise;
      setCourse(courseId);
      setSimulation(sim.id, sim.total_weeks);
      onComplete();
    } catch {
      // toast already shown
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Number of students
          </label>
          <input
            type="number"
            {...register('studentCount', { valueAsNumber: true })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
          />
          {errors.studentCount && (
            <p className="mt-1 text-xs text-red-600">{errors.studentCount.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Simulation weeks
          </label>
          <input
            type="number"
            {...register('weeks', { valueAsNumber: true })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
          />
          {errors.weeks && (
            <p className="mt-1 text-xs text-red-600">{errors.weeks.message}</p>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Users className="h-4 w-4 text-gray-500" />
          <label className="text-sm font-medium text-gray-700">Student archetypes</label>
        </div>

        <Controller
          name="archetypes"
          control={control}
          render={({ field: { value, onChange } }) => (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ARCHETYPES.map((arch) => {
                const selected = value.includes(arch.id);
                return (
                  <button
                    key={arch.id}
                    type="button"
                    onClick={() => toggleArchetype(arch.id, value, onChange)}
                    className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'border-brand-orange bg-orange-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`h-4 w-4 rounded border mt-0.5 shrink-0 flex items-center justify-center ${
                      selected ? 'bg-brand-orange border-brand-orange' : 'border-gray-300'
                    }`}>
                      {selected && <span className="text-white text-xs font-bold">✓</span>}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">{arch.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{arch.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        />
        {errors.archetypes && (
          <p className="mt-1 text-xs text-red-600">{errors.archetypes.message}</p>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading || selectedArchetypes.length === 0}
        className="w-full bg-brand-orange hover:bg-orange-600 text-white"
      >
        {loading ? 'Setting up...' : 'Continue to Strategy'}
      </Button>
    </form>
  );
}
