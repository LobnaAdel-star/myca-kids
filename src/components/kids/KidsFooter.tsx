import Image from "next/image";
import Link from "next/link";
import type { SiteChrome } from "@/components/layout/chrome";
import { kidsMessages as m } from "@/lib/kids/messages";
import { kidsCoursesHref, kidsPath } from "@/lib/kids/routing";
import { KidsWave } from "./KidsWave";

export function KidsFooter({ chrome }: { chrome: SiteChrome }) {
  const home = kidsPath("");

  return (
    <footer data-theme="kids" className="mt-auto text-white">
      <KidsWave className="block h-6 w-full text-[var(--brand-700)] lg:h-12" />
      <div className="bg-[var(--brand-700)]">
        <div className="kids-frame grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr] lg:min-h-[264px] lg:items-start lg:py-14">
          <div className="grid gap-4">
            <Link href={home} aria-label={m.logoAlt} className="w-fit">
              <Image
                src="/kids/figma/logo-my-communication.png"
                alt=""
                width={705}
                height={204}
                className="h-auto w-[270px]"
                sizes="270px"
              />
            </Link>
            <p>{m.hero.subtitle}</p>
          </div>
          <nav aria-label={m.footerNavLabel} className="grid gap-2">
            <Link href={home} className="hover:underline">
              {m.navHome}
            </Link>
            <Link href={kidsCoursesHref()} className="hover:underline">
              {m.navCourses}
            </Link>
            <Link href={`${home}#why-us`} className="hover:underline">
              {m.navWhy}
            </Link>
            <Link href={`${home}#steps`} className="hover:underline">
              {m.navSteps}
            </Link>
          </nav>
          <div className="grid gap-2">
            <Link href={kidsPath("/contact")} className="hover:underline">
              {m.navContact}
            </Link>
            <Link href={`${home}#faq`} className="hover:underline">
              {m.navFaq}
            </Link>
            <Link href={`${home}#parents`} className="hover:underline">
              {m.navParents}
            </Link>
            <h3 className="mt-3 text-base font-bold text-white">
              {m.footerAcademyTitle}
            </h3>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {chrome.footerLegal.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:underline"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <p className="text-sm text-white/90">{chrome.copyright}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
