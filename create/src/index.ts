#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { detectPackageManager, scaffold } from './scaffold.ts';

const USAGE = `Usage: create-knit-and-stitches [dir] [--no-install]

  dir           folder to create (asked for when omitted)
  --no-install  skip installing dependencies
  -h, --help    show this help
  -v, --version show the version`;

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('-'));
const positional = args.filter((a) => !a.startsWith('-'));

if (flags.includes('--help') || flags.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}
if (flags.includes('--version') || flags.includes('-v')) {
  const pkgFile = fileURLToPath(new URL('../package.json', import.meta.url));
  console.log(JSON.parse(fs.readFileSync(pkgFile, 'utf8')).version);
  process.exit(0);
}
const unknown = flags.find((f) => f !== '--no-install');
if (unknown) {
  console.error(`Unknown option ${unknown}\n\n${USAGE}`);
  process.exit(1);
}

let dir = positional[0];
if (!dir) {
  if (process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    dir = (await rl.question('Project name: (my-site) ')).trim() || 'my-site';
    rl.close();
  } else {
    dir = 'my-site';
  }
}

const targetDir = path.resolve(dir);
try {
  scaffold({ templateDir: fileURLToPath(new URL('../template', import.meta.url)), targetDir });
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

const pm = detectPackageManager(process.env.npm_config_user_agent);
if (!flags.includes('--no-install')) {
  const r = spawnSync(pm, ['install'], { cwd: targetDir, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) {
    console.error(`Install failed; run "${pm} install" in ${dir}`);
    process.exit(1);
  }
}

console.log(`\nDone. Next:\n  cd ${dir}\n  ${pm === 'npm' ? 'npm run dev' : `${pm} dev`}`);
