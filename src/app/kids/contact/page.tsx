import { KidsContactPage } from '@/components/kids/KidsContactPage';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata = kidsPageMetadata('/contact', kidsMessages.contactPage.title);

export default function KidsContactRoute() {
  return <KidsContactPage />;
}
