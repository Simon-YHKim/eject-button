import { computeLayout, placeButton } from '../layout';

test.each([
  ['small phone', 320, 568, false],
  ['phone', 412, 915, false],
  ['landscape phone', 915, 412, true],
  ['unfolded', 673, 841, false],
  ['tablet', 1280, 800, true],
  ['13-inch iPad, upright', 1032, 1300, false],
])('%s', (_, width, height, twoPane) => {
  const layout = computeLayout(width, height, 1);
  expect(layout.twoPane).toBe(twoPane);
  expect(layout.buttonSize).toBeGreaterThanOrEqual(132);
  expect(layout.buttonSize).toBeLessThanOrEqual(260);
  expect(layout.buttonSize).toBeLessThan(twoPane ? width / 2 : width);
});

describe('the place of the button', () => {
  const place = (height: number, banner: number, twoPane = false) =>
    placeButton({ height, size: 230, around: 30, choices: 320, banner, twoPane });

  test('shares the free height between the space above and below the choices', () => {
    expect(place(1000, 0)).toEqual({ size: 230, paneHeight: 260 + 420 / 2 });
    expect(place(1000, 150)).toEqual({ size: 230, paneHeight: 260 + 270 / 2 });
  });

  test('gets smaller before the choices have to scroll', () =>
    expect(place(620, 100)).toEqual({ size: 170, paneHeight: 200 }));

  test('stays large enough to be the main thing on the screen', () =>
    expect(place(500, 150)).toEqual({ size: 132, paneHeight: 162 }));

  test('fills the height next to the choices', () =>
    expect(place(400, 80, true)).toEqual({ size: 230, paneHeight: 320 }));
});
