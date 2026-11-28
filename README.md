# tree-sitter-sas

SAS grammar for [tree-sitter](https://tree-sitter.github.io/), used by the [SAS Language Support extension for Zed](https://github.com/rajwanur/zed-sas-lsp) and usable standalone from Rust, Node.js, or WebAssembly (`web-tree-sitter`).

## Language Coverage

- **Base SAS:** `DATA` steps, `IF/THEN/ELSE`, iterative/`WHILE`/`UNTIL` `DO` loops, `SELECT/WHEN/OTHERWISE`, `SET`/`MERGE`/`UPDATE`/`MODIFY`, variable declarations (`LENGTH`, `FORMAT`, `INFORMAT`, `LABEL`, `ATTRIB`, `RETAIN`, `ARRAY`, `KEEP`, `DROP`), `INPUT`/`PUT`, `DECLARE HASH`, name literals (`'var name'n`), missing values (`.`, `.A`–`.Z`, `._`), date/time/datetime/hex literals, formats/informats, global statements (`LIBNAME`, `FILENAME`, `OPTIONS`, `TITLE`, `FOOTNOTE`, `ODS`, `X`), and raw inline data blocks (`CARDS`/`DATALINES`/`CARDS4`/`DATALINES4` handled by the external scanner in `src/scanner.c`).
- **SAS Macro Language:** `%MACRO`/`%MEND` (positional and keyword parameters with defaults, full `DATA`/`PROC` steps nested inside macro bodies), `%LOCAL`/`%GLOBAL`/`%SYMDEL`, `%DO`/`%TO`/`%BY`/`%WHILE`/`%UNTIL`, `%IF/%THEN/%ELSE`, `%LET`, `%PUT`, `%INCLUDE`, macro calls, `&var.` and indirect `&&` references, and macro functions (`%sysfunc`, `%eval`, `%sysevalf`, `%scan`, `%substr`, `%str`, `%nrstr`, `%bquote`, etc.).
- **Procedures & SQL:** `PROC SQL` (`SELECT`, joins, subqueries, `INTO :var`, `CREATE TABLE/VIEW`, DML/DDL), `PROC FCMP`, `PROC REPORT` (with `COMPUTE` blocks), `PROC TEMPLATE`/GTL, and structured statement/option rules across 20+ procedures (`SORT`, `PRINT`, `PRINTTO`, `MEANS`, `FREQ`, `COMPARE`, `CONTENTS`, `COPY`, `CPORT`, `CIMPORT`, `DATASETS`, `APPEND`, `STANDARD`, `TRANSPOSE`, `OPTIONS`, `REG`, `GLM`, `MIXED`, `LOGISTIC`, `PHREG`, `LIFETEST`, `UNIVARIATE`, `SGPLOT`, `GPLOT`, `FORMAT`, `TABULATE`, etc.).
- **Comments & Error Recovery:** Block comments (`/* ... */`), statement comments (`* ... ;`), macro comments (`%* ... ;`), and incremental error recovery.

## Repository Layout

```
.
├── grammar.js             # Tree-sitter grammar definition
├── src/
│   ├── scanner.c          # External scanner (CARDS/DATALINES, macro boundaries)
│   ├── parser.c           # Generated parser
│   ├── grammar.json
│   └── node-types.json
├── bindings/
│   ├── node/              # Node.js native binding
│   └── rust/              # Rust crate binding
├── test/corpus/           # 267 corpus tests across 29 test suites
├── Cargo.toml
├── package.json
├── tree-sitter.json
└── LICENSE                # Apache-2.0
```

## Building and Testing

### Prerequisites

- [Bun](https://bun.sh/) or Node.js 20+ (with `tree-sitter-cli`)
- A C11 compiler (`gcc` / MinGW on Windows, `clang` / `gcc` on macOS & Linux)
- [Rust](https://www.rust-lang.org/tools/install) (optional, for the Rust crate)

### Grammar & Corpus Tests

```bash
bun install
bunx tree-sitter test       # 267/267 tests across 29 corpus files
```

On Windows with MinGW `gcc`:

```powershell
$env:CC = "gcc"
.\node_modules\.bin\tree-sitter test
```

Regenerate parser files or build a WASM binary after editing `grammar.js`:

```bash
bunx tree-sitter generate
bunx tree-sitter build --wasm
```

### Rust Binding

```bash
cargo build
```

## File Types

- `*.sas`

## License

Apache License 2.0 — see [`LICENSE`](LICENSE).
