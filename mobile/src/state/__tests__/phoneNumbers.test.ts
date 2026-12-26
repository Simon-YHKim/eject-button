import { formatNumber, randomNumbers } from '../phoneNumbers';

test.each([
  ['KR', /^010-1\d{3}-\d{4}$/],
  ['US', /^\((212|312|415|713)\) 555-01\d{2}$/],
  ['CN', /^154 \d{4} \d{4}$/],
  ['TW', /^099\d-\d{3}-\d{3}$/],
  ['HK', /^(5353|6262|9292|9898) \d{4}$/],
  ['JP', /^090-0\d{3}-\d{4}$/],
  ['ES', /^7[56]\d \d{2} \d{2} \d{2}$/],
  ['MX', /^57 \d{4} \d{4}$/],
  ['IN', /^6(12|21)00 \d{5}$/],
  ['GB', /^07700 900\d{3}$/],
])('%s numbers look local', (region, pattern) => {
  const numbers = randomNumbers(region, 50);
  expect(numbers).toHaveLength(50);
  for (const number of numbers) expect(number).toMatch(pattern);
  expect(new Set(numbers).size).toBeGreaterThan(20);
});

test('a region without a format gets no number', () => {
  expect(randomNumbers('FR', 8)).toEqual([]);
  expect(randomNumbers(null, 8)).toEqual([]);
});

test('groups the digits of a contact like a local number', () => {
  expect(formatNumber('01014841120', 'KR')).toBe('010-1484-1120');
  expect(formatNumber('4155550123', 'US')).toBe('(415) 555-0123');
  expect(formatNumber('98765 43210', 'IN')).toBe('98765 43210');
});

test.each([
  ['KR', '0505-123-4567'],
  ['TW', '02-2720-8889'],
  ['GB', '020 7946 0018'],
  ['MX', '998 123 4567'],
  ['IN', '022 2345 6789'],
  ['CN', '010 1234 5678'],
])('a landline in %s keeps its own groups', (region, number) => {
  expect(formatNumber(number, region)).toBe(number);
});

test('groups a mobile number in every region', () => {
  expect(formatNumber('0912345678', 'TW')).toBe('0912-345-678');
  expect(formatNumber('07400123456', 'GB')).toBe('07400 123456');
  expect(formatNumber('5512345678', 'MX')).toBe('55 1234 5678');
  expect(formatNumber('13912345678', 'CN')).toBe('139 1234 5678');
  expect(formatNumber('08012345678', 'JP')).toBe('080-1234-5678');
});

test('leaves a number alone when it does not fit the local format', () => {
  expect(formatNumber(' 02-123-4567 ', 'KR')).toBe('02-123-4567');
  expect(formatNumber('+82 10 1484 1120', 'KR')).toBe('+82 10 1484 1120');
  expect(formatNumber('0612345678', 'FR')).toBe('0612345678');
  // The last digit is typed after the call is answered.
  expect(formatNumber('02-1234-5678,1', 'KR')).toBe('02-1234-5678,1');
  expect(formatNumber('555-0123 x123', 'US')).toBe('555-0123 x123');
});
