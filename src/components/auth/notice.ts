export const LOGIN_NOTICE_PARAM = 'notice';

export type LoginNotice =
  | 'device-limit'
  | 'session-expired'
  | 'password-reset'
  | 'registered';

const NOTICES: readonly LoginNotice[] = [
  'device-limit',
  'session-expired',
  'password-reset',
  'registered',
];

export function parseLoginNotice(raw: string | string[] | undefined): LoginNotice | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return NOTICES.find((n) => n === value) ?? null;
}
