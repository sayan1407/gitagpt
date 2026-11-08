import type { ChatSession, Message } from '../types';
import { DEFAULT_API_ENDPOINT } from './api';
import { getAuthHeader, notifyAuthError } from './auth';

export const PROXY_SESSIONS_ENDPOINT = '/sessions';

/**
 * Derives the base backend API URL from the chat endpoint.
 * e.g., 'https://gitagptapi.vercel.app/chat' -> 'https://gitagptapi.vercel.app'
 */
export function getBaseApiUrl(customEndpoint?: string): string {
  const endpoint = (customEndpoint?.trim() || DEFAULT_API_ENDPOINT).trim();
  // Strip trailing /chat or trailing slashes
  return endpoint.replace(/\/chat\/?$/i, '').replace(/\/+$/, '');
}

/**
 * Ensures a valid Bearer token is present before executing database API calls.
 */
function requireAuthHeader(token?: string): Record<string, string> {
  const authHeader = getAuthHeader(token);
  if (!authHeader.Authorization) {
    notifyAuthError(401, 'Authentication required: No Bearer token available. Please sign in.');
    throw new Error('Authentication required: No Bearer token available. Please sign in again.');
  }
  return authHeader;
}

/**
 * Extracts descriptive error message and notifies auth listeners if 401 or 403.
 */
async function handleResponseError(response: Response, defaultPrefix: string): Promise<never> {
  let errorDetail = '';
  try {
    const errorData = await response.json();
    errorDetail = errorData?.detail || errorData?.message || '';
  } catch {
    errorDetail = await response.text().catch(() => '');
  }

  if (response.status === 401 || response.status === 403) {
    notifyAuthError(response.status, errorDetail || 'Authentication failed');
  }

  throw new Error(`${defaultPrefix} (${response.status}): ${errorDetail || response.statusText}`);
}

/**
 * Fetches all chat sessions and their messages for a specific user from the database.
 */
export async function fetchUserSessions(
  userEmail: string,
  customEndpoint?: string,
  token?: string
): Promise<ChatSession[]> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions?user_email=${encodeURIComponent(cleanEmail)}`;
  const authHeader = requireAuthHeader(token);

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      console.warn('Direct fetch failed. Falling back to Vite proxy for /sessions');
      response = await fetch(`${PROXY_SESSIONS_ENDPOINT}?user_email=${encodeURIComponent(cleanEmail)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to load sessions');
  }

  const data = await response.json();
  if (Array.isArray(data)) {
    return data as ChatSession[];
  }
  return [];
}

/**
 * Saves or updates a complete chat session with all its messages in the database.
 */
export async function saveSession(
  userEmail: string,
  session: ChatSession,
  customEndpoint?: string,
  token?: string
): Promise<ChatSession> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions/${encodeURIComponent(session.id)}`;
  const authHeader = requireAuthHeader(token);
  const payload = {
    user_email: cleanEmail,
    session,
  };

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(payload),
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      response = await fetch(`${PROXY_SESSIONS_ENDPOINT}/${encodeURIComponent(session.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(payload),
      });
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to save session');
  }

  return response.json();
}

/**
 * Appends or updates a single message in a session.
 */
export async function saveMessage(
  userEmail: string,
  sessionId: string,
  message: Message,
  customEndpoint?: string,
  token?: string
): Promise<Message> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}/messages`;
  const authHeader = requireAuthHeader(token);
  const payload = {
    user_email: cleanEmail,
    message,
  };

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(payload),
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      response = await fetch(`${PROXY_SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(payload),
      });
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to save message');
  }

  return response.json();
}

/**
 * Renames a chat session in the database.
 */
export async function updateSessionTitle(
  userEmail: string,
  sessionId: string,
  title: string,
  customEndpoint?: string,
  token?: string
): Promise<void> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}`;
  const authHeader = requireAuthHeader(token);
  const payload = {
    user_email: cleanEmail,
    title,
  };

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(payload),
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      response = await fetch(`${PROXY_SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(payload),
      });
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to update session title');
  }
}

/**
 * Deletes a session and all its messages from the database.
 */
export async function deleteSession(
  userEmail: string,
  sessionId: string,
  customEndpoint?: string,
  token?: string
): Promise<void> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}?user_email=${encodeURIComponent(cleanEmail)}`;
  const authHeader = requireAuthHeader(token);

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'DELETE',
      headers: {
        ...authHeader,
      },
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      response = await fetch(
        `${PROXY_SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}?user_email=${encodeURIComponent(cleanEmail)}`,
        {
          method: 'DELETE',
          headers: {
            ...authHeader,
          },
        }
      );
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to delete session');
  }
}

/**
 * Clears all chat sessions for the user from the database.
 */
export async function clearAllSessions(
  userEmail: string,
  customEndpoint?: string,
  token?: string
): Promise<void> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions?user_email=${encodeURIComponent(cleanEmail)}`;
  const authHeader = requireAuthHeader(token);

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'DELETE',
      headers: {
        ...authHeader,
      },
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      response = await fetch(`${PROXY_SESSIONS_ENDPOINT}?user_email=${encodeURIComponent(cleanEmail)}`, {
        method: 'DELETE',
        headers: {
          ...authHeader,
        },
      });
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to clear all sessions');
  }
}

/**
 * Batch-syncs sessions to the database (used for migrating from localStorage).
 */
export async function syncLocalSessionsToDb(
  userEmail: string,
  sessions: ChatSession[],
  customEndpoint?: string,
  token?: string
): Promise<ChatSession[]> {
  const baseUrl = getBaseApiUrl(customEndpoint);
  const cleanEmail = userEmail.trim().toLowerCase();
  const targetUrl = `${baseUrl}/sessions/sync`;
  const authHeader = requireAuthHeader(token);
  const payload = {
    user_email: cleanEmail,
    sessions,
  };

  let response: Response;

  try {
    response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(payload),
    });
  } catch (err: unknown) {
    const isNetworkOrCorsError =
      err instanceof TypeError &&
      (targetUrl.includes('127.0.0.1:8000') ||
        targetUrl.includes('localhost:8000') ||
        targetUrl.includes('gitagptapi.vercel.app'));

    if (isNetworkOrCorsError) {
      response = await fetch(`${PROXY_SESSIONS_ENDPOINT}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(payload),
      });
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    return await handleResponseError(response, 'Failed to sync sessions');
  }

  return response.json();
}
