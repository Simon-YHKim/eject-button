import { computeLayout } from '../layout';

test.each([
  ['small phone', 320, 568, false],
  ['phone', 412, 915, false],
  ['landscape phone', 915, 412, true],
  ['unfolded', 673, 841, false],
  ['tablet', 1280, 800, true],
])('%s', (_, width, height, twoPane) => {
  const layout = computeLayout(width, height, 1);
  expect(layout.twoPane).toBe(twoPane);
  expect(layout.buttonSize).toBeGreaterThanOrEqual(132);
  expect(layout.buttonSize).toBeLessThanOrEqual(260);
  expect(layout.buttonSize).toBeLessThan(twoPane ? width / 2 : width);
});
