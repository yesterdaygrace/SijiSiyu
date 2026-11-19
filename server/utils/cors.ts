/**
 * Strict origin validator for CORS policy.
 * Only allows:
 * - Chrome / Firefox browser extension schemes
 * - Exact official Threads domains (threads.net, www.threads.net, threads.com, www.threads.com)
 * - Localhost / 127.0.0.1 origins
 * - Configured APP_BASE_URL origin
 */
function appPort(configuredBaseUrl?: string): string {
  const base = configuredBaseUrl || process.env.APP_BASE_URL || `http://localhost:${process.env.PORT ?? "3000"}`;
  try {
    return new URL(base).port;
  } catch {
    return "";
  }
}

export function isAllowedOrigin(origin: string | undefined, configuredBaseUrl?: string): boolean {
  if (!origin || typeof origin !== "string") return false;

  const trimmed = origin.trim();
  if (trimmed.startsWith("chrome-extension://") || trimmed.startsWith("moz-extension://")) {
    return true;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return false;
    }

    const hostname = url.hostname.toLowerCase();

    // 1. Localhost and loopback, but only on the app's own port. Another
    // local page or dev server on a different port is same-site, so the
    // session cookie would reach the API; it must not be allowed to read it.
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return url.port === appPort(configuredBaseUrl);
    }

    // 2. Official Threads domains
    if (
      hostname === "threads.net" ||
      hostname === "www.threads.net" ||
      hostname === "threads.com" ||
      hostname === "www.threads.com"
    ) {
      return true;
    }

    // 3. User-configured APP_BASE_URL
    const baseUrl = configuredBaseUrl || process.env.APP_BASE_URL;
    if (baseUrl) {
      try {
        const base = new URL(baseUrl);
        if (base.origin === url.origin) {
          return true;
        }
      } catch {}
    }

    return false;
  } catch {
    return false;
  }
}
