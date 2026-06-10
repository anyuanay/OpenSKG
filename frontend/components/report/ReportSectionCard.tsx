'use client';

import { motion } from 'framer-motion';
import type { ReportSection } from '@/types/report';

// Simple markdown renderer (no external deps needed for basic formatting)
function renderMarkdown(text: string): string {
  const tables: string[] = [];

  // Extract table blocks first so later \n replacements don't corrupt them
  // Matches consecutive lines that contain '|' (with or without leading/trailing '|')
  const withPlaceholders = text.replace(/^([^\n]*\|[^\n]*)(\n[^\n]*\|[^\n]*)*/gm, (block) => {
    const lines = block.split('\n');
    const rows = lines.map((line) => {
      const trimmed = line.trim();
      // Strip optional leading/trailing '|' before splitting
      const stripped = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
      const normalized = stripped.endsWith('|') ? stripped.slice(0, -1) : stripped;
      return normalized.split('|').map((cell) => cell.trim());
    });
    const isSep = (row: string[]) => row.every((c) => /^[-: ]+$/.test(c));
    const headerRow = rows[0];
    const dataRows = rows.slice(1).filter((row) => !isSep(row));
    const thead = `<thead><tr>${headerRow
      .map((h) => `<th class="px-3 py-2 border border-gray-200 text-sm font-semibold bg-gray-50 text-left">${h}</th>`)
      .join('')}</tr></thead>`;
    const tbody = `<tbody>${dataRows
      .map(
        (row) =>
          `<tr class="even:bg-gray-50">${row
            .map((c) => `<td class="px-3 py-1.5 border border-gray-200 text-sm">${c}</td>`)
            .join('')}</tr>`
      )
      .join('')}</tbody>`;
    tables.push(
      `<table class="w-full border-collapse border border-gray-200 rounded-lg overflow-hidden my-3">${thead}${tbody}</table>`
    );
    return `\x00TABLE${tables.length - 1}\x00`;
  });

  let result = withPlaceholders
    .replace(/^## (.+)$/gm, '<h2 class="text-lg font-bold text-gray-900 mt-4 mb-2">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold text-gray-800 mt-3 mb-1">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">$1</code>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-sm text-gray-700">$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 text-sm text-gray-700 list-decimal">$1</li>')
    .replace(/\n\n/g, '</p><p class="mb-2 text-sm text-gray-700">')
    .replace(/\n/g, '<br />');

  tables.forEach((tableHtml, i) => {
    result = result.replace(`\x00TABLE${i}\x00`, tableHtml);
  });

  return result;
}

export function ReportSectionCard({ section }: { section: ReportSection }) {
  return (
    <motion.div
      id={`section-${section.index}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm"
    >
      <div className="flex items-baseline gap-3 mb-4">
        <span className="text-xs font-mono text-gray-400 shrink-0">
          {String(section.index + 1).padStart(2, '0')}
        </span>
        <h2 className="text-xl font-bold text-gray-900">{section.title}</h2>
      </div>

      <div
        className="prose prose-sm max-w-none text-gray-700"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(section.content.replace(/^#{1,3} .+\n+/, '')) }}
      />
    </motion.div>
  );
}
