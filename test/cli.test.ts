import { spawnSync } from 'node:child_process';

function runCli(...cliArguments: string[]) {
  const execution = spawnSync(process.execPath, ['src/cli.ts', ...cliArguments], { encoding: 'utf8' });
  return { exitCode: execution.status, stdout: execution.stdout, stderr: execution.stderr };
}

const SCHEMA = 'test/fixtures/person-schema.ts';

describe('migration-validator CLI', () => {
  it('exits with 0 and prints the summary when every row is valid', () => {
    const { exitCode, stdout } = runCli('test/fixtures/people.csv', '--schema', SCHEMA);

    expect(stdout).toBe('Rows: 2 total, 2 valid, 0 invalid\n');
    expect(exitCode).toBe(0);
  });

  it('exits with 1 and reports line, field and message for invalid rows', () => {
    const { exitCode, stdout } = runCli('test/fixtures/people-with-errors.csv', '--schema', SCHEMA);

    expect(stdout).toMatch(/^Line 3, field "email": .+$/m);
    expect(stdout).toMatch(/^Line 4, field "name": .+$/m);
    expect(stdout).toMatch(/^Line 4, field "age": .+$/m);
    expect(stdout).toContain('Rows: 3 total, 1 valid, 2 invalid');
    expect(exitCode).toBe(1);
  });

  it('exits with 2 and prints usage when --schema is missing', () => {
    const { exitCode, stderr } = runCli('test/fixtures/people.csv');

    expect(stderr).toContain('Usage: migration-validator');
    expect(exitCode).toBe(2);
  });

  it('exits with 2 when the schema file has no default export', () => {
    const { exitCode, stderr } = runCli(
      'test/fixtures/people.csv',
      '--schema',
      'test/fixtures/named-export-schema.ts',
    );

    expect(stderr).toContain('must export a Zod schema as its default export');
    expect(exitCode).toBe(2);
  });

  it('exits with 2 when the input file does not exist', () => {
    const { exitCode, stderr } = runCli('test/fixtures/missing.csv', '--schema', SCHEMA);

    expect(stderr).toContain('Error:');
    expect(exitCode).toBe(2);
  });

  it('prints a JSON report with --format json', () => {
    const { exitCode, stdout } = runCli(
      'test/fixtures/people-with-errors.csv',
      '--schema',
      SCHEMA,
      '--format',
      'json',
    );

    const report = JSON.parse(stdout);
    expect(report.summary).toEqual({ total: 3, valid: 1, invalid: 2 });
    expect(report.errors).toHaveLength(3);
    expect(report.errors[0]).toMatchObject({ line: 3, field: 'email' });
    expect(exitCode).toBe(1);
  });

  it('exits with 2 for an unknown format', () => {
    const { exitCode, stderr } = runCli('test/fixtures/people.csv', '--schema', SCHEMA, '--format', 'xml');

    expect(stderr).toContain('Unknown format "xml". Use text or json');
    expect(exitCode).toBe(2);
  });
});

describe('bundled examples', () => {
  it('accepts every customer in examples/customers.csv', () => {
    const { exitCode } = runCli('examples/customers.csv', '--schema', 'examples/customer-schema.ts');

    expect(exitCode).toBe(0);
  });

  it('flags the broken orders in examples/orders.json', () => {
    const { exitCode, stdout } = runCli(
      'examples/orders.json',
      '--schema',
      'examples/order-schema.ts',
      '--format',
      'json',
    );

    expect(JSON.parse(stdout).summary.invalid).toBeGreaterThan(0);
    expect(exitCode).toBe(1);
  });
});
