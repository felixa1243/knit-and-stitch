import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildTemplate } from './build-template.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));
const exampleDir = path.join(root, 'example');
const overridesDir = path.join(root, 'create/template-files');

function build(example = exampleDir) {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tpl-'));
  buildTemplate({ exampleDir: example, overridesDir, outDir, version: '9.9.9' });
  return { outDir, read: (f: string) => fs.readFileSync(path.join(outDir, f), 'utf8'), has: (f: string) => fs.existsSync(path.join(outDir, f)) };
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

test('copies the example page', () => {
  const t = build();
  for (const f of ['index.html', 'site.config.ts', 'public/favicon.svg', 'src/main.ts', 'src/threadball.ts',
    'src/sections/shop.html', 'src/components/cart.ts', 'src/style.css']) assert.ok(t.has(f), f);
  assert.ok(!t.has('dist'));
});

test('applies overrides', () => {
  const t = build();
  assert.equal(t.read('vite.config.ts'), fs.readFileSync(path.join(overridesDir, 'vite.config.ts'), 'utf8'));
  assert.ok(t.has('_gitignore'));
  assert.ok(!t.has('.gitignore'));
});

test('pins the library version', () => {
  assert.equal(JSON.parse(build().read('package.json')).dependencies['knit-and-stitches'], '^9.9.9');
});

test('template has no repo-relative imports', () => {
  const t = build();
  for (const f of walk(t.outDir).filter((f) => /\.(ts|html)$/.test(f)))
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /\.\.\/(src|vite)\//, f);
  assert.match(t.read('site.config.ts'), /from 'knit-and-stitches\/vite'/);
});

test('fails loudly when site.config import moved', () => {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'ex-'));
  fs.cpSync(exampleDir, copy, { recursive: true });
  fs.writeFileSync(path.join(copy, 'site.config.ts'), "export default {};\n");
  assert.throws(() => build(copy), /site\.config\.ts/);
});
