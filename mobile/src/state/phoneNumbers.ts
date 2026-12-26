/**
 * Made-up mobile numbers for the call screen, by region. `#` is a random digit.
 *
 * Reserved for fiction, or never given to a customer:
 * - US: 555-0100 to 555-0199. https://nanpa.com/numbering/555-line-numbers
 * - GB: 07700 900000 to 900999. https://www.ofcom.org.uk/phones-and-broadband/phone-numbers/numbers-for-drama
 * - JP: the digit after 090 is never 0. After 080 it can be, 0800 is toll-free. https://www.soumu.go.jp/main_content/000970568.pdf
 * - HK: blocks marked "Reserved". https://www.ofca.gov.hk/filemanager/ofca/en/content_311/no_plan.pdf
 * - KR: 010-0000 to 010-1999 are kept free because of the emergency numbers.
 *   https://www.sidae.com/article/2017092109588019115
 * - TW: no operator has 0990 to 0999. https://data.gov.tw/dataset/173231
 * - ES: only 71 to 74 of the 7x range are open for mobiles.
 *   https://digital.gob.es/telecomunicaciones-infraestructuras-digitales/servicios/numeracion/plan
 *
 * CN, IN and MX have no such range that we know of. Theirs should reach nobody either, going by what
 * Google collects:
 * - CN, MX: they fit none of the number patterns.
 *   https://github.com/google/libphonenumber/blob/master/resources/PhoneNumberMetadata.xml
 * - IN: they look like mobile numbers, but no operator has 6120 or 6210.
 *   https://github.com/google/libphonenumber/blob/master/resources/carrier/en/91.txt
 */
const FORMATS: Record<string, string[]> = {
  KR: ['010-1###-####'],
  US: ['(212) 555-01##', '(312) 555-01##', '(415) 555-01##', '(713) 555-01##'],
  CN: ['154 #### ####'],
  TW: ['099#-###-###'],
  HK: ['5353 ####', '6262 ####', '9292 ####', '9898 ####'],
  JP: ['090-0###-####'],
  ES: ['75# ## ## ##', '76# ## ## ##'],
  MX: ['57 #### ####'],
  IN: ['61200 #####', '62100 #####'],
  GB: ['07700 900###'],
};

/** Where only these numbers have the groups above. A landline there is written in another way. */
const SAME_GROUPS: Record<string, RegExp> = {
  KR: /^010/,
  CN: /^1/,
  TW: /^09/,
  JP: /^0[5-9]0/,
  MX: /^(33|55|56|81)/,
  IN: /^[6-9]/,
  GB: /^07/,
};

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** Empty for a region we have no format for: the call screen then only says "Mobile". */
export function randomNumbers(region: string | null | undefined, count: number): string[] {
  const formats = FORMATS[region ?? ''];
  if (!formats) return [];
  return Array.from({ length: count }, () =>
    pick(formats).replace(/#/g, () => String(Math.floor(Math.random() * 10))),
  );
}

/** Groups the digits of a saved contact the way the region writes them. */
export function formatNumber(raw: string, region: string | null | undefined): string {
  const number = raw.trim();
  const digits = number.replace(/\D/g, '');
  const format = FORMATS[region ?? '']?.[0];
  // Leaves an extension or a pause alone: its digits are no part of the number.
  if (!format || /^\+|[,;x#*]/i.test(number) || digits.length !== format.replace(/[^\d#]/g, '').length) {
    return number;
  }
  if (SAME_GROUPS[region ?? '']?.test(digits) === false) return number;
  let index = 0;
  return format.replace(/[\d#]/g, () => digits[index++]);
}
