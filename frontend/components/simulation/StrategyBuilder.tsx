'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { courseApi } from '@/lib/api';
import { useSimulationStore } from '@/store/simulationStore';
import { Wand2, SlidersHorizontal } from 'lucide-react';
import type { TeachingStrategy } from '@/types/simulation';

const ACTIVITIES: { key: keyof TeachingStrategy; label: string }[] = [
  { key: 'lecture_attendance', label: 'Lecture Attendance' },
  { key: 'material_reading', label: 'Material Reading' },
  { key: 'retrieval_practice', label: 'Retrieval Practice' },
  { key: 'spaced_review', label: 'Spaced Review' },
  { key: 'quiz', label: 'Quiz' },
  { key: 'problem_solving', label: 'Problem Solving' },
  { key: 'peer_discussion', label: 'Peer Discussion' },
];

const DEFAULTS: TeachingStrategy = {
  lecture_attendance: 0.7,
  material_reading: 0.6,
  retrieval_practice: 0.5,
  spaced_review: 0.5,
  quiz: 0.5,
  problem_solving: 0.6,
  peer_discussion: 0.4,
};

interface StrategyBuilderProps {
  courseId: string;
}

export function StrategyBuilder({ courseId }: StrategyBuilderProps) {
  const router = useRouter();
  const simulationId = useSimulationStore((s) => s.simulationId);
  const [llmMode, setLlmMode] = useState(false);
  const [strategy, setStrategy] = useState<TeachingStrategy>(DEFAULTS);
  const [userStrategy, setUserStrategy] = useState<TeachingStrategy>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const handleToggleMode = async (checked: boolean) => {
    setLlmMode(checked);
    if (checked) {
      setSuggesting(true);
      try {
        const suggested = await courseApi.strategySuggest(courseId);
        setStrategy(suggested);
      } catch {
        toast.error('Failed to get LLM suggestions');
        setLlmMode(false);
      } finally {
        setSuggesting(false);
      }
    } else {
      setStrategy(userStrategy);
    }
  };

  const handleSliderChange = (key: keyof TeachingStrategy, value: number) => {
    const next = { ...strategy, [key]: value };
    setStrategy(next);
    if (!llmMode) setUserStrategy(next);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await toast.promise(courseApi.setStrategy(courseId, strategy), {
        loading: 'Saving strategy...',
        success: 'Strategy saved!',
        error: 'Failed to save strategy',
      });
      if (simulationId) {
        router.push(`/simulation/${simulationId}`);
      }
    } catch {
      // toast already shown
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-3">
          {llmMode ? (
            <Wand2 className="h-5 w-5 text-brand-orange" />
          ) : (
            <SlidersHorizontal className="h-5 w-5 text-gray-500" />
          )}
          <div>
            <p className="text-sm font-medium text-gray-700">
              {llmMode ? 'LLM-Inferred' : 'Expert-Set'}
            </p>
            <p className="text-xs text-gray-500">
              {llmMode
                ? 'Sliders pre-populated by AI recommendation'
                : 'Set strategy values manually'}
            </p>
          </div>
        </div>
        <Switch
          checked={llmMode}
          onCheckedChange={handleToggleMode}
          disabled={suggesting}
        />
      </div>

      {suggesting && (
        <p className="text-sm text-gray-500 text-center font-mono animate-pulse">
          Getting AI recommendations...
        </p>
      )}

      <div className="space-y-5">
        {ACTIVITIES.map(({ key, label }) => (
          <div key={key}>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">{label}</label>
              <span className="text-sm font-mono text-gray-600 w-10 text-right">
                {strategy[key].toFixed(2)}
              </span>
            </div>
            <Slider
              min={0}
              max={1}
              step={0.05}
              value={[strategy[key]]}
              onValueChange={([v]) => handleSliderChange(key, v)}
              className="accent-brand-orange"
            />
          </div>
        ))}
      </div>

      <Button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full bg-brand-orange hover:bg-orange-600 text-white"
      >
        {loading ? 'Saving...' : 'Save Strategy & Go to Simulation'}
      </Button>
    </div>
  );
}
