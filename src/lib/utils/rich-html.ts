import DOMPurify, { type Config } from 'isomorphic-dompurify';
import { dominantDirection } from './dominant-direction';
import { wpAutop } from './wp-autop';

export { dominantDirection } from './dominant-direction';

const ALLOWED_EMBED_HOSTS = new Set([
  'player.vimeo.com',
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

const ALLOWED_STYLE_PROPS = new Set(['text-align', 'direction']);

const DISPLAY_NONE = /^display\s*:\s*none$/i;

const SANITIZE_CONFIG = {
  USE_PROFILES: { html: true },
  ADD_TAGS: ['iframe'],
  ADD_ATTR: [
    'allow',
    'allowfullscreen',
    'frameborder',
    'loading',
    'referrerpolicy',
    'target',
    'rel',
  ],
  FORBID_TAGS: [
    'script',
    'style',
    'link',
    'meta',
    'base',
    'object',
    'embed',
    'form',
    'input',
    'textarea',
    'select',
    'option',
    'button',
    'noscript',
    'template',
  ],
  FORBID_ATTR: ['srcdoc', 'formaction', 'ping', 'autofocus'],
  ALLOW_DATA_ATTR: false,
} satisfies Config;

function isAllowedEmbed(src: string): boolean {
  try {
    const url = new URL(src, 'https://embed-src-had-no-host.invalid');
    return url.protocol === 'https:' && ALLOWED_EMBED_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function filterStyleAttribute(element: Element): void {
  const declarations = (element.getAttribute('style') ?? '')
    .split(';')
    .map((declaration) => declaration.trim())
    .filter(Boolean);

  const kept = declarations.filter((declaration) => {
    if (DISPLAY_NONE.test(declaration)) return true;
    const property = declaration.slice(0, declaration.indexOf(':')).trim().toLowerCase();
    return ALLOWED_STYLE_PROPS.has(property);
  });

  if (kept.length > 0) element.setAttribute('style', `${kept.join('; ')};`);
  else element.removeAttribute('style');
}

function harden(fragment: DocumentFragment): void {
  for (const frame of Array.from(fragment.querySelectorAll('iframe'))) {
    if (!isAllowedEmbed(frame.getAttribute('src') ?? '')) {
      frame.remove();
      continue;
    }
    frame.removeAttribute('width');
    frame.removeAttribute('height');
    frame.setAttribute('loading', 'lazy');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.setAttribute('allow', 'accelerometer; encrypted-media; fullscreen; picture-in-picture');
  }

  for (const image of Array.from(fragment.querySelectorAll('img'))) {
    image.setAttribute('loading', 'lazy');
    image.setAttribute('decoding', 'async');
    image.removeAttribute('width');
    image.removeAttribute('height');
  }

  for (const link of Array.from(fragment.querySelectorAll('a[href]'))) {
    if (/^https?:/i.test(link.getAttribute('href') ?? '')) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer nofollow');
    }
  }

  for (const element of Array.from(fragment.querySelectorAll('[style]'))) {
    filterStyleAttribute(element);
  }

  for (const paragraph of Array.from(fragment.querySelectorAll('p'))) {
    const isEmpty =
      paragraph.textContent?.trim() === '' &&
      paragraph.querySelector('img, iframe, hr, video, audio, table, picture, svg') === null;
    if (isEmpty) paragraph.remove();
  }

  for (const child of Array.from(fragment.children)) {
    if (!child.hasAttribute('dir')) {
      child.setAttribute('dir', dominantDirection(child.textContent ?? ''));
    }
  }
}

export function sanitizeRichHtml(source: string): string {
  if (!source.trim()) return '';

  const fragment = DOMPurify.sanitize(wpAutop(source), {
    ...SANITIZE_CONFIG,
    RETURN_DOM_FRAGMENT: true,
  });

  harden(fragment);

  const holder = fragment.ownerDocument.createElement('div');
  holder.appendChild(fragment);
  return holder.innerHTML;
}

export function richHtmlToText(source: string): string {
  return source
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
