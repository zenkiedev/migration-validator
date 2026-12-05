import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseCsv, parseJson, readRows } from '../src/reader.ts';

describe('parseCsv', () => {
  it('maps each record to its source line, counting the header as line 1', () => {
    expect(parseCsv('name,age\nAda,36\nLinus,28\n')).toEqual([
      { line: 2, record: { name: 'Ada', age: '36' } },
      { line: 3, record: { name: 'Linus', age: '28' } },
    ]);
  });

  it('skips empty lines without shifting line numbers', () => {
    expect(parseCsv('name\nAda\n\nLinus\n').map(({ line }) => line)).toEqual([2, 4]);
  });

  it('reports the starting line of a record with a multi-line field, for LF and CRLF files', () => {
    const lineFeedCsv = 'name,note\n"Ada","first\nsecond"\nLinus,single\n';
    const carriageReturnCsv = lineFeedCsv.replaceAll('\n', '\r\n');

    expect(parseCsv(lineFeedCsv).map(({ line }) => line)).toEqual([2, 4]);
    expect(parseCsv(carriageReturnCsv).map(({ line }) => line)).toEqual([2, 4]);
  });

  it('ignores a byte order mark', () => {
    expect(parseCsv('﻿name\nAda\n')).toEqual([{ line: 2, record: { name: 'Ada' } }]);
  });
});

describe('parseJson', () => {
  it('numbers records from 1 in array order', () => {
    expect(parseJson('[{"id":1},{"id":2}]')).toEqual([
      { line: 1, record: { id: 1 } },
      { line: 2, record: { id: 2 } },
    ]);
  });

  it('rejects a document that is not an array', () => {
    expect(() => parseJson('{"id":1}')).toThrow('JSON input must be an array of records');
  });

  it('ignores a byte order mark', () => {
    expect(parseJson('﻿[]')).toEqual([]);
  });
});

describe('readRows', () => {
  let workingDirectory: string;

  beforeAll(async () => {
    workingDirectory = await mkdtemp(join(tmpdir(), 'migration-validator-'));
  });

  afterAll(async () => {
    await rm(workingDirectory, { recursive: true, force: true });
  });

  it('reads a CSV file by its extension', async () => {
    const filePath = join(workingDirectory, 'people.CSV');
    await writeFile(filePath, 'name\nAda\n');

    expect(await readRows(filePath)).toEqual([{ line: 2, record: { name: 'Ada' } }]);
  });

  it('reads a JSON file by its extension', async () => {
    const filePath = join(workingDirectory, 'people.json');
    await writeFile(filePath, '[{"name":"Ada"}]');

    expect(await readRows(filePath)).toEqual([{ line: 1, record: { name: 'Ada' } }]);
  });

  it('rejects unsupported extensions', async () => {
    await expect(readRows(join(workingDirectory, 'people.txt'))).rejects.toThrow(
      'Unsupported file extension ".txt". Use .csv or .json',
    );
  });
});
