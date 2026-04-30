export const API_BASE_URL = 'same-origin /api proxy';

export async function fetchJson<T>(path: string) {
  const response = await fetch(path, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}