# MyTodoApp

MyTodoApp is an offline-first productivity app built with Expo + React Native.

## Product Positioning

MyTodoApp helps users turn daily chaos into an actionable plan with:
- smart task prioritization (risk score)
- focus execution (pomodoro + focus minute tracking)
- meeting note to task extraction
- reminder scheduling with local notifications

## Core Features

- task CRUD with archive and restore
- category and priority system
- due date and reminder date support
- automatic local reminder scheduling/canceling
- pomodoro timer connected to selected focus task
- AI-style risk score and auto-schedule suggestions
- TR/EN language support
- light/dark/system theme
- productivity stats dashboard
- accessibility-enhanced controls (labels, roles, selected/disabled states, touch targets)

## Tech Stack

- Expo SDK 54
- React Native 0.81
- Expo Router
- Zustand + AsyncStorage persistence
- Expo Notifications
- TypeScript

## Local Development

```bash
npm install
npm run start
```

Useful commands:

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e:flows
npm run doctor
npm run handoff:verify
npm run handoff:preflight
```

Machine migration guide:
- `docs/DEVELOPER_HANDOFF.md`

## Analytics and Funnel Tracking

The app now tracks product funnel events locally (AsyncStorage buffer), including:
- screen views
- task create/complete/reopen/archive/delete
- meeting extraction flow
- focus task selection
- pomodoro start/stop/session-logged
- notification permission and reminder scheduling events

Implementation files:
- `utils/analytics.ts`
- `hooks/use-screen-tracking.ts`
- `app/(tabs)/explore.tsx` (live funnel + recent event debug panel)

## Reminder Engine

Reminder flow includes:
- notification presentation setup
- permission request flow
- Android notification channel setup
- automatic schedule/cancel sync based on task `reminderAt`

Implementation files:
- `utils/notifications.ts`
- `hooks/use-reminder-scheduler.ts`
- `app/_layout.tsx` (global scheduler hookup)

## Tests

A lightweight regression test suite is included and runnable with:

```bash
npm run test
```

Current tests cover:
- task filtering and sorting selectors
- meeting note parsing
- risk scoring logic
- auto-schedule logic

Test file:
- `tests/run-tests.ts`

## E2E Tests

Maestro flow-based E2E smoke suite is included.

Validate flow integrity:

```bash
npm run test:e2e:flows
```

Detailed setup and run guide:
- `docs/E2E_TESTING.md`

## Architecture Notes

Home screen architecture is being progressively modularized:
- reusable filter UI moved to `components/tasks/`
- date parsing/formatting moved to `utils/taskDateInput.ts`
- screen tracking and reminder scheduling separated into dedicated hooks

## Google Play Readiness

Release checklist:
- `docs/GOOGLE_PLAY_RELEASE_CHECKLIST.md`

Key next metrics to optimize:
- D1 retention
- D7 retention
- task completion rate
- weekly active users
