import Link from 'next/link';
import { type NavLink } from './nav-config';

/**
 * The same links the menu offers, in the same order, for the HTML the server sends: the menu
 * itself is drawn in the browser, so without this a crawler that does not run it sees none of
 * them. Visually hidden and kept out of the menu's own label, so it adds no second copy for a
 * screen reader reading the page by landmark. Its links are out of the tab order: they are clipped
 * from view, so a tab stop on one would put focus on nothing.
 */
function flatten(links: NavLink[], into: NavLink[] = []): NavLink[] {
  for (const link of links) {
    if (!link.triggerOnly) into.push(link);
    if (link.children?.length) flatten(link.children, into);
  }
  return into;
}

export function NavCrawl({ nav }: { nav: NavLink[] }) {
  return (
    <nav aria-label="روابط التنقل" className="sr-only">
      <ul>
        {flatten(nav).map((link) => (
          <li key={`${link.href}|${link.label}`}>
            {link.external ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
                {link.label}
              </a>
            ) : (
              <Link href={link.href} tabIndex={-1}>
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
