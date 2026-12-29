import Image from 'next/image';
import Link from 'next/link';
import { KidsWave } from '@/components/kids/KidsWave';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { kidsCoursesHref, kidsPath } from '@/lib/kids/routing';

export function TelecomFooter() {
  const home = kidsPath('');

  const primaryHrefs: Record<(typeof m.footer.primaryLinks)[number]['key'], string> = {
    home,
    courses: kidsCoursesHref(),
    why: `${home}#why-us`,
    steps: `${home}#steps`,
  };

  const secondaryHrefs: Record<(typeof m.footer.secondaryLinks)[number]['key'], string> = {
    contact: kidsPath('/contact'),
    faq: `${home}#faq`,
    parents: `${home}#parents`,
  };

  return (
    <footer className="mt-auto text-white">
      <KidsWave className="block h-6 w-full text-[var(--brand-700)] lg:h-12" />
      <div className="bg-[var(--brand-700)]">
        <div className="kids-frame kids-frame--wide grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr] lg:py-14">
          <div className="flex flex-col items-start gap-4">
            <Link href={home} aria-label={m.header.logoAlt}>
              <Image
                src="/kids/figma/logo-my-communication.png"
                alt=""
                width={705}
                height={204}
                className="h-auto w-56"
                sizes="224px"
              />
            </Link>
            <p className="text-sm text-white/90">{m.footer.tagline}</p>
          </div>

          <nav aria-label={m.header.navLabel} className="flex flex-col gap-2.5 text-sm">
            {m.footer.primaryLinks.map((link) => (
              <Link key={link.key} href={primaryHrefs[link.key]} className="w-fit text-white/95 hover:underline">
                {link.label}
              </Link>
            ))}
            <p className="mt-3 text-xs text-white/75">{m.footer.legalNote}</p>
          </nav>

          <div className="flex flex-col gap-2.5 text-sm">
            {m.footer.secondaryLinks.map((link) => (
              <Link key={link.key} href={secondaryHrefs[link.key]} className="w-fit text-white/95 hover:underline">
                {link.label}
              </Link>
            ))}
            <p className="mt-3 text-xs text-white/75">{m.footer.policiesPending}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
