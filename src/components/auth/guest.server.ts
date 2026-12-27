import { redirect } from 'next/navigation';
import { getMe } from '@/lib/api';
import { authToken, serverHttp } from '@/lib/api/http.server';

export async function redirectIfSignedIn(returnUrl: string): Promise<void> {
  if (!(await authToken())) return;

  const me = await getMe(serverHttp).catch(() => null);
  if (me) redirect(returnUrl);
}
