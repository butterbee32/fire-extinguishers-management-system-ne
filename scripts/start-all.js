/**
 * FEMS - Spawns all backend microservices in parallel.
 */

const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const services = [
  'auth-service',
  'user-service',
  'extinguisher-service',
  'inspection-service',
  'reporting-service',
  'notification-service',
];

const children = [];

for (const name of services) {
  const cwd = path.join(root, 'services', name);
  const child = spawn('node', ['src/index.js'], {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  children.push(child);
  console.log(`Started ${name}`);
}

function shutdown() {
  children.forEach((c) => c.kill());
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('\nAll services starting. Press Ctrl+C to stop.\n');
