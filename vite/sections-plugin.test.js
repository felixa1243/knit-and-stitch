import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stitchSections } from './sections-plugin.js';

const shell = '<html lang="en" class="old"><head><title>Vite App</title></head><body><!-- sections --></body></html>';
const files = { hero: '<section data-section="hero">H</section>', footer: '<footer data-section="footer">F</footer>' };
const read = (n) => files[n] ?? null;
const cfg = (sections) => ({ title: 'Brand', theme: 'theme-x', sections });

test('stitches sections in config order', () => {
  const out = stitchSections(shell, cfg(['footer', 'hero']), read);
  assert.ok(out.indexOf('>F<') < out.indexOf('>H<'));
  assert.ok(!out.includes('<!-- sections -->'));
});
test('sets title and theme class', () => {
  const out = stitchSections(shell, cfg([]), read);
  assert.match(out, /<title>Brand<\/title>/);
  assert.match(out, /<html lang="en" class="theme-x">/);
});
test('duplicate section renders twice', () => {
  assert.equal(stitchSections(shell, cfg(['hero', 'hero']), read).split('>H<').length - 1, 2);
});
test('empty sections list builds', () => {
  assert.match(stitchSections(shell, cfg([]), read), /<body>\s*<\/body>/);
});
test('missing section throws with its path', () => {
  assert.throws(() => stitchSections(shell, cfg(['nope']), read), /src\/sections\/nope\.html/);
});
test('missing marker throws', () => {
  assert.throws(() => stitchSections('<html><body></body></html>', cfg([]), read), /<!-- sections -->/);
});
test('rejects section names that escape the directory', () => {
  assert.throws(() => stitchSections(shell, cfg(['../secret']), read), /Invalid section name/);
});
test('escapes the title', () => {
  const out = stitchSections(shell, { ...cfg([]), title: 'Q&A <b>' }, read);
  assert.match(out, /<title>Q&amp;A &lt;b><\/title>/);
});

const meta = '<html class="o"><head><title>T</title><link rel="icon" href="/vite.svg"><meta name="description" content=""></head><body><!-- sections --></body></html>';
test('sets favicon and description', () => {
  const out = stitchSections(meta, { ...cfg([]), favicon: '/f.svg', description: 'Desc' }, read);
  assert.match(out, /<link rel="icon" href="\/f\.svg">/);
  assert.match(out, /<meta name="description" content="Desc">/);
});
test('escapes quotes in description', () => {
  const out = stitchSections(meta, { ...cfg([]), description: 'A "b" & <c>' }, read);
  assert.match(out, /content="A &quot;b&quot; &amp; &lt;c>"/);
});
test('missing icon or description tag throws', () => {
  assert.throws(() => stitchSections(shell, { ...cfg([]), favicon: '/f.svg' }, read), /rel="icon"/);
  assert.throws(() => stitchSections(shell, { ...cfg([]), description: 'x' }, read), /name="description"/);
});
test('configs without the new keys leave the tags alone', () => {
  assert.match(stitchSections(meta, cfg([]), read), /href="\/vite\.svg"/);
});
