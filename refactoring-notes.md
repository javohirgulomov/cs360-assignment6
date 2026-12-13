# Assignment 6 - Refactoring Notes

## Baseline

Starter checks on branch `main` before refactoring:

- `npm run lint`: 0 errors, 9 warnings (`evidence/before-lint.txt`)
  - `src/format.js:9:68` - `No magic number: 3600000`
  - `src/report.js:28:8` - `max-lines-per-function` (81 lines, max 40)
  - `src/report.js:28:8` - `max-statements` (44 statements, max 18)
  - `src/report.js:28:8` - `complexity` (17, max 6)
  - `src/report.js:68:23` - `No magic number: 72`
  - `src/report.js:70:51` - `No magic number: 24`
  - `src/report.js:79:36` - `No magic number: 3`
  - `src/week.js:13:40` - `No magic number: 3600000`
  - `src/week.js:13:51` - `No magic number: 24`
- `npm test`: 4/4 tests passing (`evidence/before-test.txt`)
- `npm start`: baseline CLI report saved in `evidence/before-cli.txt`

## Refactors

### RF-01: Duplicated date logic
- **Where:** `src/format.js` lines 1-10 (`hoursSince`) and `src/week.js` lines 6-13 (`isOverdueFor`).
- **Smell:** Both functions parse `createdAt` and `nowText` with `new Date(...)`, check `Number.isNaN(...)`, and divide the time difference by `3600000` to get hours.
- **Change:** Updated `isOverdueFor` in `src/week.js` to call `hoursSince(createdAt, nowText)` from `src/format.js`.
- **Benefit:** Date parsing and invalid-date checks live in one function instead of two.

### RF-02: Long and complex function
- **Where:** `src/report.js` lines 28-118 (`buildMaintenanceReport`).
- **Smell:** One 81-line function (44 statements, complexity 17) handles validation, counting, priority calculation, sorting, and string formatting together.
- **Change:** Split `buildMaintenanceReport` into small helpers for priority/entry building (`determinePriority`, `buildEntry`), counting (`countRequests`), sorting (`compareEntries`, `sortEntries`), and formatting (`formatSummary`, `formatEntry`, `formatReport`). Replaced the long `if/else if` status chain with a `byStatus` object lookup.
- **Benefit:** Every function now stays within the ESLint limits (max 40 lines, 18 statements, complexity 6) and each step can be read or changed on its own.

### RF-03: Hard-coded policy values
- **Where:** `src/format.js` line 9 (`3600000`), `src/week.js` lines 2 and 13 (`"done"`, `3600000`, `24`), and `src/report.js` lines 4-26, 66-79, and 96-104 (`statusRank`, `statusLabel` strings, thresholds `72` and `24`, priority labels/ranks `3/2/1`, and report title).
- **Smell:** Business thresholds, ranks, and display labels are scattered as literals across three files.
- **Change:** Moved all constants, thresholds, ranks, and labels into `src/policy.js` and imported them where needed. Simplified `statusLabel` to look up `STATUS_LABELS`.
- **Benefit:** Removes all `no-magic-numbers` lint warnings and keeps policy rules in a single file.

### RF-04: Unclear names and dense branching
- **Where:** `src/report.js` lines 12 (`st`), 33 (`d`), 34 (`n`), 65-74 (`x` and nested `if/else if`), and 79 (nested ternary for `priorityRank`).
- **Smell:** Single-letter names (`d`, `n`, `x`, `st`) hide what the values represent, and priority rules are buried in nested conditionals.
- **Change:** Renamed variables to `entries`, `totalCount`, `priority`, `status`, `request`, and `entry`. Extracted `isHighPriority` and `isMediumPriority` predicates and used `PRIORITY_RANK[priority]`.
- **Benefit:** Makes priority rules and variable roles clear without having to trace the whole function.

## Verification

- `npm run lint`: 0 errors, 0 warnings (`evidence/after-lint.txt`).
- `npm test`: 7/7 tests pass (`evidence/after-test.txt`).
- `npm start`: output matches `evidence/before-cli.txt` identically (`evidence/after-cli.txt`).
