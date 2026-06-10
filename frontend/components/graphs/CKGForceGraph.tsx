'use client';

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { useCKGGraph } from '@/hooks/useCKGGraph';
import type { SSKGNode } from '@/types/sskg';

interface Node extends d3.SimulationNodeDatum, SSKGNode {}
interface Link extends d3.SimulationLinkDatum<Node> {
  value: number;
}

export function CKGForceGraph({ courseId }: { courseId: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const { nodes: rawNodes, links: rawLinks, isLoading } = useCKGGraph(courseId);

  useEffect(() => {
    if (!svgRef.current || rawNodes.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const rect = svgRef.current.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 600;

    const nodes: Node[] = rawNodes.map((n) => ({ ...n }));
    const links: Link[] = rawLinks.map((l) => ({ ...l }));

    const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.3, 3]).on('zoom', (event) => {
      g.attr('transform', event.transform.toString());
    });
    svg.call(zoom);

    const g = svg.append('g');

    const simulation = d3
      .forceSimulation<Node>(nodes)
      .force('link', d3.forceLink<Node, Link>(links).id((d) => d.id).distance(80))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(30));

    // Links
    const link = g
      .append('g')
      .selectAll<SVGLineElement, Link>('line')
      .data(links)
      .join('line')
      .attr('stroke', '#e5e7eb')
      .attr('stroke-width', (d) => Math.max(1, d.value * 2));

    // Nodes
    const node = g
      .append('g')
      .selectAll<SVGGElement, Node>('g')
      .data(nodes)
      .join('g')
      .call(
        d3
          .drag<SVGGElement, Node>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    node
      .append('circle')
      .attr('r', (d) => 6 + d.weight * 12)
      .attr('fill', (d) => (d.is_root ? '#FF4500' : '#9ca3af'))
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .attr('opacity', 0.9);

    node
      .append('text')
      .text((d) => d.label)
      .attr('x', (d) => 8 + d.weight * 12)
      .attr('y', 4)
      .attr('font-size', '11px')
      .attr('fill', '#374151')
      .attr('font-family', 'var(--font-geist-mono)');

    node.append('title').text((d) => `${d.label}\nWeight: ${d.weight.toFixed(2)}`);

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => (d.source as Node).x ?? 0)
        .attr('y1', (d) => (d.source as Node).y ?? 0)
        .attr('x2', (d) => (d.target as Node).x ?? 0)
        .attr('y2', (d) => (d.target as Node).y ?? 0);

      node.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [rawNodes, rawLinks]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <p className="text-sm text-gray-400 font-mono animate-pulse">Loading knowledge graph…</p>
      </div>
    );
  }

  return (
    <div className="relative h-full bg-white">
      <svg ref={svgRef} className="w-full h-full" />
      <div className="absolute bottom-4 right-4 flex items-center gap-4 text-xs text-gray-500 font-mono bg-white/80 px-3 py-1.5 rounded-lg border border-gray-100">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-brand-orange inline-block" /> Root concept
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-gray-400 inline-block" /> Concept
        </span>
      </div>
    </div>
  );
}
