import type { ValidationResult } from './validator.ts';

export function formatTextReport({ total, valid, invalid, errors }: ValidationResult): string {
  const errorLines = errors.map(({ line, field, message }) => `Line ${line}, field "${field}": ${message}`);
  const summaryLine = `Rows: ${total} total, ${valid} valid, ${invalid} invalid`;
  const separator = errorLines.length > 0 ? [''] : [];
  return [...errorLines, ...separator, summaryLine, ''].join('\n');
}

export function formatJsonReport({ total, valid, invalid, errors }: ValidationResult): string {
  return `${JSON.stringify({ summary: { total, valid, invalid }, errors }, null, 2)}\n`;
}
