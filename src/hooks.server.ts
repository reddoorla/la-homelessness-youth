import type { Handle } from "@sveltejs/kit/hooks";

/**
 * The security headers netlify.toml declares, set on rendered responses too.
 *
 * netlify.toml's `[[headers]]` reach only the files Netlify serves from its
 * CDN. No route here is prerendered, so pages come from the SvelteKit
 * function, and those rules never touch a function's response: measured
 * 2026-12-22 on la-homelessness-initiative's production, `/robots.txt` carried
 * all six and `/` carried only the two Netlify adds itself (HSTS and nosniff).
 * Keep this list in step with netlify.toml.
 *
 * Strict-Transport-Security is left out on purpose: Netlify sets its own on
 * every response, pages included.
 */
const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
};
