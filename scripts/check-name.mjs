// Fails if the player's name is anywhere in the project. The name comes from PLAYER_NAME and is never printed.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function pattern(names) {
  const clean = names.map(n => n.trim()).filter(Boolean);
  if (!clean.length) throw new Error('PLAYER_NAME is empty: there is nothing to check for.');
  const words = clean.map(n => n.normalize('NFC').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(?<!\\p{L})(?:${words.join('|')})s?(?!\\p{L})`, 'giu');
}

/** Paths that contain one of the names as a whole word, also with a genitive s or next to digits, in the path or in the text. */
export function findName(names, files) {
  const name = pattern(names);
  return files.filter(({ path, text = '' }) => `${path}\n${text}`.normalize('NFC').search(name) >= 0).map(f => f.path);
}

export const hide = (names, text) => text.normalize('NFC').replace(pattern(names), '***');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const git = (...args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 2 ** 30 });
  const names = (process.env.PLAYER_NAME ?? '').split(',');
  const built = existsSync('dist') ? readdirSync('dist', { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => `${e.parentPath}/${e.name}`) : [];
  const files = [...git('ls-files', '-z').split('\0').filter(p => p && existsSync(p)), ...built].map(path => ({ path, text: readFileSync(path, 'utf8') }));
  // messages and every change ever made: what was deleted is still public
  const commits = git('log', '--all', '-p', '--format=%x00%H%n%B').split('\0').slice(1).map(text => ({ path: `commit ${text.slice(0, 10)}`, text }));
  try {
    const found = findName(names, [...files, ...commits]);
    for (const path of found) console.error(`The name is in: ${hide(names, path)}`);
    if (found.length) process.exitCode = 1;
    else console.log(`No name found in ${files.length} files and ${commits.length} commits.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
