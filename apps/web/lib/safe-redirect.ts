/** Any origin: only used to see where a path would lead. */
const base = "https://bible-plan.invalid"

/**
 * A same-site path to go back to after signing in, or the fallback. Only
 * relative paths are accepted, to avoid open redirects ("//evil.com",
 * "https://evil.com", "/\\evil.com"). Browsers drop tabs and line breaks from
 * an address ("/\t/evil.com" leads to evil.com), so a path holding a control
 * character or a space is refused too, and the path must stay on the site
 * once a browser has read it.
 */
export function getSafeRedirect(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\") ||
    // eslint-disable-next-line no-control-regex
    /[\u0000- \u007f]/.test(value)
  ) {
    return fallback
  }
  try {
    if (new URL(value, base).origin !== base) return fallback
  } catch {
    return fallback
  }
  return value
}
