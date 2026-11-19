import test from "node:test";
import assert from "node:assert/strict";
import {
  constantTimeEqual,
  decryptSecret,
  encryptSecret,
  isEncryptionConfigured,
  parseCookies,
  secureRandomToken,
  sha256,
} from "../server/utils/security.js";
import { isAllowedOrigin } from "../server/utils/cors.js";
import { checkRateLimit } from "../server/utils/rateLimit.js";

test("isEncryptionConfigured returns true when 64-hex key is set", () => {
  assert.equal(isEncryptionConfigured(), true);
});

test("encryptSecret and decryptSecret perform roundtrip AES-256-GCM encryption", () => {
  const secret = "threads_access_token_super_secret_12345!@#$%^&*()";
  const encrypted = encryptSecret(secret);

  assert.ok(encrypted.ciphertext.length > 0);
  assert.ok(encrypted.iv.length > 0);
  assert.ok(encrypted.tag.length > 0);

  const decrypted = decryptSecret(encrypted);
  assert.equal(decrypted, secret);
});

test("sha256 computes expected hash length", () => {
  const hash = sha256("test_session_token");
  assert.equal(hash.length, 64);
  assert.equal(typeof hash, "string");
  // Deterministic
  assert.equal(sha256("test_session_token"), hash);
});

test("secureRandomToken returns base64url random tokens", () => {
  const token1 = secureRandomToken(32);
  const token2 = secureRandomToken(32);
  assert.notEqual(token1, token2);
  assert.ok(token1.length >= 32);
});

test("constantTimeEqual compares strings safely", () => {
  assert.equal(constantTimeEqual("abc123state", "abc123state"), true);
  assert.equal(constantTimeEqual("abc123state", "wrong_state"), false);
});

test("parseCookies parses cookie headers into key-value map", () => {
  const header = "saved_session=abc123token; threads_oauth_state=xyz789; theme=dark";
  const parsed = parseCookies(header);
  assert.equal(parsed.saved_session, "abc123token");
  assert.equal(parsed.threads_oauth_state, "xyz789");
  assert.equal(parsed.theme, "dark");
});

test("parseCookies handles empty or undefined header", () => {
  assert.deepEqual(parseCookies(undefined), {});
  assert.deepEqual(parseCookies(""), {});
});

test("isAllowedOrigin: validates allowed origins and rejects attacker variations", () => {
  // Allowed origins
  assert.equal(isAllowedOrigin("https://www.threads.net"), true);
  assert.equal(isAllowedOrigin("https://threads.net"), true);
  assert.equal(isAllowedOrigin("https://www.threads.com"), true);
  assert.equal(isAllowedOrigin("https://threads.com"), true);
  assert.equal(isAllowedOrigin("http://localhost:3000"), true);
  assert.equal(isAllowedOrigin("http://127.0.0.1:3000"), true);
  assert.equal(isAllowedOrigin("chrome-extension://abcdefghijklmnop"), true);
  assert.equal(isAllowedOrigin("moz-extension://abcdefghijklmnop"), true);

  // Attacker bypass attempts (substring, subdomain, suffix attacks)
  assert.equal(isAllowedOrigin("http://localhost:5173"), false);
  assert.equal(isAllowedOrigin("http://127.0.0.1:8080"), false);
  assert.equal(isAllowedOrigin("http://localhost:4000", "http://localhost:4000"), true);
  assert.equal(isAllowedOrigin("https://evil-threads.net"), false);
  assert.equal(isAllowedOrigin("https://threads.net.evil.com"), false);
  assert.equal(isAllowedOrigin("https://attacker-localhost.com"), false);
  assert.equal(isAllowedOrigin("https://fake-threads.com"), false);
  assert.equal(isAllowedOrigin("javascript:alert(1)"), false);
  assert.equal(isAllowedOrigin(""), false);
  assert.equal(isAllowedOrigin(undefined), false);
});

test("checkRateLimit: enforces request limits within time window", () => {
  const bucket = `test_${Date.now()}`;
  const key = "user_1";
  const limit = 3;
  const windowMs = 1000;

  const r1 = checkRateLimit(bucket, key, limit, windowMs);
  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 2);

  const r2 = checkRateLimit(bucket, key, limit, windowMs);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 1);

  const r3 = checkRateLimit(bucket, key, limit, windowMs);
  assert.equal(r3.allowed, true);
  assert.equal(r3.remaining, 0);

  const r4 = checkRateLimit(bucket, key, limit, windowMs);
  assert.equal(r4.allowed, false);
  assert.equal(r4.remaining, 0);
});
