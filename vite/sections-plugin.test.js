import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stitchSections } from './sections-plugin.js';

const shell = '<html lang="en" class="old"><head><title>Vite App</title></head><body><!-- sections --></body></html>';
const files = { hero: '<section data-section="hero">H</section>', footer: '<footer data-section="footer">F</footer>' };
const read = (n) => files[n] ?? null;
const cfg = (stitches) => ({ title: 'Site', theme: 'theme-x', stitches });

test('stitches sections in config order', () => {
  const out = stitchSections(shell, cfg(['footer', 'hero']), read);
  assert.ok(out.indexOf('>F<') < out.indexOf('>H<'));
  assert.ok(!out.includes('<!-- sections -->'));
});
test('sets title and theme class', () => {
  const out = stitchSections(shell, cfg([]), read);
  assert.match(out, /<title>Site<\/title>/);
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

import { expandComponents } from './sections-plugin.js';
const comps = {
  btn: '<button class="btn {{class}}">{{slot}}</button>',
  pass: '<button class="{{class}}" {{attrs}}>{{slot}}</button>',
  input: '<input name="{{name}}" {{required}}>',
  card: '<div class="card">{{slot}}</div>',
  loop: '<x-loop />',
  doc: '<!-- usage: <x-doc /> {{x}} --><p>{{x}}</p>',
};
const rc = (n) => comps[n] ?? null;
test('expands props, bare attributes and slot; missing props are empty', () => {
  assert.equal(expandComponents('<x-btn class="w-full">Go</x-btn>', rc), '<button class="btn w-full">Go</button>');
  assert.equal(expandComponents('<x-btn>Go</x-btn>', rc), '<button class="btn ">Go</button>');
  assert.equal(expandComponents('<x-input name="email" required />', rc), '<input name="email" required>');
});
test('expands nested components and keeps Alpine attributes in slots', () => {
  const out = expandComponents('<x-card><x-btn @click="open = true">Hi</x-btn> <x-input name="a" /></x-card>', rc);
  assert.equal(out, '<div class="card"><button class="btn ">Hi</button> <input name="a" ></div>');
});
test('component errors name the problem', () => {
  assert.throws(() => expandComponents('<x-nope />', rc), /src\/components\/nope\.html/);
  assert.throws(() => expandComponents('<x-btn>open', rc), /not closed/);
  assert.throws(() => expandComponents('<x-loop />', rc), /include itself/);
});
test('sections expand their components', () => {
  const out = stitchSections(shell, cfg(['s']), (n) => (n === 's' ? '<x-btn>Go</x-btn>' : null), rc);
  assert.match(out, /<button class="btn ">Go<\/button>/);
});
test('component comments are dropped, not expanded', () => {
  assert.equal(expandComponents('<x-doc x="1" />', rc), '<p>1</p>');
});
test('multi-line components keep the tag indentation', () => {
  assert.equal(expandComponents('  <x-ml />', (n) => '<div>\n  <p></p>\n</div>'), '  <div>\n    <p></p>\n  </div>');
});
test('single-quoted and unquoted attribute values work', () => {
  assert.equal(expandComponents(`<x-input name='a"b' />`, rc), '<input name="a&quot;b" >');
  assert.equal(expandComponents('<x-input name=email required/>', rc), '<input name="email" required>');
  assert.equal(expandComponents('<x-input name=/a/b />', rc), '<input name="/a/b" >');
});
test('{{attrs}} passes through attributes the component does not name', () => {
  const out = expandComponents(`<x-pass class="x" @click="open = true" x-on:keyup.enter='go("a")' data-id=3 disabled>Hi</x-pass>`, rc);
  assert.equal(out, `<button class="x" @click="open = true" x-on:keyup.enter='go("a")' data-id=3 disabled>Hi</button>`);
});
test('slot content is not indented twice', () => {
  const out = expandComponents('  <x-card>\n    <p>a</p>\n    <p>b</p>\n  </x-card>', (n) => '<div>\n  {{slot}}\n</div>');
  assert.equal(out, '  <div>\n    <p>a</p>\n    <p>b</p>\n  </div>');
});
test('missing stitches list throws', () => {
  assert.throws(() => stitchSections(shell, { title: 'Site', theme: 'theme-x' }, read), /stitches: \[\.\.\.\]/);
});
