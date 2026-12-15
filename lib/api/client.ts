export function getApiUrl(): string {
  if (typeof window !== 'undefined') {
    return '/api-proxy';
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error('NEXT_PUBLIC_API_URL saknas');
  return apiUrl;
}

export async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export function jsonHeaders(): HeadersInit {
  return { 'Content-Type': 'application/json' };
}

/** Session via httpOnly-cookie; credentials krävs för att skicka/ta emot Set-Cookie. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${getApiUrl()}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...jsonHeaders(),
      ...init.headers,
    },
  });
}
