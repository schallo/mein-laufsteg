import { expect, test } from 'vitest';
import { findName, hide } from '../scripts/check-name.mjs';

const find = (path: string, text?: string) => findName(['Testname'], [{ path, text }]);

test('finds a name in a text', () => expect(find('a.md', 'Für Testname!')).toEqual(['a.md']));
test('finds a name in a file name', () => expect(find('bilder/testname_1.png')).toEqual(['bilder/testname_1.png']));
test('ignores upper and lower case', () => expect(find('a.md', 'TESTNAME')).toEqual(['a.md']));
test('longer words are something else', () => expect(find('a.md', 'Testnamen, Übertestname, étestname')).toEqual([]));
test('finds the genitive and a name next to digits', () => {
  for (const text of ['Testnames Laufsteg', 'Testname2016', 'testname1.png']) expect(find('a', text), text).toEqual(['a']);
});
test('knows letters outside of English', () => expect(findName(['Zoë'], [{ path: 'a', text: 'zoë' }, { path: 'b', text: 'Zoëlle' }])).toEqual(['a']));
test('checks every name', () => expect(findName(['Erste', 'Zweite'], [{ path: 'a', text: 'zweite' }])).toEqual(['a']));
test('no name to look for is an error, not a pass', () => {
  expect(() => findName([], [])).toThrow();
  expect(() => findName([' '], [])).toThrow();
});
test('a name in a path is not printed', () => expect(hide(['Testname'], 'bilder/testname_1.png')).toBe('bilder/***_1.png'));
