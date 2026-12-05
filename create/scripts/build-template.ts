import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface TemplateOptions {
  exampleDir: string;
  overridesDir: string;
  outDir: string;
  version: string;
}

/** Generates the scaffold template: the example page, with the files in overridesDir laid over it. */
export function buildTemplate({ exampleDir, overridesDir, outDir, version }: TemplateOptions): void {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.cpSync(exampleDir, outDir, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(exampleDir, src);
      return rel !== 'dist' && rel !== 'vite.config.ts';
    },
  });
  fs.cpSync(overridesDir, outDir, { recursive: true });

  const configFile = path.join(outDir, 'site.config.ts');
  const config = fs.readFileSync(configFile, 'utf8');
  if (!config.includes('../vite/sections-plugin.ts')) {
    throw new Error('site.config.ts: expected import from ../vite/sections-plugin.ts');
  }
  fs.writeFileSync(configFile, config.replace('../vite/sections-plugin.ts', 'knit-and-stitches/vite'));

  const pkgFile = path.join(outDir, 'package.json');
  fs.writeFileSync(pkgFile, fs.readFileSync(pkgFile, 'utf8').replaceAll('__VERSION__', version));
}

if (import.meta.main) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  buildTemplate({
    exampleDir: path.join(root, 'example'),
    overridesDir: path.join(root, 'create/template-files'),
    outDir: path.join(root, 'create/template'),
    version,
  });
}
