// Loads the `// @pure-begin name ... // @pure-end` snippets from index.html (the game is inline) as plain functions.
import { readFileSync } from 'node:fs';
export const HTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
export function pureSource(name) {
  const m = HTML.match(new RegExp('// @pure-begin ' + name + '\\n([\\s\\S]*?)// @pure-end'));
  if (!m) throw new Error('pure snippet not found: ' + name);
  return m[1];
}
export function pure(name) {
  return new Function(pureSource(name) + '\nreturn ' + name + ';')();
}
