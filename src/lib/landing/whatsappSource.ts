const SITE_ORIGIN = 'https://my-communication.com';

/** The page's name from its title: the part before " — ", " - " or " | " (the site name or a subtitle). */
export function pageNameFromTitle(title: string): string {
  return title.split(/\s+[—–|-]\s+/u)[0]?.trim() ?? '';
}

/** The message a WhatsApp chat opens with, so the team knows which page the visitor came from. */
export function whatsappSourceText(title: string, path: string): string {
  const name = pageNameFromTitle(title);
  const url = `${SITE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
  return name ? `مرحباً، أتواصل معكم من صفحة: ${name}\n${url}` : `مرحباً، أتواصل معكم من صفحة:\n${url}`;
}

/** A wa.me link carrying the message; a link that already has its own text is left as it is. */
export function withWhatsappText(href: string, text: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href;
  }
  if (!/(^|\.)wa\.me$/u.test(url.hostname) || url.searchParams.get('text')) return href;
  url.searchParams.set('text', text);
  return url.toString();
}
