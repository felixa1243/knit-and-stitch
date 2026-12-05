import fs from 'node:fs';
import path from 'node:path';

export type PackageManager = 'npm' | 'yarn' | 'pnpm' | 'bun';

/** A valid npm package name for a folder name; the folder keeps the name the user typed. */
export function toPackageName(dir: string): string {
  const name = dir.toLowerCase().replace(/[^a-z0-9-._~]+/g, '-').replace(/^[._]+/, '');
  return name || 'knit-site';
}

/** The manager that launched the CLI, from npm_config_user_agent ("yarn/1.22.22 npm/? node/v24"). */
export function detectPackageManager(userAgent: string | undefined): PackageManager {
  const first = userAgent?.split(' ')[0]?.split('/')[0];
  return first === 'yarn' || first === 'pnpm' || first === 'bun' ? first : 'npm';
}

/** True when the folder is missing or holds nothing but .git. */
export function isEmptyDir(dir: string): boolean {
  return !fs.existsSync(dir) || fs.readdirSync(dir).every((f) => f === '.git');
}

export function scaffold({ templateDir, targetDir }: { templateDir: string; targetDir: string }): { name: string } {
  if (!isEmptyDir(targetDir)) throw new Error(`${targetDir} is not empty`);
  fs.cpSync(templateDir, targetDir, { recursive: true });
  // npm drops .gitignore from tarballs, so the template stores it as _gitignore
  fs.renameSync(path.join(targetDir, '_gitignore'), path.join(targetDir, '.gitignore'));
  const name = toPackageName(path.basename(path.resolve(targetDir)));
  const pkgFile = path.join(targetDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  fs.writeFileSync(pkgFile, JSON.stringify({ ...pkg, name }, null, 2) + '\n');
  return { name };
}
