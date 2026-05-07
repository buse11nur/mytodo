const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const flowDir = path.join(root, 'e2e', 'maestro', 'flows');
const requiredFlows = [
  '01_create_and_complete_task.yaml',
  '02_navigation_smoke.yaml',
  '03_archive_and_restore_task.yaml',
];

const failures = [];

const check = (condition, message) => {
  if (!condition) failures.push(message);
};

check(fs.existsSync(flowDir), `Flow directory missing: ${flowDir}`);

for (const flowName of requiredFlows) {
  const fullPath = path.join(flowDir, flowName);
  check(fs.existsSync(fullPath), `Required flow file missing: ${flowName}`);
  if (!fs.existsSync(fullPath)) continue;

  const content = fs.readFileSync(fullPath, 'utf8');
  check(/^appId:\s+.+/m.test(content), `${flowName} must define appId in config section.`);
  check(content.includes('\n---\n'), `${flowName} must include flow separator ---.`);
  check(/-\s+launchApp:/m.test(content), `${flowName} must launch the app.`);
  check(/-\s+(tapOn|assertVisible|assertNotVisible):/m.test(content), `${flowName} must include UI commands.`);
}

if (failures.length > 0) {
  console.error('E2E flow validation failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('E2E flow validation passed.');
