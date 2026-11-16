// ============================================================================
// J&P TECHNICAL SERVICE - API CLIENT (WEB)
// Thin fetch wrapper: JWT desde localStorage + normalización de errores.
// ============================================================================

const API_ORIGIN =
  (import.meta as any).env?.VITE_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3000';

export const API_URL = `${API_ORIGIN}/api`;

const TOKEN_KEY = 'jyp_auth_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    // FormData define su propio Content-Type (multipart con boundary);
    // fijarlo a mano rompe la subida de archivos.
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Verifica tu red.');
  }

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && (data.message as string)) ||
      `Error ${response.status} del servidor.`;
    if (response.status === 401 && getToken()) {
      // Sesión expirada o inválida
      setToken(null);
    }
    throw new ApiError(response.status, message);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      // Un FormData debe enviarse tal cual: JSON.stringify(FormData) === '{}'
      // y el servidor recibiría el body vacío (campos undefined).
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    }),
  /** POST multipart/form-data (subida de archivos). */
  postForm: <T>(path: string, form: FormData) =>
    request<T>(path, { method: 'POST', body: form }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

/** URL absoluta para paths de uploads servidos por el backend. Las rutas
 * /uploads se firman con el JWT (query ?token=) porque el backend las protege. */
export function absoluteUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  let url = `${API_ORIGIN}${path}`;
  if (path.startsWith('/uploads/')) {
    const token = getToken();
    if (token) url += `${path.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
  }
  return url;
}
