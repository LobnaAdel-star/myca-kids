import type { Metadata } from 'next';
import { TelecomLandingPage } from '@/components/kids/landing/telecom/TelecomLandingPage';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata: Metadata = {
  ...kidsPageMetadata('/landing/telecom/about', m.metaTitle),
  description: m.metaDescription,
};

export default function KidsTelecomAboutLandingRoute() {
  return <TelecomLandingPage />;
}
