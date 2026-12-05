import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { parse } from 'csv-parse/sync';
import type { Row } from './validator.ts';

interface CsvEntry {
  record: Record<string, string>;
  info: { lines: number };
}

const BYTE_ORDER_MARK = /^﻿/;
const ANY_LINE_BREAK = /\r\n?/g;

function countLineBreaks(values: readonly string[]): number {
  return values.join('').split('\n').length - 1;
}

export function parseCsv(content: string): Row[] {
  const entries: CsvEntry[] = parse(content.replace(ANY_LINE_BREAK, '\n'), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    info: true,
  });
  return entries.map(({ record, info }) => ({
    line: info.lines - countLineBreaks(Object.values(record)),
    record,
  }));
}

export function parseJson(content: string): Row[] {
  const document: unknown = JSON.parse(content.replace(BYTE_ORDER_MARK, ''));
  if (!Array.isArray(document)) throw new Error('JSON input must be an array of records');
  return document.map((record: unknown, index) => ({ line: index + 1, record }));
}

export async function readRows(filePath: string): Promise<Row[]> {
  const extension = extname(filePath).toLowerCase();
  if (extension === '.csv') return parseCsv(await readFile(filePath, 'utf8'));
  if (extension === '.json') return parseJson(await readFile(filePath, 'utf8'));
  throw new Error(`Unsupported file extension "${extension}". Use .csv or .json`);
}
