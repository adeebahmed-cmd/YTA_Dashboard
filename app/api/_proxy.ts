const backendBaseUrl = process.env.BACKEND_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:8010';

export function buildBackendUrl(path: string, searchParams?: URLSearchParams) {
  const base = backendBaseUrl.endsWith('/') ? backendBaseUrl.slice(0, -1) : backendBaseUrl;
  const url = new URL(`${base}${path}`);
  if (searchParams) {
    url.search = searchParams.toString();
  }
  return url;
}

export async function proxyJson(url: URL, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    cache: 'no-store'
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: {
      'content-type': response.headers.get('content-type') ?? 'application/json'
    }
  });
}