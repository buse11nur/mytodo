# Developer Handoff (Machine Migration)

This checklist is for moving development from one machine to another safely.

## Scope

Applied items in this phase:
- 2) `.env.example` and local environment convention
- 3) lockfile-based install (`npm ci`)
- 4) verification commands (`typecheck`, `lint`, `test`)
- 5) Expo/EAS account session verification

Commit/push workflow (item 1) is intentionally left for the next phase.

## One-time Setup on New Machine

1. Install Node.js 20.x.
2. Clone the repository.
3. Copy `.env.example` to `.env`.
4. Fill `.env` values required by your environment.
5. Install dependencies with:

```bash
npm ci
```

## Verification Commands

Run full local quality gate:

```bash
npm run handoff:preflight
```

Run migration/session check:

```bash
npm run handoff:verify
```

This verifies:
- Node version compatibility
- lockfile presence
- `.env.example` and `.env` state
- Expo session (`npx expo whoami`)
- EAS session (`npx eas-cli whoami --non-interactive`)
- regression and E2E flow checks via `handoff:preflight`

## Notes

- `.env` and `.env.*` are git-ignored; `.env.example` is tracked.
- CI expects Node 20 and runs lint/typecheck/tests.
- If `handoff:verify` prints `WARN` for Expo/EAS session, run:

```bash
npx expo login
npx eas-cli login
```
