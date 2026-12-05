# migration-validator

Validate every row of a CSV or JSON file against a [Zod](https://zod.dev) schema before you migrate it, and get a report of what is wrong and where.

It is read-only: it never writes to, fixes or moves your data. It exits with a non-zero code when any row is invalid, so it can block a CI pipeline.

## Requirements

- Node.js 24 or newer (schema files written in TypeScript are loaded through Node's built-in type stripping)
- `zod` 4 installed in the project that holds your schema

## Usage

```sh
npx migration-validator customers.csv --schema ./customer-schema.ts
npx migration-validator orders.json --schema ./order-schema.ts --format json
```

The schema file must export a Zod object schema as its default export:

```ts
import { z } from 'zod';

export default z.object({
  id: z.coerce.number().int().positive(),
  email: z.email(),
  signupDate: z.iso.date(),
});
```

### Text report (default)

```text
Line 2, field "status": Invalid option: expected one of "pending"|"paid"|"shipped"|"cancelled"
Line 2, field "total": Too small: expected number to be >=0
Line 3, field "items": Too small: expected array to have >=1 items

Rows: 4 total, 1 valid, 3 invalid
```

### JSON report

```json
{
  "summary": { "total": 4, "valid": 1, "invalid": 3 },
  "errors": [
    { "line": 2, "field": "status", "message": "Invalid option: expected one of \"pending\"|\"paid\"|\"shipped\"|\"cancelled\"" }
  ]
}
```

Nested fields are joined with dots (`items.0.sku`). Errors about the record as a whole use the field `(root)`.

## Options

| Option | Required | Default | Description |
| --- | --- | --- | --- |
| `<file>` | yes | | Input file. The extension decides the parser: `.csv` or `.json`. |
| `--schema <path>` | yes | | File whose default export is the Zod schema for one row. |
| `--format <text\|json>` | no | `text` | Report format, written to stdout. |

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Every row is valid. |
| `1` | At least one row is invalid. |
| `2` | The command could not run: bad arguments, unreadable input, unsupported extension or an invalid schema file. The reason is printed to stderr. |

## Input formats

- **CSV**: the first row is the header and its names become the field names. `line` is the line in the file where the record starts, so the first data row is line 2. Empty lines are skipped, and a quoted field may span several lines.
- **JSON**: the file must be an array of records. `line` is the record's 1-based position in the array.

## Examples

The `examples` folder has made-up data for trying the tool:

```sh
node src/cli.ts examples/customers.csv --schema examples/customer-schema.ts
node src/cli.ts examples/orders.json --schema examples/order-schema.ts
```

`customers.csv` is fully valid. `orders.json` has three broken orders.

## Limitations

- The schema file is executed as code. Only point `--schema` at files you trust.
- The whole input file is read into memory. There is no streaming, so very large files need enough RAM.
- Every CSV value is a string. Use `z.coerce` (for example `z.coerce.number()`) for numbers, booleans and dates.
- For JSON, `line` is the position in the array, not the line in the text file.
- TypeScript schema files only support erasable syntax (no `enum` or `namespace`), and Node does not strip types from files inside `node_modules`. A `.js` or `.mjs` schema file works too.
- Only `.csv` and `.json` extensions are recognized, and the CSV delimiter is always a comma.

## Development

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

## License

[MIT](LICENSE)
