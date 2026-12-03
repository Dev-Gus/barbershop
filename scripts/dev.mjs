import { spawn } from 'node:child_process';
const children = [
  spawn(process.execPath, ['node_modules/@tailwindcss/cli/dist/index.mjs', '-i', './src/input.css', '-o', './src/output.css', '--watch=always'], { stdio: 'inherit' }),
  spawn(process.execPath, ['scripts/build-js.mjs', '--watch'], { stdio: 'inherit' }),
];

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    children.forEach((child) => child.kill());
    process.exit();
  });
}
