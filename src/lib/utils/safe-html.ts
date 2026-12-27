import DOMPurify, { type Config } from 'isomorphic-dompurify';

const ALLOWED_TAGS = [
  'p', 'br', 'hr', 'div', 'span', 'strong', 'b', 'em', 'i', 'u', 's', 'small', 'mark',
  'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'img',
];

const ALLOWED_ATTR = ['href', 'src', 'alt', 'title', 'target', 'rel', 'dir'];

const ALLOWED_URI = /^(?:https?:|mailto:|tel:|\/(?!\/)|#)/i;

const IMAGE_SRC = /^(?:https?:|\/(?!\/))/i;

const SAFE_HTML_CONFIG = {
  ALLOWED_TAGS,
  ALLOWED_ATTR,
  ALLOWED_URI_REGEXP: ALLOWED_URI,
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
} satisfies Config;

function harden(fragment: DocumentFragment): void {
  for (const link of Array.from(fragment.querySelectorAll('a[href]'))) {
    if (/^https?:/i.test(link.getAttribute('href') ?? '')) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer nofollow');
    } else {
      link.removeAttribute('target');
      link.removeAttribute('rel');
    }
  }
  for (const image of Array.from(fragment.querySelectorAll('img'))) {
    if (!IMAGE_SRC.test(image.getAttribute('src') ?? '')) {
      image.remove();
      continue;
    }
    image.setAttribute('loading', 'lazy');
    image.setAttribute('decoding', 'async');
  }
}

export function sanitizeBasicHtml(source: string | null | undefined): string {
  if (!source || !source.trim()) return '';
  const fragment = DOMPurify.sanitize(source, { ...SAFE_HTML_CONFIG, RETURN_DOM_FRAGMENT: true });
  harden(fragment);
  const holder = fragment.ownerDocument.createElement('div');
  holder.appendChild(fragment);
  return holder.innerHTML.trim();
}
