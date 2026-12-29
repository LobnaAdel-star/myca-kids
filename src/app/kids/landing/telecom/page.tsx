import type { Metadata } from 'next';
import { TelecomHomeLandingPage } from '@/components/kids/landing/telecom/TelecomHomeLandingPage';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata: Metadata = {
  ...kidsPageMetadata('/landing/telecom', m.home.metaTitle),
  description: m.home.metaDescription,
};

export default function KidsTelecomLandingHomeRoute() {
  return <TelecomHomeLandingPage />;
}
