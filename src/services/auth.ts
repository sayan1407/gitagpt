import type { GoogleAuthResponse, User } from '../types';

export const VITE_GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID;

export const DEFAULT_AUTH_CALLBACK_ENDPOINT =
  import.meta.env.VITE_GOOGLE_AUTH_CALLBACK_URL || 'https://gitagptapi.vercel.app/auth/google/callback';

export const PROXY_AUTH_CALLBACK_ENDPOINT = '/auth/google/callback';

export const STORAGE_KEY_USER = 'gitagpt_auth_user_v1';

/**
 * Derives the auth callback endpoint URL corresponding to the given chat apiEndpoint.
 */
export function getAuthCallbackUrl(customEndpoint?: string): string {
  if (customEndpoint && customEndpoint.trim()) {
    const trimmed = customEndpoint.trim();
    if (trimmed.startsWith('/')) {
      return PROXY_AUTH_CALLBACK_ENDPOINT;
    }
    const base = trimmed.replace(/\/chat\/?$/i, '').replace(/\/+$/, '');
    return `${base}/auth/google/callback`;
  }
  return DEFAULT_AUTH_CALLBACK_ENDPOINT;
}

/**
 * Calls the backend to store user info using the Google authorization code.
 * Sends authorization code and redirect_uri securely in the POST JSON body.
 */
export async function authenticateWithGoogleCode(
  code: string,
  customEndpoint?: string,
  redirectUri: string = 'postmessage'
): Promise<GoogleAuthResponse> {
  const baseEndpoint = (customEndpoint?.trim() || DEFAULT_AUTH_CALLBACK_ENDPOINT).trim();
  const payload = JSON.stringify({ code, redirect_uri: redirectUri });

  let response: Response;

  try {
    response = await fetch(baseEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: payload,
    });
  } catch (err: unknown) {
    // If direct fetch failed due to browser CORS restriction, try local Vite proxy
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (baseEndpoint.includes('127.0.0.1:8000') ||
        baseEndpoint.includes('localhost:8000') ||
        baseEndpoint.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      console.warn('Direct fetch failed. Falling back to Vite proxy endpoint:', PROXY_AUTH_CALLBACK_ENDPOINT);
      response = await fetch(PROXY_AUTH_CALLBACK_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: payload,
      });
    } else {
      throw err;
    }
  }

  // Graceful fallback for older endpoints that strictly expect query parameters
  if (response.status === 405 || response.status === 422) {
    try {
      const fallbackUrl = `${baseEndpoint}?code=${encodeURIComponent(code)}`;
      response = await fetch(fallbackUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      // ignore
    }
  }

  if (!response.ok) {
    let errorDetail = '';
    try {
      const errorData = await response.json();
      errorDetail = errorData?.detail || errorData?.message || '';
    } catch {
      errorDetail = await response.text().catch(() => '');
    }
    throw new Error(errorDetail || `Authentication failed (${response.status}: ${response.statusText})`);
  }

  return response.json();
}

/**
 * Returns Authorization header with Bearer token if token is provided or stored.
 */
export function getAuthHeader(token?: string): Record<string, string> {
  const effectiveToken = token?.trim() || getStoredUser()?.token?.trim();
  if (effectiveToken) {
    return { Authorization: `Bearer ${effectiveToken}` };
  }
  return {};
}

/**
 * Retrieves stored user from localStorage, validating that a valid auth token is present.
 * If user data exists without an authentication token (e.g. from an older version),
 * it is cleared to prevent persistent 401 Unauthorized API failures.
 */
export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.email === 'string') {
        if (typeof parsed.token === 'string' && parsed.token.trim().length > 0) {
          return parsed as User;
        }
        // Stored user has no token (e.g. legacy session before JWT auth was introduced).
        // Clear it so user can re-authenticate cleanly.
        console.warn('Stored user session has no authorization token. Clearing invalid session.');
        localStorage.removeItem(STORAGE_KEY_USER);
      }
    }
  } catch (e) {
    console.error('Failed to parse stored user from localStorage', e);
  }
  return null;
}

export function setStoredUser(user: User): void {
  try {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  } catch (e) {
    console.error('Failed to save user to localStorage', e);
  }
}

export function clearStoredUser(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_USER);
  } catch (e) {
    console.error('Failed to clear stored user', e);
  }
}

/**
 * Event-based notification for authentication errors (HTTP 401/403) across services.
 */
export type AuthErrorListener = (status: number, message: string) => void;
const authErrorListeners = new Set<AuthErrorListener>();

export function subscribeAuthError(listener: AuthErrorListener): () => void {
  authErrorListeners.add(listener);
  return () => {
    authErrorListeners.delete(listener);
  };
}

export function notifyAuthError(status: number, message: string): void {
  authErrorListeners.forEach((listener) => {
    try {
      listener(status, message);
    } catch (e) {
      console.error('Error in auth error listener:', e);
    }
  });
}

