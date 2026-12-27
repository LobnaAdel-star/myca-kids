const RTL_CLASS = '[֐-׿؀-޿ࡠ-ࣿיִ-﷿ﹰ-﻿]';

const LTR_CLASS = '[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]';

const RTL_CHARS = new RegExp(RTL_CLASS, 'g');
const LTR_CHARS = new RegExp(LTR_CLASS, 'g');

const FIRST_STRONG_CHAR = new RegExp(`${RTL_CLASS}|${LTR_CLASS}`);
const IS_RTL_CHAR = new RegExp(RTL_CLASS);

const RTL_SHARE_THRESHOLD = 0.2;

export function dominantDirection(text: string): 'rtl' | 'ltr' {
  const rtl = text.match(RTL_CHARS)?.length ?? 0;
  const ltr = text.match(LTR_CHARS)?.length ?? 0;

  if (rtl === 0 && ltr === 0) return 'rtl';

  const firstStrong = text.match(FIRST_STRONG_CHAR)?.[0] ?? '';
  if (firstStrong !== '' && IS_RTL_CHAR.test(firstStrong)) return 'rtl';

  return rtl > 0 && rtl / (rtl + ltr) >= RTL_SHARE_THRESHOLD ? 'rtl' : 'ltr';
}
