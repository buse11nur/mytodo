const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const projectRoot = process.cwd();
const envPath = path.join(projectRoot, '.env');
const envExamplePath = path.join(projectRoot, '.env.example');
const lockPath = path.join(projectRoot, 'package-lock.json');

const checks = [];

const pass = (title, detail) => checks.push({ status: 'PASS', title, detail });
const warn = (title, detail) => checks.push({ status: 'WARN', title, detail });
const fail = (title, detail) => checks.push({ status: 'FAIL', title, detail });

const nodeMajor = Number(process.versions.node.split('.')[0] || '0');
if (nodeMajor === 20) {
  pass('Node version', `Node ${process.versions.node} is compatible.`);
} else if (nodeMajor > 20) {
  warn('Node version', `Node ${process.versions.node} detected. Recommended: Node 20.x to match CI.`);
} else {
  fail('Node version', `Node ${process.versions.node} detected. Please install Node 20.x.`);
}

if (fs.existsSync(lockPath)) {
  pass('Lockfile', 'package-lock.json exists (npm ci reproducible install enabled).');
} else {
  fail('Lockfile', 'package-lock.json is missing.');
}

if (fs.existsSync(envExamplePath)) {
  pass('.env.example', '.env.example exists.');
} else {
  fail('.env.example', '.env.example is missing.');
}

if (fs.existsSync(envPath)) {
  pass('.env', '.env exists on this machine.');
} else {
  warn('.env', '.env not found. Copy `.env.example` to `.env` and fill values.');
}

const tryCommand = (title, command, okLabel) => {
  try {
    const output = execSync(command, {
      cwd: projectRoot,
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf8',
      timeout: 20000,
    }).trim();
    pass(title, `${okLabel}${output ? ` (${output})` : ''}`);
  } catch (error) {
    const stderr = String(error?.stderr || '').trim();
    const stdout = String(error?.stdout || '').trim();
    const rawMessage = stderr || stdout || String(error?.message || 'Command failed.');
    const message =
      rawMessage.includes('spawnSync') && rawMessage.includes('EPERM')
        ? 'Command execution was blocked in the current environment. Run this command directly in your local terminal.'
        : rawMessage;
    warn(title, message);
  }
};

tryCommand('Expo session', 'npx expo whoami', 'Expo account is active');
tryCommand('EAS session', 'npx eas-cli whoami --non-interactive', 'EAS account is active');

for (const check of checks) {
  const symbol = check.status === 'PASS' ? '[PASS]' : check.status === 'WARN' ? '[WARN]' : '[FAIL]';
  console.log(`${symbol} ${check.title}: ${check.detail}`);
}

const hasFail = checks.some((check) => check.status === 'FAIL');
if (hasFail) {
  process.exit(1);
}
