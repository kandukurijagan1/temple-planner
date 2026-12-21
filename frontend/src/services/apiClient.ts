import { Capacitor } from '@capacitor/core';

export const RUNTIME_API_OVERRIDE_KEY = 'ai-temple-explorer-api-url-override';

function normalizeApiUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function isLocalhostUrl(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(url);
}

export function isHttpCleartextUrl(url: string): boolean {
  return /^http:\/\//i.test(url);
}

export function getRuntimeApiOverride(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(RUNTIME_API_OVERRIDE_KEY);
    return val ? normalizeApiUrl(val) : null;
  } catch {
    return null;
  }
}

export function setRuntimeApiOverride(url: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!url || !url.trim()) {
      window.localStorage.removeItem(RUNTIME_API_OVERRIDE_KEY);
      return;
    }
    window.localStorage.setItem(RUNTIME_API_OVERRIDE_KEY, normalizeApiUrl(url));
  } catch {
    // Ignore storage quota/access errors
  }
}

/**
 * Resolves the FastAPI backend base URL safely for Web and Android.
 *
 * - On Web: uses `VITE_API_BASE_URL` or defaults to `http://localhost:8000/api/v1`.
 * - On Android (`Capacitor.isNativePlatform()`): NEVER silently uses `localhost`,
 *   because `localhost` points to the phone itself instead of the dev PC or cloud server.
 *   Requires an explicit override, `VITE_ANDROID_API_BASE_URL`, or a non-localhost `VITE_API_BASE_URL`.
 */
export function resolveApiBaseUrl(): {
  url: string;
  source: 'runtime_override' | 'android_env' | 'web_env' | 'web_default' | 'unconfigured_android';
  errorReason: string | null;
} {
  const override = getRuntimeApiOverride();
  const isNative = Capacitor.isNativePlatform();
  const allowDevHttp =
    import.meta.env.DEV || import.meta.env.VITE_ALLOW_DEV_HTTP === 'true';

  if (override) {
    if (isNative && !allowDevHttp && isHttpCleartextUrl(override)) {
      return {
        url: '',
        source: 'unconfigured_android',
        errorReason:
          'Production Android builds require an HTTPS backend URL (cleartext HTTP is blocked).',
      };
    }
    if (isNative && isLocalhostUrl(override)) {
      return {
        url: '',
        source: 'unconfigured_android',
        errorReason:
          'localhost on Android points to the phone itself. Enter your PC LAN IP (e.g. http://172.24.25.27:8000/api/v1) or deployed HTTPS FastAPI URL.',
      };
    }
    return { url: override, source: 'runtime_override', errorReason: null };
  }

  if (isNative) {
    const androidEnv = import.meta.env.VITE_ANDROID_API_BASE_URL?.trim();
    if (androidEnv) {
      const cleaned = normalizeApiUrl(androidEnv);
      if (isLocalhostUrl(cleaned)) {
        return {
          url: '',
          source: 'unconfigured_android',
          errorReason:
            'VITE_ANDROID_API_BASE_URL cannot be localhost on an Android device. Use your PC LAN IP or deployed HTTPS backend.',
        };
      }
      if (!allowDevHttp && isHttpCleartextUrl(cleaned)) {
        return {
          url: '',
          source: 'unconfigured_android',
          errorReason:
            'Production Android builds require an HTTPS VITE_ANDROID_API_BASE_URL.',
        };
      }
      return { url: cleaned, source: 'android_env', errorReason: null };
    }

    const webEnv = import.meta.env.VITE_API_BASE_URL?.trim();
    if (webEnv && !isLocalhostUrl(webEnv)) {
      const cleaned = normalizeApiUrl(webEnv);
      if (!allowDevHttp && isHttpCleartextUrl(cleaned)) {
        return {
          url: '',
          source: 'unconfigured_android',
          errorReason:
            'Production Android builds require an HTTPS backend URL.',
        };
      }
      return { url: cleaned, source: 'web_env', errorReason: null };
    }

    return {
      url: '',
      source: 'unconfigured_android',
      errorReason:
        'Backend URL not configured for Android. Set your dev PC LAN IP (same Wi-Fi, e.g. http://172.24.25.27:8000/api/v1) or deployed HTTPS FastAPI URL in Profile → Settings.',
    };
  }

  const webEnv = import.meta.env.VITE_API_BASE_URL?.trim();
  if (webEnv) {
    return { url: normalizeApiUrl(webEnv), source: 'web_env', errorReason: null };
  }
  return {
    url: 'http://localhost:8000/api/v1',
    source: 'web_default',
    errorReason: null,
  };
}

export class ApiError extends Error {
  status: number;
  detail: string;
  isNetworkError: boolean;

  constructor(message: string, status: number, detail = '', isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.isNetworkError = isNetworkError;
  }
}

export const API_BASE_URL = resolveApiBaseUrl().url || 'http://localhost:8000/api/v1';

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  token?: string | null;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const resolved = resolveApiBaseUrl();
  if (!resolved.url) {
    throw new ApiError(
      resolved.errorReason || 'Backend API URL is not configured for Android.',
      0,
      resolved.errorReason || 'Unconfigured Android backend URL',
      true
    );
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError(
      'You are offline. Saved temples and curated details remain available, but live routing, discovery, and AI require internet.',
      0,
      'Device offline',
      true
    );
  }

  const { timeoutMs = 12000, token, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${resolved.url}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const errBody = await response.json();
        detail = errBody?.detail || errBody?.message || detail;
      } catch {
        // Ignore JSON parse errors on non-JSON error responses
      }
      throw new ApiError(
        `Request failed with status ${response.status}`,
        response.status,
        detail,
        false
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    throw new ApiError(
      isAbort
        ? 'Backend API request timed out.'
        : 'Backend API is unreachable. Ensure the FastAPI server is running and reachable from this device.',
      0,
      err instanceof Error ? err.message : 'Network error',
      true
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}
