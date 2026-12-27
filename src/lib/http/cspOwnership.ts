/**
 * Paths whose route handler sets its own Content-Security-Policy.
 *
 * The proxy sets a CSP on every page it sees, and its header wins over the one a route handler
 * returned - so a route that needs a stricter policy than a page (the certificate image, which is
 * sandboxed and loads nothing) has to be left alone or its policy is replaced by the page one.
 */
const SELF_CSP_PATHS: readonly RegExp[] = [/^\/certificates\/[^/]+\/image\/?$/];

export function ownsItsOwnCsp(pathname: string): boolean {
  return SELF_CSP_PATHS.some((pattern) => pattern.test(pathname));
}
