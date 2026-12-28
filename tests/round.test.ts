import { expect, test } from 'vitest';
import { THEMES } from '../src/data/themes';
import type { MoveId, ThemeId } from '../src/data/types';
import { createPicker } from '../src/logic/comment';
import { emptyOutfit } from '../src/logic/outfit';
import { finish, nextTheme, type Round } from '../src/logic/round';
import { Savings } from '../src/logic/savings';
import { fakeStore } from './fake-store';

const play = (id: ThemeId, lastDance?: MoveId) => {
  const store = fakeStore();
  const savings = new Savings(() => store);
  const round: Round = { theme: THEMES.find(t => t.id === id)!, outfit: emptyOutfit(), lastDance };
  const again = () => finish(round, savings, createPicker(Math.random));
  return { savings, again, result: again() };
};

test('never the same theme twice in a row', () => {
  let theme = nextTheme(undefined, Math.random);
  for (let i = 0; i < 200; i++) {
    const next = nextTheme(theme, Math.random);
    expect(next.id).not.toBe(theme.id);
    theme = next;
  }
});

test('a fitting last dance gives 2 bonus stars', () => {
  const { result, savings } = play('geist', 'floss');
  expect(result).toMatchObject({ bonus: 2, total: 3 }); // 1 star for the empty outfit
  expect(savings.get().stars).toBe(3);
});

test('a dance that does not fit gives nothing', () => expect(play('prinzessin', 'floss').result).toMatchObject({ bonus: 0, total: 1 }));

test('no dance gives nothing', () => expect(play('geist').result).toMatchObject({ bonus: 0, total: 1 }));

test('finishing twice adds stars once', () => {
  const { again, result, savings } = play('geist', 'floss');
  expect(again()).toBe(result);
  expect(savings.get().stars).toBe(3);
});
