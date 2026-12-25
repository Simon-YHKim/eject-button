import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { AppText } from '../components';

const shown = async (text: string, os: 'android' | 'ios') => {
  const platform = jest.replaceProperty(Platform, 'OS', os);
  await render(<AppText testID="text">{text}</AppText>);
  platform.restore();
  return screen.getByTestId('text');
};

test('Android breaks Korean lines only between words', async () => {
  const text = await shown('DrKim한테서 전화 👤님', 'android');
  expect(text.props.children).toBe('DrKim\u2060한\u2060테\u2060서 전\u2060화 👤\u2060님');
  // A screen reader gets the clean text.
  expect(text).toHaveAccessibleName('DrKim한테서 전화 👤님');
});

test('other languages and iOS keep their text', async () => {
  expect((await shown('Mom calls you', 'android')).props.children).toBe('Mom calls you');
  expect((await shown('電話がきます', 'android')).props.children).toBe('電話がきます');
  expect((await shown('전화가 와요', 'ios')).props.children).toBe('전화가 와요');
});
