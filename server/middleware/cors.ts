import { defineEventHandler, getRequestHeader, setResponseHeaders, getMethod, createError } from "h3";
import { isAllowedOrigin } from "~/server/utils/cors";

export default defineEventHandler((event) => {
  const origin = getRequestHeader(event, "origin");
  if (origin && isAllowedOrigin(origin)) {
    setResponseHeaders(event, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
      "Vary": "Origin",
    });
  }

  const method = getMethod(event);
  // CORS only hides responses; a cross-site form POST still runs. Browsers send Origin on those, the CLI and scripts send none.
  if (origin && method !== "GET" && method !== "HEAD" && method !== "OPTIONS" && !isAllowedOrigin(origin)) {
    throw createError({ statusCode: 403, statusMessage: "Cross-origin request blocked." });
  }

  if (method === "OPTIONS") {
    return "";
  }
});
