import { buildBackendUrl, proxyJson } from '@/app/api/_proxy';

export async function GET(_: Request, context: { params: Promise<{ rowId: string }> }) {
  const { rowId } = await context.params;
  const url = buildBackendUrl(`/api/accessibility/rows/${encodeURIComponent(rowId)}`);
  return proxyJson(url);
}