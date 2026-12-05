import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { detectPackageManager, scaffold, toPackageName } from './scaffold.ts';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'scaffold-'));

function fakeTemplate() {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'knit-site' }));
  fs.writeFileSync(path.join(dir, '_gitignore'), 'node_modules\n');
  fs.writeFileSync(path.join(dir, 'index.html'), '<html></html>');
  return dir;
}

test('derives a valid package name', () => {
  assert.equal(toPackageName('My Site'), 'my-site');
  assert.equal(toPackageName('_draft'), 'draft');
  assert.equal(toPackageName(''), 'knit-site');
});

test('detects the package manager', () => {
  assert.equal(detectPackageManager('yarn/1.22.22 npm/? node/v24'), 'yarn');
  assert.equal(detectPackageManager('pnpm/9.0.0 npm/? node/v24'), 'pnpm');
  assert.equal(detectPackageManager(undefined), 'npm');
});

test('refuses a non-empty directory', () => {
  const target = tmp();
  fs.writeFileSync(path.join(target, 'a.txt'), 'keep');
  assert.throws(() => scaffold({ templateDir: fakeTemplate(), targetDir: target }), /not empty/);
  assert.equal(fs.readFileSync(path.join(target, 'a.txt'), 'utf8'), 'keep');
  assert.ok(!fs.existsSync(path.join(target, 'package.json')));
});

test('allows a directory holding only .git', () => {
  const target = tmp();
  fs.mkdirSync(path.join(target, '.git'));
  scaffold({ templateDir: fakeTemplate(), targetDir: target });
  assert.ok(fs.existsSync(path.join(target, 'index.html')));
  assert.ok(fs.existsSync(path.join(target, '.git')));
});

test('writes .gitignore and the package name', () => {
  const target = path.join(tmp(), 'My Site');
  scaffold({ templateDir: fakeTemplate(), targetDir: target });
  assert.ok(fs.existsSync(path.join(target, '.gitignore')));
  assert.ok(!fs.existsSync(path.join(target, '_gitignore')));
  assert.equal(JSON.parse(fs.readFileSync(path.join(target, 'package.json'), 'utf8')).name, 'my-site');
});
