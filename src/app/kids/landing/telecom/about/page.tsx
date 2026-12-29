import { redirect } from 'next/navigation';
import { kidsTelecomLandingHref } from '@/lib/kids/routing';

export default function KidsTelecomAboutLandingRoute() {
  redirect(`${kidsTelecomLandingHref()}#about-course`);
}
