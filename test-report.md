# Test Report: Event Ticket Booking System

## Scope

The repository contains 35 test cases across the backend integration tests and frontend component tests:

| Test file | Test cases |
|---|---:|
| `backend/tests/auth.test.ts` | 10 |
| `backend/tests/events.test.ts` | 10 |
| `backend/tests/bookings.test.ts` | 10 |
| `frontend/src/tests/components.test.tsx` | 5 |
| **Total** | **35** |

## Existing backend coverage summary

The supplied project archive contains `backend/coverage/coverage-summary.json`. Its aggregate figures are:

| Metric | Covered | Total | Coverage |
|---|---:|---:|---:|
| Statements | 855 | 918 | 93.13% |
| Lines | 855 | 918 | 93.13% |
| Functions | 87 | 88 | 98.86% |
| Branches | 202 | 239 | 84.51% |

These values are transcribed from the coverage summary included in the supplied archive. The summary contains Windows source paths and is an existing report, not evidence of a fresh run in this environment.

## Verification attempted while preparing this submission

Command:

```bash
npm test
```

Result: the test command could not start in the current Linux environment because the installed `vitest` executable returned `Permission denied`. Therefore, no fresh passing test result is claimed here.

## Re-running locally

From the repository root, install dependencies and run:

```bash
npm install --prefix backend
npm install --prefix frontend
npm test
npm run build
npm --prefix backend run test:coverage
```

If installation reports platform-specific optional dependency errors, remove the affected `node_modules` directory and reinstall on the target operating system using the corresponding lockfile. Do not copy `node_modules` from another operating system.

Save the fresh terminal output and regenerated coverage report with the submission. Replace the historical coverage figures above if the fresh run produces different results.
