import assert from 'node:assert/strict';
import fs from 'node:fs';
const plugin = await import('knit-and-stitches/vite');
assert.equal(typeof plugin.default, 'function');
assert.equal(plugin.default({ title: 't', theme: 'x', stitches: [] }).name, 'sections');
assert.ok(fs.existsSync(new URL('../dist/vite/sections-plugin.d.ts', import.meta.url)));
assert.ok(fs.existsSync(new URL('../dist/index.d.ts', import.meta.url)));
assert.ok(fs.existsSync(new URL('../dist/knit.iife.js', import.meta.url)));
console.log('exports ok');
