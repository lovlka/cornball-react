import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

/** Not needed to play: source maps, and the picture for links to the site. */
const LEFT_OUT = /\.map$|^share\.png$|^sw\.js$/;

/**
 * Writes `sw.js` (see src/sw.js) next to the built game, with the list of files to keep. The name
 * of the cache is a hash of their contents, index.html included, so any change is a new version.
 */
export function serviceWorker(): Plugin {
  return {
    name: 'cornball:service-worker',
    apply: 'build',
    writeBundle({ dir }) {
      const files = readdirSync(dir!, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(dir!.length + 1).split(sep).join('/'))
        .filter((file) => !LEFT_OUT.test(file))
        .sort();
      const source = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(source);
      for (const file of files) {
        hash.update(file).update(readFileSync(join(dir!, file)));
      }
      const cache = `cornball-${hash.digest('hex').slice(0, 12)}`;
      const urls = files.map((file) => (file === 'index.html' ? '/' : `/${file}`));
      writeFileSync(join(dir!, 'sw.js'), `const CACHE = ${JSON.stringify(cache)};\nconst FILES = ${JSON.stringify(urls, null, 2)};\n\n${source}`);
    }
  };
}
