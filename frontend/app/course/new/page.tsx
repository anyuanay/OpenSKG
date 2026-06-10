'use client';

import { useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import { StepIndicator } from '@/components/simulation/StepIndicator';
import { UploadStep } from '@/components/simulation/UploadStep';
import { CKGBuildStep } from '@/components/simulation/CKGBuildStep';
import { AgentSetupStep } from '@/components/simulation/AgentSetupStep';
import { StrategyBuilder } from '@/components/simulation/StrategyBuilder';
import { motion, AnimatePresence } from 'framer-motion';

const STEPS = ['Upload Materials', 'CKG Extraction', 'Student Agents', 'Teaching Strategy'];

export default function NewCoursePage() {
  const [step, setStep] = useState(0);
  const [courseId, setCourseId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">New Course</h1>
          <StepIndicator steps={STEPS} currentStep={step} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-8 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-6">{STEPS[step]}</h2>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {step === 0 && (
                <UploadStep
                  onComplete={(id) => {
                    setCourseId(id);
                    setStep(1);
                  }}
                />
              )}
              {step === 1 && courseId && (
                <CKGBuildStep courseId={courseId} onComplete={() => setStep(2)} />
              )}
              {step === 2 && courseId && (
                <AgentSetupStep courseId={courseId} onComplete={() => setStep(3)} />
              )}
              {step === 3 && courseId && (
                <StrategyBuilder courseId={courseId} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
