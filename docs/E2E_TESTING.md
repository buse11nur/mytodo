# E2E Testing (Maestro)

This project includes a baseline mobile E2E suite with 3 smoke scenarios using Maestro.

## Included Scenarios

1. `01_create_and_complete_task.yaml`
2. `02_navigation_smoke.yaml`
3. `03_archive_and_restore_task.yaml`

Flow location:
- `e2e/maestro/flows/`

## Pre-check (CI-safe)

Validate that required E2E flows exist and follow minimum structure:

```bash
npm run test:e2e:flows
```

## Run Locally with Maestro CLI

Install Maestro CLI on your machine first, then run:

```bash
maestro --config e2e/maestro/config.yaml test e2e/maestro/flows -e APP_ID=com.buseaktolon.mytodoapp
```

Run a single flow:

```bash
maestro test e2e/maestro/flows/01_create_and_complete_task.yaml -e APP_ID=com.buseaktolon.mytodoapp
```

## Notes

- Flows target stable `testID` selectors (`id`) and are resilient to localization changes.
- In development builds, ensure your app is installed and launchable on the connected simulator/device.
- For CI device farms, keep `APP_ID` as an external parameter.
