import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/** site.config.ts: what the page holds and how it is labelled. */
export interface SiteConfig {
  /** <title>, escaped. */
  title: string;
  /** <meta name="description">; left out, the tag in index.html is left as it is. */
  description?: string;
  /** <link rel="icon"> href, a file in public/; left out, the tag is left as it is. */
  favicon?: string;
  /** Class on <html>, also the CSS prefix (html.<theme>). */
  theme: string;
  /** The sections on the page, in order: src/sections/<name>.html. A name may repeat. */
  stitches: string[];
}

/** Returns the HTML of src/sections/<name>.html or src/components/<name>.html, or null when missing. */
export type Reader = (name: string) => string | null;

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
function closing(html: string, name: string, from: number): RegExpExecArray | null {
  const re = new RegExp(String.raw`<x-${name}${ATTRS}(\/?)>|<\/x-${name}>`, 'g');
  re.lastIndex = from;
  for (let depth = 1, t: RegExpExecArray | null; (t = re.exec(html));) {
    if (t[0][1] === '/') { if (--depth === 0) return t; }
    else if (!t[2]) depth++;
  }
  return null;
}
export function expandComponents(html: string, readComponent: Reader, ids = new Map<string, number>()): string {
  for (let i = 0; i < 200; i++) {
    const m = html.match(OPEN);
    if (!m) {
      const left = html.match(/<x-[\w-]+/);
      if (left) throw new Error(`Component ${left[0]}> is not closed: end it with /> or </${left[0].slice(1)}>`);
      return html;
    }
    const [open, name, attrs = '', selfClosing] = m as RegExpMatchArray & [string, string, string?, string?];
    const index = m.index!;
    const end = selfClosing ? null : closing(html, name, index + open.length);
    if (!selfClosing && !end) throw new Error(`Component <x-${name}> is not closed: end it with /> or </x-${name}>`);
    const whole = end ? html.slice(index, end.index + end[0].length) : open;
    const slot = end ? html.slice(index + open.length, end.index) : '';
    const tpl = readComponent(name);
    if (tpl === null) throw new Error(`Component "${name}" not found: src/components/${name}.html`);
    // a component's own comments are usage notes: drop them so their examples are not expanded
    // (a comment alone on its lines goes with those lines, so dist/ has no blank gaps)
    const body = tpl.replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*\r?\n|<!--[\s\S]*?-->/gm, '').trim();
    const named = new Set([...body.matchAll(/\{\{\s*([\w-]+)\s*\}\}/g)].map((t) => t[1]!));
    // slot lines keep their own indentation from the section; drop it, the component's indentation is added below
    const lines = slot.trim().split('\n');
    const pad = Math.min(...lines.slice(1).filter((l) => l.trim()).map((l) => l.match(/^\s*/)![0].length));
    const props: Record<string, string> = { slot: lines.map((l, j) => (j && Number.isFinite(pad) ? l.slice(pad) : l)).join('\n') };
    const rest: string[] = [];
    for (const [raw, k, dq, sq, bare] of attrs.matchAll(new RegExp(ATTR, 'g')) as IterableIterator<[string, string, string?, string?, string?]>) {
      props[k] = dq ?? (sq !== undefined ? sq.replaceAll('"', '&quot;') : bare ?? k);
      if (!named.has(k)) rest.push(raw);
    }
    props.attrs = rest.join(' ');
    if (named.has('id') && props.id === undefined) { // label for= and aria-* links stay unique when the tag is repeated
      ids.set(name, (ids.get(name) ?? 0) + 1);
      props.id = `x-${name}-${ids.get(name)}`;
    }
    const out = body.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, k: string, at: number) => {
      const lineIndent = body.slice(body.lastIndexOf('\n', at) + 1, at).match(/^\s*/)![0];
      return (props[k] ?? '').replaceAll('\n', '\n' + lineIndent); // multi-line values line up under the placeholder's line
    });
    const indent = html.slice(html.lastIndexOf('\n', index) + 1, index).match(/^\s*/)![0]; // keep output readable
    html = html.slice(0, index) + out.replaceAll('\n', '\n' + indent) + html.slice(index + whole.length);
  }
  throw new Error('Components nest more than 200 deep: does a component include itself?');
}

export function stitchSections(html: string, config: SiteConfig, readSection: Reader, readComponent: Reader = () => null): string {
  if (!html.includes(MARKER)) throw new Error(`index.html is missing the ${MARKER} marker`);
  if (!Array.isArray(config.stitches)) throw new Error('site.config.ts needs stitches: [...], the sections to put on the page, in order');
  const ids = new Map<string, number>(); // one counter per page, so generated ids never repeat
  const body = config.stitches.map((name) => {
    if (!/^[\w-]+$/.test(name)) throw new Error(`Invalid section name "${name}" (use letters, digits, - and _)`);
    const src = readSection(name);
    if (src === null) throw new Error(`Section "${name}" not found: src/sections/${name}.html`);
    // {{uid}} is unique per section instance (form-1, form-2), so a section listed twice keeps its ids apart
    ids.set(`section:${name}`, (ids.get(`section:${name}`) ?? 0) + 1);
    const uid = `${name}-${ids.get(`section:${name}`)}`;
    return expandComponents(src.replace(/\{\{\s*uid\s*\}\}/g, uid), readComponent, ids);
  }).join('\n');
  const esc = (v: string) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // only touch a tag when the config sets its key; a missing tag then fails loudly
  const setTag = (out: string, key: 'favicon' | 'description', re: RegExp, make: (v: string) => string, what: string) => {
    const value = config[key];
    if (value === undefined) return out;
    if (!re.test(out)) throw new Error(`index.html is missing the ${what} tag needed for "${key}"`);
    return out.replace(re, () => make(esc(value)));
  };
  html = setTag(html, 'favicon', /<link rel="icon"[^>]*>/, (v) => `<link rel="icon" href="${v}">`, '<link rel="icon">');
  html = setTag(html, 'description', /<meta name="description"[^>]*>/, (v) => `<meta name="description" content="${v}">`, '<meta name="description">');
  return html
    .replace(MARKER, () => body)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${config.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title>`)
    .replace(/<html([^>]*?)(\sclass="[^"]*")?(\s*)>/, (_, attrs: string, _cls: string | undefined, sp: string) => `<html${attrs} class="${config.theme}"${sp}>`);
}

/**
 * The Vite plugin: stitches the sections into index.html and expands components, in dev and build,
 * and reloads the page when a section or component file changes. Pass absolute folders when the
 * config's root is not the current folder (example/vite.config.ts does).
 */
export default function sectionsPlugin(config: SiteConfig, dir = 'src/sections', componentsDir = 'src/components'): Plugin {
  const abs = path.resolve(dir);
  const absComponents = path.resolve(componentsDir);
  const reader = (base: string): Reader => (name) => {
    const file = path.join(base, `${name}.html`);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  };
  return {
    name: 'sections',
    transformIndexHtml: (html: string) => stitchSections(html, config, reader(abs), reader(absComponents)),
    configureServer(server) {
      server.watcher.add([abs, absComponents]);
      const watched = (f: string) => f.startsWith(abs) || f.startsWith(absComponents);
      const reload = (f: string) => watched(f) && f.endsWith('.html') && server.ws.send({ type: 'full-reload' });
      for (const ev of ['change', 'add', 'unlink']) server.watcher.on(ev, reload);
    },
  };
}
