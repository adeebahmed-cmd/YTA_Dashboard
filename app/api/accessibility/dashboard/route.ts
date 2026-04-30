import { NextRequest } from 'next/server';

import { buildBackendUrl, proxyJson } from '@/app/api/_proxy';

export async function GET(request: NextRequest) {
  const url = buildBackendUrl('/api/accessibility/dashboard', request.nextUrl.searchParams);
  return proxyJson(url);
}