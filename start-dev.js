import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.join(__dirname, 'server');
const nodemonBin = path.join(serverDir, 'node_modules', 'nodemon', 'bin', 'nodemon.js');
const viteBin = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
const isWin = process.platform === 'win32';

const COLORS = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function prefixOutput(stream, label, color, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.trim().length > 0) {
        target.write(`${color}[${label}]${COLORS.reset} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.trim().length > 0) {
      target.write(`${color}[${label}]${COLORS.reset} ${buffer}\n`);
    }
  });
}

console.log(`${COLORS.yellow}🚀 Starting KisanBazaar (Backend + Frontend) with single command...${COLORS.reset}`);

const backend = spawn(process.execPath, [nodemonBin, 'index.js'], {
  cwd: serverDir,
  stdio: ['inherit', 'pipe', 'pipe'],
});

const frontend = spawn(process.execPath, [viteBin, '--port', '5173', '--host'], {
  cwd: __dirname,
  stdio: ['inherit', 'pipe', 'pipe'],
});

prefixOutput(backend.stdout, 'BACKEND :5000', COLORS.green, process.stdout);
prefixOutput(backend.stderr, 'BACKEND ERR', COLORS.red, process.stderr);
prefixOutput(frontend.stdout, 'FRONTEND :5173', COLORS.cyan, process.stdout);
prefixOutput(frontend.stderr, 'FRONTEND ERR', COLORS.red, process.stderr);

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${COLORS.yellow}🛑 Stopping Backend & Frontend servers...${COLORS.reset}`);

  for (const child of [backend, frontend]) {
    if (!child || child.killed || child.pid == null) continue;
    if (isWin) {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(exitCode), 400);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

backend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`${COLORS.red}❌ Backend exited with code ${code}${COLORS.reset}`);
    shutdown(code ?? 1);
  }
});

frontend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`${COLORS.red}❌ Frontend exited with code ${code}${COLORS.reset}`);
    shutdown(code ?? 1);
  }
});
