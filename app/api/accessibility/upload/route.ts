import { NextRequest } from 'next/server';

import { buildBackendUrl } from '@/app/api/_proxy';

export async function POST(request: NextRequest) {
  const url = buildBackendUrl('/api/accessibility/upload');
  const formData = await request.formData();
  const response = await fetch(url, { method: 'POST', body: formData });
  const data = await response.json();
  return new Response(JSON.stringify(data), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
