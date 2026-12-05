import { formatJsonReport, formatTextReport } from '../src/report.ts';

describe('formatTextReport', () => {
  it('lists each error with line and field, followed by the summary', () => {
    const report = formatTextReport({
      total: 3,
      valid: 1,
      invalid: 2,
      errors: [
        { line: 3, field: 'email', message: 'Invalid email address' },
        { line: 4, field: 'name', message: 'Too small' },
      ],
    });

    expect(report).toBe(
      [
        'Line 3, field "email": Invalid email address',
        'Line 4, field "name": Too small',
        '',
        'Rows: 3 total, 1 valid, 2 invalid',
        '',
      ].join('\n'),
    );
  });

  it('prints only the summary when there are no errors', () => {
    expect(formatTextReport({ total: 2, valid: 2, invalid: 0, errors: [] })).toBe(
      'Rows: 2 total, 2 valid, 0 invalid\n',
    );
  });
});

describe('formatJsonReport', () => {
  it('serializes the summary and the errors as JSON', () => {
    const report = formatJsonReport({
      total: 2,
      valid: 1,
      invalid: 1,
      errors: [{ line: 3, field: 'email', message: 'Invalid email address' }],
    });

    expect(JSON.parse(report)).toEqual({
      summary: { total: 2, valid: 1, invalid: 1 },
      errors: [{ line: 3, field: 'email', message: 'Invalid email address' }],
    });
    expect(report.endsWith('\n')).toBe(true);
  });
});
