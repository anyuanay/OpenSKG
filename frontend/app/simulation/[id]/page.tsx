export const dynamic = 'force-dynamic';

import { simulationApi } from '@/lib/api';
import { SimulationSidebar } from './_components/SimulationSidebar';
import { StudentTable } from './_components/StudentTable';
import { CKGForceGraph } from '@/components/graphs/CKGForceGraph';
import { SSKGDistanceChart } from '@/components/graphs/SSKGDistanceChart';
import Navbar from '@/components/layout/Navbar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default async function SimulationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initial = await simulationApi.get(id);

  return (
    <div className="flex flex-col h-screen">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <Tabs defaultValue="graph" className="flex flex-col h-full">
            <div className="px-4 pt-3 pb-0 border-b border-gray-200 bg-white">
              <TabsList className="h-9">
                <TabsTrigger value="graph" className="text-xs">Knowledge Graph</TabsTrigger>
                <TabsTrigger value="distance" className="text-xs">SSKG Distance</TabsTrigger>
                <TabsTrigger value="students" className="text-xs">Students</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="graph" className="flex-1 overflow-hidden m-0">
              {initial.course_id ? (
                <CKGForceGraph courseId={initial.course_id} />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-sm text-gray-400">No graph available</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="distance" className="flex-1 overflow-hidden m-0 p-4">
              <SSKGDistanceChart simulationId={id} />
            </TabsContent>

            <TabsContent value="students" className="flex-1 overflow-auto m-0">
              <StudentTable simulationId={id} />
            </TabsContent>
          </Tabs>
        </main>

        {/* Right sidebar */}
        <div className="w-[380px] shrink-0 flex flex-col">
          <SimulationSidebar simulationId={id} initialStatus={initial} />
        </div>
      </div>
    </div>
  );
}
