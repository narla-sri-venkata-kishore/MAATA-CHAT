import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const tsxCli = fileURLToPath(new URL('../node_modules/tsx/dist/cli.mjs', import.meta.url));
const processHandle = spawn(process.execPath, [tsxCli, 'watch', 'src/index.ts'], {
  cwd: fileURLToPath(new URL('.', import.meta.url)),
  env: { ...process.env, PORT: '3000' },
  stdio: 'inherit',
});

processHandle.on('exit', (code) => process.exit(code ?? 0));
processHandle.on('error', (error) => {
  console.error('Could not start the API development process:', error.message);
  process.exit(1);
});
