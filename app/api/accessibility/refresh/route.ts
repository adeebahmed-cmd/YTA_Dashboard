import { buildBackendUrl, proxyJson } from '@/app/api/_proxy';

export async function POST() {
  const url = buildBackendUrl('/api/accessibility/refresh');
  return proxyJson(url, { method: 'POST' });
}