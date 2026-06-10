import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/layout/Navbar";
import {
  ArrowRight,
  BookOpen,
  Brain,
  BarChart3,
  MessageSquare,
  Zap,
  Users,
} from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "Week-Annotated CKG",
    description:
      "Upload course materials per week or module. AI extracts a structured Course Knowledge Graph with concepts annotated by when they are introduced in the curriculum.",
  },
  {
    icon: Brain,
    title: "AI Student Agents",
    description:
      "Simulate diverse archetypes, diligent, struggling, visual learner, domain expert, each with individualised prior knowledge, working memory, engagement, and VARK modality weights.",
  },
  {
    icon: BarChart3,
    title: "Forgetting & AoI Analytics",
    description:
      "Track knowledge evolution with SSKG distance metrics, p_base vs. p_eff forgetting maps, and Age-of-Information decay charts showing where spaced retrieval practice helps most.",
  },
  {
    icon: Zap,
    title: "Strategy Comparison",
    description:
      "Run multiple teaching strategies in batch over the same cohort and rank them by final GW distance, convergence speed, and instructional efficiency.",
  },
  {
    icon: MessageSquare,
    title: "AI Report & Chat",
    description:
      "Generate comprehensive simulation reports and chat with an AI advisor to refine teaching strategies, interpret analytics, or interview virtual students.",
  },
  {
    icon: Users,
    title: "Cohort Insights",
    description:
      "Identify at-risk students, visualise cohort distributions, and understand how different learner profiles respond to each weekly module and activity mix.",
  },
];

const steps = [
  { num: "01", title: "Upload by Week", desc: "Add course materials tagged by module or week." },
  { num: "02", title: "Build Week-Annotated CKG", desc: "AI extracts concepts and maps them to their respective week." },
  { num: "03", title: "Configure Cohort", desc: "Choose archetypes, cohort size, and prior knowledge levels." },
  { num: "04", title: "Run Simulation", desc: "Watch student knowledge states evolve through the full curriculum design." },
  { num: "05", title: "Compare & Optimise", desc: "Batch-compare strategies and find the most effective curriculum design and teaching approach." },
];

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main className="flex-1">
        {/* ─── Hero ─── */}
        <section className="bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="inline-block text-xs font-semibold font-mono tracking-widest uppercase px-3 py-1 rounded-full bg-orange-50 text-brand-orange border border-orange-200 mb-6">
                Open Stochastic Knowledge Graph Platform
              </span>
              <h1 className="text-4xl lg:text-5xl font-bold leading-tight text-gray-900 mb-6">
                Design Curricula, Simulate Learning,{" "}
                <span className="text-brand-orange">Optimise Outcomes</span>
              </h1>
              <p className="text-lg text-gray-600 leading-relaxed mb-8 max-w-lg">
                OpenSKG is a curriculum simulation platform. It builds a week-annotated Course Knowledge Graph (CKG) from your materials, simulates a full student cohort as Stochastic Knowledge Graphs (SSKG), and batch-compares teaching strategies, giving educators data-driven insight into what works and why.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/course/new"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand-orange text-white font-semibold text-sm hover:bg-orange-600 transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-gray-200 bg-white text-gray-700 font-semibold text-sm hover:border-brand-orange hover:text-brand-orange transition-colors"
                >
                  View Courses
                </Link>
              </div>
              <p className="mt-6 font-mono text-xs text-gray-400">
                Engine: OpenSKG-V0.1 · Curriculum Engine in development
              </p>
            </div>

            {/* Diagram */}
            <div className="flex justify-center lg:justify-end">
              <div className="relative">
                <div className="absolute inset-0 bg-linear-to-br from-orange-50 to-white rounded-2xl -z-10 scale-105 blur-xl opacity-70" />
                <div className="rounded-xl shadow-lg border border-gray-100 bg-white p-6">
                  <Image
                    src="/openskg_logo.png"
                    alt="OpenSKG logo — CKG to SSKG diagram"
                    width={520}
                    height={347}
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── How it works ─── */}
        <section className="bg-gray-50 border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <h2 className="text-2xl font-bold text-gray-900 mb-10 text-center">
              How it works
            </h2>
            <ol className="flex flex-col sm:flex-row gap-0 relative">
              {steps.map((step, i) => (
                <li key={step.num} className="flex-1 relative group">
                  {i < steps.length - 1 && (
                    <div className="hidden sm:block absolute top-5 left-[calc(50%+24px)] w-full h-px bg-gray-200 z-0" />
                  )}
                  <div className="flex flex-col items-center text-center px-4 relative z-10">
                    <div className="w-10 h-10 rounded-full bg-white border-2 border-brand-orange flex items-center justify-center mb-3 shadow-sm group-hover:bg-brand-orange transition-colors">
                      <span className="font-mono text-xs font-bold text-brand-orange group-hover:text-white transition-colors">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="font-semibold text-gray-900 text-sm mb-1">
                      {step.title}
                    </h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ─── Features ─── */}
        <section className="bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="text-center mb-14">
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                Everything you need to design effective curricula and optimise teaching strategies
              </h2>
              <p className="text-gray-500 max-w-xl mx-auto text-sm">
                From week-annotated knowledge graph extraction to full cohort simulation, forgetting analytics, and strategy optimisation - all in one platform.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="p-6 rounded-xl border border-gray-100 bg-gray-50 hover:border-brand-orange hover:shadow-sm transition-all group cursor-default"
                >
                  <div className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center mb-4 group-hover:bg-brand-orange transition-colors">
                    <Icon className="w-5 h-5 text-brand-orange group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">
                    {title}
                  </h3>
                  <p className="text-gray-500 text-sm leading-relaxed">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CTA Banner ─── */}
        <section className="bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">
                Ready to optimise your first curriculum?
              </h2>
              <p className="text-gray-400 text-sm">
                Upload your weekly materials, configure a cohort, and compare teaching strategies in minutes.
              </p>
            </div>
            <Link
              href="/course/new"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand-orange text-white font-semibold text-sm hover:bg-orange-500 transition-colors whitespace-nowrap"
            >
              Start Now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      <footer className="bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <Image
            src="/openskg_logo.png"
            alt="OpenSKG"
            width={36}
            height={24}
            className="h-6"
            style={{ width: 'auto' }}
          />
          <p className="font-mono text-xs text-gray-400">
            OpenSKG-V0.1 · Stochastic Knowledge Graph Platform
          </p>
        </div>
      </footer>
    </>
  );
}
