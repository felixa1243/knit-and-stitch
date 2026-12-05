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
