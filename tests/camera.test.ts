import { expect, test } from 'vitest';
import { fitDistance } from '../src/world/camera';

test.each([0.46, 1, 1.78])('height and width both fit at aspect %s', aspect => {
  const d = fitDistance(2, 1.2, 30, aspect);
  const seenHeight = 2 * d * Math.tan((15 * Math.PI) / 180);
  expect(seenHeight).toBeGreaterThanOrEqual(2 - 1e-9);
  expect(seenHeight * aspect).toBeGreaterThanOrEqual(1.2 - 1e-9);
  // and no further away than needed
  expect(Math.min(seenHeight / 2, (seenHeight * aspect) / 1.2)).toBeCloseTo(1);
});
