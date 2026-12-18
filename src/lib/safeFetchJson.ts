export class ApiUnavailableError extends Error {
  status: number;
  constructor(message: string, status = 404) {
    super(message);
    this.name = 'ApiUnavailableError';
    this.status = status;
  }
}

export function isApiUnavailableError(err: unknown): boolean {
  if (err instanceof ApiUnavailableError) return true;
  const msg = String((err as any)?.message || '').toLowerCase();
  return (
    msg.includes('http 404') ||
    msg.includes('unexpected non-json response') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror')
  );
}

export async function safeFetchJson<T = any>(
  url: string,
  init?: RequestInit,
  fallbackError = 'Request failed'
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (networkErr: any) {
    throw new ApiUnavailableError(networkErr?.message || `Unable to reach ${url}`, 0);
  }

  const rawText = await res.text();

  let parsed: any = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const preview = rawText.trim().slice(0, 80);
      if (res.status === 404 || preview.toLowerCase().startsWith('the page') || preview.startsWith('<')) {
        throw new ApiUnavailableError(
          `Backend API (${url}) returned an unexpected non-JSON response (HTTP ${res.status}).`,
          res.status
        );
      }
      throw new Error(`${fallbackError} (HTTP ${res.status})`);
    }
  }

  if (res.status === 404 && !parsed?.error) {
    throw new ApiUnavailableError(`Backend API (${url}) not found (HTTP 404).`, 404);
  }

  if (!res.ok) {
    throw new Error(parsed?.error || `${fallbackError} (HTTP ${res.status})`);
  }

  return parsed as T;
}
