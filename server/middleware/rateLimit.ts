import {
  defineEventHandler,
  getRequestURL,
  getRequestIP,
  setResponseHeaders,
  createError,
} from "h3";
import { checkRateLimit } from "~/server/utils/rateLimit";

export default defineEventHandler((event) => {
  const url = getRequestURL(event);
  const pathname = url.pathname;

  // Only apply to /api/ endpoints
  if (!pathname.startsWith("/api/")) {
    return;
  }

  // Exempt SSE stream and health check from rate limits
  if (pathname === "/api/health" || pathname === "/api/events") {
    return;
  }

  const clientIp = getRequestIP(event, { xForwardedFor: false }) || "127.0.0.1";

  let bucket = "general";
  let limit = 500;
  const windowMs = 60 * 1000; // 1 minute

  if (pathname.startsWith("/api/auth/")) {
    bucket = "auth";
    limit = 60;
  } else if (pathname === "/api/sync/run" || pathname === "/api/saved-posts/sync") {
    bucket = "sync";
    limit = 40;
  }

  const { allowed, remaining, resetAt } = checkRateLimit(
    bucket,
    `${bucket}:${clientIp}`,
    limit,
    windowMs,
  );

  setResponseHeaders(event, {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
  });

  if (!allowed) {
    const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    setResponseHeaders(event, {
      "Retry-After": String(retryAfter),
    });
    throw createError({
      statusCode: 429,
      statusMessage: "Too Many Requests. Please slow down.",
    });
  }
});
