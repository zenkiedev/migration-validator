import { z } from 'zod';
import { validateRows } from '../src/validator.ts';

const personSchema = z.object({
  name: z.string().min(1),
  age: z.coerce.number().int().nonnegative(),
});

describe('validateRows', () => {
  it('reports every row as valid when all rows match the schema', () => {
    const result = validateRows(
      [
        { line: 2, record: { name: 'Ada', age: '36' } },
        { line: 3, record: { name: 'Linus', age: '28' } },
      ],
      personSchema,
    );

    expect(result).toEqual({ total: 2, valid: 2, invalid: 0, errors: [] });
  });

  it('returns one error per failing field with its line number', () => {
    const result = validateRows(
      [
        { line: 2, record: { name: 'Ada', age: '36' } },
        { line: 3, record: { name: '', age: '-1' } },
        { line: 4, record: { name: 'Grace', age: 'unknown' } },
      ],
      personSchema,
    );

    expect(result.total).toBe(3);
    expect(result.valid).toBe(1);
    expect(result.invalid).toBe(2);
    expect(result.errors.map(({ line, field }) => ({ line, field }))).toEqual([
      { line: 3, field: 'name' },
      { line: 3, field: 'age' },
      { line: 4, field: 'age' },
    ]);
    expect(result.errors.every(({ message }) => message.length > 0)).toBe(true);
  });

  it('joins nested paths with dots', () => {
    const nestedSchema = z.object({ address: z.object({ city: z.string() }) });

    const result = validateRows([{ line: 1, record: { address: {} } }], nestedSchema);

    expect(result.errors[0]?.field).toBe('address.city');
  });

  it('uses (root) as the field when the record itself is invalid', () => {
    const result = validateRows([{ line: 1, record: 'not an object' }], personSchema);

    expect(result.errors[0]?.field).toBe('(root)');
  });

  it('handles an empty list of rows', () => {
    expect(validateRows([], personSchema)).toEqual({ total: 0, valid: 0, invalid: 0, errors: [] });
  });
});
