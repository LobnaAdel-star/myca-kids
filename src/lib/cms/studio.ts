export const STUDIO_URL = (process.env.NEXT_PUBLIC_STUDIO_URL ?? '/studio').replace(/\/$/, '');

export interface StudioDocRef {
  type: string;
  id: string;
}

export function studioEditHref({ type, id }: StudioDocRef): string {
  return `${STUDIO_URL}/intent/edit/id=${encodeURIComponent(id)};type=${encodeURIComponent(type)}`;
}

const PAGE_DOCUMENTS: Record<string, StudioDocRef> = {
  '/': { type: 'homePage', id: 'homePage' },
  '/about-my-communication': { type: 'aboutPage', id: 'aboutPage' },
  '/certificates': { type: 'certificatesPage', id: 'certificatesPage' },
  '/certificates-authentication': { type: 'certificatesAuthPage', id: 'certificatesAuthPage' },
  '/verify': { type: 'verifyPage', id: 'verifyPage' },
  '/my-communication-academy-handbook': { type: 'handbookPage', id: 'handbookPage' },
  '/my-communication-academy-workshop': { type: 'workshopPage', id: 'workshopPage' },
  '/my-communication-academy-achievements': { type: 'achievementsPage', id: 'achievementsPage' },
  '/become-instructor': { type: 'becomeInstructorPage', id: 'becomeInstructorPage' },
  '/contact': { type: 'contactPage', id: 'contactPage' },
  '/ask-lets-answer': { type: 'askPage', id: 'askPage' },
  '/common-quastions': { type: 'helpPage', id: 'helpPage' },
  '/consultations': { type: 'consultationsPage', id: 'consultationsPage' },
  '/privacy': { type: 'legalPage', id: 'legal-privacy' },
  '/terms': { type: 'legalPage', id: 'legal-terms' },
};

export function studioHrefForPath(pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  const doc = PAGE_DOCUMENTS[path];

  return doc ? studioEditHref(doc) : null;
}
