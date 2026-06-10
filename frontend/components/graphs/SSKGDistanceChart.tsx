'use client';

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { useQuery } from '@tanstack/react-query';
import { simulationApi } from '@/lib/api';
import type { DistanceTimeline } from '@/types/sskg';

export function SSKGDistanceChart({ simulationId }: { simulationId: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  const { data, isLoading } = useQuery<DistanceTimeline>({
    queryKey: ['distance', simulationId],
    queryFn: () => simulationApi.distance(simulationId),
    staleTime: 10_000,
  });

  useEffect(() => {
    if (!svgRef.current || !data) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 20, right: 30, bottom: 40, left: 50 };
    const rect = svgRef.current.getBoundingClientRect();
    const width = (rect.width || 600) - margin.left - margin.right;
    const height = (rect.height || 300) - margin.top - margin.bottom;

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([1, data.weeks.length]).range([0, width]);
    const yScale = d3.scaleLinear().domain([0, 1]).range([height, 0]);

    // Grid
    g.append('g')
      .call(d3.axisLeft(yScale).tickSize(-width).tickFormat(() => ''))
      .selectAll('line')
      .attr('stroke', '#f3f4f6');

    // Axes
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale).ticks(data.weeks.length).tickFormat((d) => `W${d}`))
      .selectAll('text')
      .attr('font-size', '11px')
      .attr('fill', '#6b7280');

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .selectAll('text')
      .attr('font-size', '11px')
      .attr('fill', '#6b7280');

    const line = d3
      .line<number>()
      .x((_, i) => xScale(data.weeks[i]))
      .y((d) => yScale(d))
      .curve(d3.curveMonotoneX);

    // Individual student lines
    data.students.forEach((student) => {
      g.append('path')
        .datum(student.distances)
        .attr('fill', 'none')
        .attr('stroke', '#d1d5db')
        .attr('stroke-width', 1)
        .attr('opacity', 0.6)
        .attr('d', line);
    });

    // Cohort mean line
    g.append('path')
      .datum(data.cohort_mean)
      .attr('fill', 'none')
      .attr('stroke', '#FF4500')
      .attr('stroke-width', 2.5)
      .attr('d', line);

    // Axis labels
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 35)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#6b7280')
      .text('Week');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -40)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#6b7280')
      .text('SSKG Distance');
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-gray-400 font-mono animate-pulse">Loading chart…</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-4 mb-2">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="h-0.5 w-6 bg-brand-orange inline-block" /> Cohort mean
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <span className="h-0.5 w-6 bg-gray-300 inline-block" /> Individual students
        </div>
      </div>
      <svg ref={svgRef} className="flex-1 w-full" />
    </div>
  );
}
