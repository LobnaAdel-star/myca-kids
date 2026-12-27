import { isApiError } from '@/lib/api';
import type { SubmitFormBody } from '@/lib/api/forms';
import { FORM_TOKEN_EXPIRED } from './messages';

export function submitBody(
  token: string,
  data: Record<string, unknown>,
  files: Record<string, File>,
  meta: Record<string, string>,
  antiSpam: Record<string, string>,
): SubmitFormBody | FormData {
  if (Object.keys(files).length === 0) {
    return { form_token: token, data, meta, _anti_spam: antiSpam };
  }
  const formData = new FormData();
  formData.append('form_token', token);
  formData.append('data', JSON.stringify(data));
  formData.append('meta', JSON.stringify(meta));
  formData.append('_anti_spam', JSON.stringify(antiSpam));
  for (const [id, file] of Object.entries(files)) formData.append(`files[${id}]`, file, file.name);
  return formData;
}

export function isTokenExpired(err: unknown): boolean {
  return isApiError(err) && err.code === FORM_TOKEN_EXPIRED;
}
