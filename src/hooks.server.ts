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
  // Hidden from search until someone names a launch date (the operator,
  // 2026-12-23). To launch, delete this line, its twin in netlify.toml and the
  // test in tests/smoke/pages.spec.ts. robots.txt must keep allowing the crawl:
  // a page Google may not fetch is one whose noindex it never reads.
  "X-Robots-Tag": "noindex",
};

export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
};
