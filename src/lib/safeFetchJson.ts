export async function safeFetchJson<T = any>(
  url: string,
  init?: RequestInit,
  fallbackError = 'Request failed'
): Promise<T> {
  const res = await fetch(url, init);
  const rawText = await res.text();

  let parsed: any = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const preview = rawText.trim().slice(0, 80);
      if (preview.toLowerCase().startsWith('the page') || preview.startsWith('<')) {
        throw new Error(
          `Backend API (${url}) returned an unexpected non-JSON response (HTTP ${res.status}). Please ensure the app server is running or re-publish the app.`
        );
      }
      throw new Error(`${fallbackError} (HTTP ${res.status})`);
    }
  }

  if (!res.ok) {
    throw new Error(parsed?.error || `${fallbackError} (HTTP ${res.status})`);
  }

  return parsed as T;
}
