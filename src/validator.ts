import type { ZodType } from 'zod';

export interface Row {
  line: number;
  record: unknown;
}

export interface FieldError {
  line: number;
  field: string;
  message: string;
}

export interface ValidationResult {
  total: number;
  valid: number;
  invalid: number;
  errors: FieldError[];
}

const ROOT_FIELD = '(root)';

export function validateRows(rows: readonly Row[], schema: ZodType): ValidationResult {
  const errors: FieldError[] = [];
  let invalid = 0;

  for (const { line, record } of rows) {
    const outcome = schema.safeParse(record);
    if (outcome.success) continue;
    invalid += 1;
    for (const issue of outcome.error.issues) {
      const field = issue.path.map(String).join('.') || ROOT_FIELD;
      errors.push({ line, field, message: issue.message });
    }
  }

  return { total: rows.length, valid: rows.length - invalid, invalid, errors };
}
