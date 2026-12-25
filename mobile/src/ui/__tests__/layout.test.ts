import { buttonPaneHeight, computeLayout } from '../layout';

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

describe('the place of the button', () => {
  const place = (height: number, banner: number, twoPane = false) =>
    buttonPaneHeight({ height, button: 260, choices: 320, banner, twoPane });

  test('shares the free height between the space above and below the choices', () => {
    expect(place(1000, 0)).toBe(260 + 420 / 2);
    expect(place(1000, 150)).toBe(260 + 270 / 2);
  });

  test('is never smaller than the button', () => expect(place(500, 150)).toBe(260));

  test('fills the height next to the choices', () => expect(place(400, 80, true)).toBe(320));
});
