import { defineEventHandler, getRequestHeader, setResponseHeaders, getMethod } from "h3";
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

  if (getMethod(event) === "OPTIONS") {
    return "";
  }
});
