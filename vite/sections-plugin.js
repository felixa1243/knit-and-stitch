import fs from 'node:fs';
import path from 'node:path';

const MARKER = '<!-- sections -->';

// <x-name a="1" flag>children</x-name> or <x-name a="1" /> -> src/components/name.html, where
// {{a}} is the attribute value (any quote style, or none), a bare attribute gives its own name (required, disabled...),
// {{slot}} is the children, {{attrs}} is every attribute the file does not name itself (@click, x-*, data-*, aria-*...),
// {{id}} left out becomes unique on the page (x-name-1, x-name-2...), and anything else not passed is empty.
// Parents expand first, then their slot.
const ATTR = String.raw`([^\s=>\/"']+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"'=<>` + '`' + String.raw`]+)))?`;
const ATTRS = String.raw`((?:\s+${ATTR.replace(/\((?!\?)/g, '(?:')})*)\s*`;
const OPEN = new RegExp(String.raw`<x-([\w-]+)${ATTRS}(\/?)>`);
// the </x-name> that closes the tag ending at `from`, counting nested <x-name> of the same name
function closing(html, name, from) {
  const re = new RegExp(String.raw`<x-${name}${ATTRS}(\/?)>|<\/x-${name}>`, 'g');
  re.lastIndex = from;
  for (let depth = 1, t; (t = re.exec(html));) {
    if (t[0][1] === '/') { if (--depth === 0) return t; }
    else if (!t[2]) depth++;
  }
  return null;
}
export function expandComponents(html, readComponent, ids = new Map()) {
  for (let i = 0; i < 200; i++) {
    const m = html.match(OPEN);
    if (!m) {
      const left = html.match(/<x-[\w-]+/);
      if (left) throw new Error(`Component ${left[0]}> is not closed: end it with /> or </${left[0].slice(1)}>`);
      return html;
    }
    const [open, name, attrs, selfClosing] = m;
    const end = selfClosing ? null : closing(html, name, m.index + open.length);
    if (!selfClosing && !end) throw new Error(`Component <x-${name}> is not closed: end it with /> or </x-${name}>`);
    const whole = end ? html.slice(m.index, end.index + end[0].length) : open;
    const slot = end ? html.slice(m.index + open.length, end.index) : '';
    const tpl = readComponent(name);
    if (tpl === null) throw new Error(`Component "${name}" not found: src/components/${name}.html`);
    // a component's own comments are usage notes: drop them so their examples are not expanded
    // (a comment alone on its lines goes with those lines, so dist/ has no blank gaps)
    const body = tpl.replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*\r?\n|<!--[\s\S]*?-->/gm, '').trim();
    const named = new Set([...body.matchAll(/\{\{\s*([\w-]+)\s*\}\}/g)].map((t) => t[1]));
    // slot lines keep their own indentation from the section; drop it, the component's indentation is added below
    const lines = slot.trim().split('\n');
    const pad = Math.min(...lines.slice(1).filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
    const props = { slot: lines.map((l, j) => (j && Number.isFinite(pad) ? l.slice(pad) : l)).join('\n') };
    const rest = [];
    for (const [raw, k, dq, sq, bare] of attrs.matchAll(new RegExp(ATTR, 'g'))) {
      props[k] = dq ?? (sq !== undefined ? sq.replaceAll('"', '&quot;') : bare ?? k);
      if (!named.has(k)) rest.push(raw);
    }
    props.attrs = rest.join(' ');
    if (named.has('id') && props.id === undefined) { // label for= and aria-* links stay unique when the tag is repeated
      ids.set(name, (ids.get(name) ?? 0) + 1);
      props.id = `x-${name}-${ids.get(name)}`;
    }
    const out = body.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, k, at) => {
      const lineIndent = body.slice(body.lastIndexOf('\n', at) + 1, at).match(/^\s*/)[0];
      return (props[k] ?? '').replaceAll('\n', '\n' + lineIndent); // multi-line values line up under the placeholder's line
    });
    const indent = html.slice(html.lastIndexOf('\n', m.index) + 1, m.index).match(/^\s*/)[0]; // keep output readable
    html = html.slice(0, m.index) + out.replaceAll('\n', '\n' + indent) + html.slice(m.index + whole.length);
  }
  throw new Error('Components nest more than 200 deep: does a component include itself?');
}

export function stitchSections(html, config, readSection, readComponent = () => null) {
  if (!html.includes(MARKER)) throw new Error(`index.html is missing the ${MARKER} marker`);
  if (!Array.isArray(config.stitches)) throw new Error('site.config.js needs stitches: [...], the sections to put on the page, in order');
  const ids = new Map(); // one counter per page, so generated ids never repeat
  const body = config.stitches.map((name) => {
    if (!/^[\w-]+$/.test(name)) throw new Error(`Invalid section name "${name}" (use letters, digits, - and _)`);
    const src = readSection(name);
    if (src === null) throw new Error(`Section "${name}" not found: src/sections/${name}.html`);
    // {{uid}} is unique per section instance (form-1, form-2), so a section listed twice keeps its ids apart
    ids.set(`section:${name}`, (ids.get(`section:${name}`) ?? 0) + 1);
    const uid = `${name}-${ids.get(`section:${name}`)}`;
    return expandComponents(src.replace(/\{\{\s*uid\s*\}\}/g, uid), readComponent, ids);
  }).join('\n');
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // only touch a tag when the config sets its key; a missing tag then fails loudly
  const setTag = (out, key, re, make, what) => {
    if (config[key] === undefined) return out;
    if (!re.test(out)) throw new Error(`index.html is missing the ${what} tag needed for "${key}"`);
    return out.replace(re, () => make(esc(config[key])));
  };
  html = setTag(html, 'favicon', /<link rel="icon"[^>]*>/, (v) => `<link rel="icon" href="${v}">`, '<link rel="icon">');
  html = setTag(html, 'description', /<meta name="description"[^>]*>/, (v) => `<meta name="description" content="${v}">`, '<meta name="description">');
  return html
    .replace(MARKER, () => body)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${config.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title>`)
    .replace(/<html([^>]*?)(\sclass="[^"]*")?(\s*)>/, (_, attrs, _cls, sp) => `<html${attrs} class="${config.theme}"${sp}>`);
}

export default function sectionsPlugin(config, dir = 'src/sections', componentsDir = 'src/components') {
  const abs = path.resolve(dir);
  const absComponents = path.resolve(componentsDir);
  const reader = (base) => (name) => {
    const file = path.join(base, `${name}.html`);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  };
  return {
    name: 'sections',
    transformIndexHtml: (html) => stitchSections(html, config, reader(abs), reader(absComponents)),
    configureServer(server) {
      server.watcher.add([abs, absComponents]);
      const watched = (f) => f.startsWith(abs) || f.startsWith(absComponents);
      const reload = (f) => watched(f) && f.endsWith('.html') && server.ws.send({ type: 'full-reload' });
      for (const ev of ['change', 'add', 'unlink']) server.watcher.on(ev, reload);
    },
  };
}
