'use client';

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface HeatmapData {
  concepts: string[];
  students: string[];
  values: number[][];
}

export function ConceptHeatmap({ data }: { data: HeatmapData }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !data.concepts.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 10, right: 20, bottom: 80, left: 120 };
    const cellSize = 24;
    const width = data.students.length * cellSize;
    const height = data.concepts.length * cellSize;

    svg
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const color = d3.scaleSequential().domain([0, 1]).interpolator(
      d3.interpolate('#ffffff', '#FF4500')
    );

    // Cells
    data.concepts.forEach((concept, ci) => {
      data.students.forEach((student, si) => {
        const value = data.values[ci]?.[si] ?? 0;
        const cell = g.append('g');

        cell
          .append('rect')
          .attr('x', si * cellSize)
          .attr('y', ci * cellSize)
          .attr('width', cellSize - 1)
          .attr('height', cellSize - 1)
          .attr('fill', color(value))
          .attr('rx', 2);

        cell.append('title').text(`${concept} × ${student}: ${value.toFixed(2)}`);
      });
    });

    // Y-axis (concepts)
    data.concepts.forEach((concept, i) => {
      g.append('text')
        .attr('x', -4)
        .attr('y', i * cellSize + cellSize / 2 + 4)
        .attr('text-anchor', 'end')
        .attr('font-size', '10px')
        .attr('fill', '#6b7280')
        .text(concept.length > 16 ? concept.slice(0, 14) + '…' : concept);
    });

    // X-axis (students)
    data.students.forEach((student, i) => {
      g.append('text')
        .attr('transform', `translate(${i * cellSize + cellSize / 2},${height + 8}) rotate(45)`)
        .attr('text-anchor', 'start')
        .attr('font-size', '10px')
        .attr('fill', '#6b7280')
        .text(student.length > 8 ? student.slice(0, 6) + '…' : student);
    });
  }, [data]);

  return (
    <div className="overflow-auto">
      <svg ref={svgRef} />
      <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
        <span className="h-3 w-6 bg-white border border-gray-200 inline-block rounded-sm" />
        <span>0.0</span>
        <div className="flex-1 h-3 rounded-sm" style={{
          background: 'linear-gradient(to right, #ffffff, #FF4500)',
          border: '1px solid #e5e7eb',
        }} />
        <span>1.0 mastery</span>
      </div>
    </div>
  );
}
