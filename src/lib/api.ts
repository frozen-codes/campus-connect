let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const errorMsg =
      data && typeof data.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export async function fetchResumeBlobUrl(studentId: number): Promise<string> {
  const headers = new Headers();
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(`/api/resumes/${studentId}`, { headers });
  if (!response.ok) {
    let message = 'Unable to load resume PDF.';
    try {
      const errData = await response.json();
      if (errData?.error) message = errData.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
