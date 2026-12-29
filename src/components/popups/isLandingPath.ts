export function isLandingPath(pathname: string | null | undefined): boolean {
  return typeof pathname === 'string'
    && /^\/(?:consultation|bootcamps\/[^/?#]+|landing-pay\/[^/?#]+|courses\/[^/?#]+\/landing|kids\/landing\/[^/?#]+(?:\/[^/?#]+)*)\/?$/.test(pathname);
}
