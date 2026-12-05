#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import type { ZodType } from 'zod';
import { readRows } from './reader.ts';
import { formatJsonReport, formatTextReport } from './report.ts';
import { validateRows } from './validator.ts';

const USAGE = 'Usage: migration-validator <file.csv|file.json> --schema <schema-file> [--format text|json]';

const REPORT_FORMATTERS = { text: formatTextReport, json: formatJsonReport };

const EXIT_ALL_VALID = 0;
const EXIT_INVALID_ROWS = 1;
const EXIT_USAGE_OR_RUNTIME_ERROR = 2;

function isReportFormat(format: string): format is keyof typeof REPORT_FORMATTERS {
  return Object.hasOwn(REPORT_FORMATTERS, format);
}

function isZodSchema(candidate: unknown): candidate is ZodType {
  return typeof (candidate as { safeParse?: unknown } | null)?.safeParse === 'function';
}

async function loadSchema(schemaPath: string): Promise<ZodType> {
  const schemaModule = await import(pathToFileURL(resolve(schemaPath)).href);
  if (!isZodSchema(schemaModule.default)) {
    throw new Error(`${schemaPath} must export a Zod schema as its default export`);
  }
  return schemaModule.default;
}

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      schema: { type: 'string' },
      format: { type: 'string', default: 'text' },
    },
  });
  const [inputPath, ...unexpectedPositionals] = positionals;
  const schemaPath = values.schema;
  const hasRequiredArguments = inputPath !== undefined && schemaPath !== undefined;
  if (!hasRequiredArguments || unexpectedPositionals.length > 0) {
    throw new Error(USAGE);
  }

  if (!isReportFormat(values.format)) {
    throw new Error(`Unknown format "${values.format}". Use text or json`);
  }
  const formatReport = REPORT_FORMATTERS[values.format];

  const schema = await loadSchema(schemaPath);
  const result = validateRows(await readRows(inputPath), schema);
  process.stdout.write(formatReport(result));
  return result.invalid === 0 ? EXIT_ALL_VALID : EXIT_INVALID_ROWS;
}

main().then(
  (exitCode) => {
    process.exitCode = exitCode;
  },
  (failure: unknown) => {
    const reason = failure instanceof Error ? failure.message : String(failure);
    process.stderr.write(`Error: ${reason}\n`);
    process.exitCode = EXIT_USAGE_OR_RUNTIME_ERROR;
  },
);
