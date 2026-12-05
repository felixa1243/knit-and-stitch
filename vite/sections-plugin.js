import fs from 'node:fs';
import path from 'node:path';

const MARKER = '<!-- sections -->';

export function stitchSections(html, config, readSection) {
  if (!html.includes(MARKER)) throw new Error(`index.html is missing the ${MARKER} marker`);
  const body = config.sections.map((name) => {
    if (!/^[\w-]+$/.test(name)) throw new Error(`Invalid section name "${name}" (use letters, digits, - and _)`);
    const src = readSection(name);
    if (src === null) throw new Error(`Section "${name}" not found: src/sections/${name}.html`);
    return src;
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

export default function sectionsPlugin(config, dir = 'src/sections') {
  const abs = path.resolve(dir);
  const read = (name) => {
    const file = path.join(abs, `${name}.html`);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  };
  return {
    name: 'sections',
    transformIndexHtml: (html) => stitchSections(html, config, read),
    configureServer(server) {
      server.watcher.add(abs);
      const reload = (f) => f.startsWith(abs) && f.endsWith('.html') && server.ws.send({ type: 'full-reload' });
      for (const ev of ['change', 'add', 'unlink']) server.watcher.on(ev, reload);
    },
  };
}
