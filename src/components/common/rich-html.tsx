import { cn } from '@/lib/utils/cn';
import { dominantDirection, richHtmlToText, sanitizeRichHtml } from '@/lib/utils/rich-html';

export const RICH_HTML_CLASS = [
  'max-w-none text-base leading-loose text-foreground',
  '[&>*+*]:mt-5',
  '[&_h1]:mt-8 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:leading-snug [&_h1]:text-section-title',
  '[&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:text-section-title',
  '[&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:leading-snug [&_h3]:text-section-title',
  '[&_h4]:mt-6 [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-section-title',
  '[&_h5]:mt-4 [&_h5]:text-base [&_h5]:font-semibold [&_h5]:text-section-title',
  '[&_h6]:mt-4 [&_h6]:text-sm [&_h6]:font-semibold [&_h6]:text-section-title',
  '[&_p]:leading-loose',
  '[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-primary-hover',
  '[&_ul]:my-4 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:ps-6',
  '[&_li]:mt-2 [&_li]:leading-loose [&_li]:marker:text-accent-600',
  '[&_li>ul]:my-2 [&_li>ol]:my-2',
  '[&_blockquote]:rounded-lg [&_blockquote]:border-s-4 [&_blockquote]:border-accent [&_blockquote]:bg-surface-2 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:text-brand-300',
  '[&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl',
  '[&_figure]:my-6 [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:text-sm [&_figcaption]:text-muted-foreground',
  '[&_iframe]:my-6 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl [&_iframe]:border-0',
  '[&_code]:rounded-md [&_code]:bg-surface-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm',
  '[&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-surface-2 [&_pre]:p-4 [&_pre]:text-sm',
  '[&_table]:my-4 [&_table]:w-full [&_table]:text-start',
  '[&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:p-2',
  '[&_hr]:my-8 [&_hr]:border-border',
  '[&_strong]:font-bold [&_b]:font-bold [&_em]:italic [&_i]:italic',
  'overflow-x-auto',
].join(' ');

export interface RichHtmlProps {
  html: string | null | undefined;
  className?: string;
  as?: 'div' | 'article' | 'section';
}

export function RichHtml({ html, className, as = 'div' }: RichHtmlProps) {
  const clean = html ? sanitizeRichHtml(html) : '';
  if (!clean) return null;

  const Tag = as;
  return (
    <Tag
      dir={dominantDirection(richHtmlToText(clean))}
      className={cn(RICH_HTML_CLASS, className)}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
