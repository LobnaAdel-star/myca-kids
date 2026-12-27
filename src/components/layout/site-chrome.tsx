import type { ReactNode } from 'react';

export function SiteChrome({
  header,
  footer,
  whatsapp,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  whatsapp: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div data-site-chrome className="contents">{header}</div>
      <main className="flex flex-1 flex-col">{children}</main>
      <div data-site-chrome className="contents">
        {footer}
        {whatsapp}
      </div>
    </>
  );
}
