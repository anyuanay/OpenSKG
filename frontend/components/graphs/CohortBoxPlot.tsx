'use client';

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { useQuery } from '@tanstack/react-query';
import { simulationApi } from '@/lib/api';
import type { DistanceTimeline } from '@/types/sskg';

function computeBoxStats(values: number[]) {
  const sorted = [...values].sort(d3.ascending);
  const q1 = d3.quantile(sorted, 0.25) ?? 0;
  const median = d3.quantile(sorted, 0.5) ?? 0;
  const q3 = d3.quantile(sorted, 0.75) ?? 0;
  const iqr = q3 - q1;
  const min = Math.max(q1 - 1.5 * iqr, sorted[0]);
  const max = Math.min(q3 + 1.5 * iqr, sorted[sorted.length - 1]);
  const outliers = sorted.filter((v) => v < min || v > max);
  return { q1, median, q3, min, max, outliers };
}

export function CohortBoxPlot({ simulationId }: { simulationId: string }) {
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

    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const rect = svgRef.current.getBoundingClientRect();
    const width = (rect.width || 600) - margin.left - margin.right;
    const height = (rect.height || 300) - margin.top - margin.bottom;

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const boxWidth = Math.min(30, (width / data.weeks.length) * 0.6);

    const xScale = d3.scaleLinear().domain([1, data.weeks.length]).range([boxWidth, width - boxWidth]);
    const yScale = d3.scaleLinear().domain([0, 1]).range([height, 0]);

    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale).ticks(data.weeks.length).tickFormat((d) => `W${d}`))
      .selectAll('text').attr('font-size', '11px').attr('fill', '#6b7280');

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .selectAll('text').attr('font-size', '11px').attr('fill', '#6b7280');

    data.weeks.forEach((week, wi) => {
      const weekDistances = data.students.map((s) => s.distances[wi]).filter(Boolean);
      if (!weekDistances.length) return;

      const stats = computeBoxStats(weekDistances);
      const cx = xScale(week);

      // Whiskers
      g.append('line')
        .attr('x1', cx).attr('x2', cx)
        .attr('y1', yScale(stats.min)).attr('y2', yScale(stats.q1))
        .attr('stroke', '#9ca3af').attr('stroke-width', 1.5);
      g.append('line')
        .attr('x1', cx).attr('x2', cx)
        .attr('y1', yScale(stats.q3)).attr('y2', yScale(stats.max))
        .attr('stroke', '#9ca3af').attr('stroke-width', 1.5);

      // Box
      g.append('rect')
        .attr('x', cx - boxWidth / 2)
        .attr('y', yScale(stats.q3))
        .attr('width', boxWidth)
        .attr('height', yScale(stats.q1) - yScale(stats.q3))
        .attr('fill', '#fef3cd')
        .attr('stroke', '#d1d5db')
        .attr('stroke-width', 1);

      // Median line
      g.append('line')
        .attr('x1', cx - boxWidth / 2).attr('x2', cx + boxWidth / 2)
        .attr('y1', yScale(stats.median)).attr('y2', yScale(stats.median))
        .attr('stroke', '#FF4500').attr('stroke-width', 2.5);

      // Outliers
      stats.outliers.forEach((v) => {
        g.append('circle')
          .attr('cx', cx).attr('cy', yScale(v))
          .attr('r', 3)
          .attr('fill', 'none')
          .attr('stroke', '#9ca3af').attr('stroke-width', 1);
      });
    });
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-gray-400 font-mono animate-pulse">Loading chart…</p>
      </div>
    );
  }

  return <svg ref={svgRef} className="w-full h-full" />;
}
