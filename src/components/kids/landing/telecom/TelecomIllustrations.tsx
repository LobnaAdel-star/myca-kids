import Image from 'next/image';

export interface TelecomAssetConfig {
  src: string | null;
  width: number;
  height: number;
  alt: string;
}

export const TELECOM_ASSETS = {
  hero: { src: '/landingtelcom/about/about-hero.webp', width: 760, height: 760, alt: '' },
  cloud: { src: '/landingtelcom/home/hero-cloud.webp', width: 190, height: 105, alt: '' },
  phoneBlue: { src: '/landingtelcom/demo/demo-phone-blue.webp', width: 234, height: 175, alt: '' },
  purplePhone: { src: '/landingtelcom/discover/discover-sound-phone.webp', width: 144, height: 163, alt: '' },
  tower: { src: '/landingtelcom/demo/demo-tower.webp', width: 217, height: 222, alt: '' },
  envelope: { src: '/landingtelcom/demo/demo-envelope.webp', width: 101, height: 77, alt: '' },
  lightbulb: { src: '/landingtelcom/steps/step-idea.webp', width: 78, height: 107, alt: '' },
  calloutRobot: { src: '/landingtelcom/home/hero-robot.webp', width: 500, height: 423, alt: '' },
  familyRobot: { src: '/landingtelcom/bottom/family-robot.webp', width: 680, height: 304, alt: '' },
  wavingRobot: { src: '/landingtelcom/bottom/waving-robot.webp', width: 345, height: 273, alt: '' },
  bannerBushesWide: { src: '/landingtelcom/bottom/banner-bushes-wide.webp', width: 375, height: 117, alt: '' },
  bannerBushSmall: { src: '/landingtelcom/bottom/banner-bush-small.webp', width: 165, height: 64, alt: '' },
} satisfies Record<string, TelecomAssetConfig>;

export function PinkWifiWaves({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 101 65" className={className} fill="none">
      <path
        d="M41.5209 56.6035C48.9183 49.922 56.3157 49.922 63.7132 56.6035"
        stroke="var(--telecom-wifi-main)"
        strokeWidth="10.0223"
        strokeLinecap="round"
      />
      <path
        d="M42.2368 54.8138C49.157 48.8481 56.0771 48.8481 62.9973 54.8138"
        stroke="var(--telecom-wifi-highlight)"
        strokeWidth="3.22145"
        strokeLinecap="round"
      />
      <path
        d="M25.7716 42.6438C43.4299 26.8945 61.0883 26.8945 78.7466 42.6438"
        stroke="var(--telecom-wifi-main)"
        strokeWidth="10.0223"
        strokeLinecap="round"
      />
      <path
        d="M26.4875 40.4962C43.6686 25.4628 60.8496 25.4628 78.0307 40.4962"
        stroke="var(--telecom-wifi-highlight)"
        strokeWidth="3.22145"
        strokeLinecap="round"
      />
      <path
        d="M9.30643 28.3262C37.7029 2.07737 66.0994 2.07737 94.4959 28.3262"
        stroke="var(--telecom-wifi-main)"
        strokeWidth="10.0223"
        strokeLinecap="round"
      />
      <path
        d="M10.3802 26.1786C38.0609 0.645623 65.7415 0.645623 93.4221 26.1786"
        stroke="var(--telecom-wifi-highlight)"
        strokeWidth="3.22145"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SparkleDecor({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 35 40" className={className} fill="none">
      <path
        d="M4.50122 15.5012L8.50122 4.50122M12.5012 21.5012L24.5012 12.5012M13.5012 31.5012L27.5012 34.5012"
        stroke="var(--accent-500)"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HeadingSparkles({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <SparkleDecor className="h-8 w-7 shrink-0" />
      {children}
      <SparkleDecor className="h-8 w-7 shrink-0 -scale-x-100" />
    </div>
  );
}

export function EnvelopeMarker({ message }: { message: string }) {
  const env = TELECOM_ASSETS.envelope;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="rounded-full bg-[var(--neutral-950)] px-3.5 py-1 text-xs font-bold text-white shadow-sm">
        {message}
      </span>
      <Image
        src={env.src}
        alt={env.alt}
        width={env.width}
        height={env.height}
        sizes="52px"
        className="h-auto w-12 drop-shadow-sm"
      />
    </div>
  );
}

export function HeroIllustration() {
  const { hero, envelope, cloud } = TELECOM_ASSETS;

  return (
    <div dir="ltr" className="relative mx-auto w-full max-w-[560px] select-none px-5 py-4">
      <div className="relative aspect-[540/430] w-full overflow-hidden rounded-[36px] shadow-md">
        <Image
          src={hero.src}
          alt={hero.alt}
          fill
          priority
          sizes="(min-width: 1024px) 540px, 92vw"
          className="object-cover"
        />
      </div>
      <PinkWifiWaves className="pointer-events-none absolute left-[0%] top-[0%] z-10 h-auto w-20 -rotate-45 md:w-24" />
      <Image
        src={envelope.src}
        alt={envelope.alt}
        width={envelope.width}
        height={envelope.height}
        sizes="88px"
        className="telecom-star-float pointer-events-none absolute bottom-[14%] left-[0%] z-10 h-auto w-16 -rotate-12 drop-shadow-md md:w-20"
      />
      <Image
        src={cloud.src}
        alt={cloud.alt}
        width={cloud.width}
        height={cloud.height}
        sizes="140px"
        className="telecom-cloud-drift pointer-events-none absolute bottom-[-2%] right-[6%] z-10 h-auto w-28 drop-shadow-sm md:w-36"
      />
    </div>
  );
}

export function PhonesPairIllustration({ message }: { message: string }) {
  const { purplePhone, phoneBlue } = TELECOM_ASSETS;
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="rounded-2xl bg-card px-4 py-1.5 text-sm font-bold text-foreground shadow-sm">
        {message}
      </span>
      <div dir="ltr" className="relative flex w-full max-w-[340px] items-end justify-center gap-3 pt-2 sm:gap-6">
        <div className="relative flex flex-col items-center">
          <Image
            src={purplePhone.src}
            alt={purplePhone.alt}
            width={purplePhone.width}
            height={purplePhone.height}
            sizes="110px"
            className="relative z-10 h-24 w-auto -scale-x-100 rotate-6 object-contain sm:h-28"
          />
          <div aria-hidden="true" className="-mt-3 h-6 w-24 rounded-full bg-[var(--mint-400)] sm:-mt-4 sm:w-28" />
        </div>
        <Image
          src={phoneBlue.src}
          alt={phoneBlue.alt}
          width={phoneBlue.width}
          height={phoneBlue.height}
          sizes="160px"
          className="h-28 w-auto object-contain sm:h-32"
        />
      </div>
    </div>
  );
}

export function PurplePhoneIllustration() {
  const asset = TELECOM_ASSETS.purplePhone;
  return (
    <div className="flex flex-col items-center gap-2">
      <PinkWifiWaves className="h-14 w-24 md:h-16 md:w-28" />
      <Image
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        sizes="(min-width: 768px) 156px, 128px"
        className="h-auto w-32 md:w-40"
      />
    </div>
  );
}

export function TelecomTowerIllustration() {
  const asset = TELECOM_ASSETS.tower;
  return (
    <div dir="ltr" className="flex flex-col items-center">
      <PinkWifiWaves className="mb-1 h-14 w-24 translate-x-2 md:h-16 md:w-28 md:translate-x-2.5" />
      <Image
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        sizes="(min-width: 768px) 208px, 160px"
        className="h-auto w-40 md:w-52"
      />
    </div>
  );
}

export function LightbulbIllustration() {
  const asset = TELECOM_ASSETS.lightbulb;
  return (
    <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
      <svg aria-hidden="true" viewBox="0 0 180 180" className="pointer-events-none absolute inset-0 size-full" fill="none">
        <path
          d="M90 10V26M34 38L46 50M146 38L134 50M18 90H34M146 90H162"
          stroke="var(--accent-500)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
      <Image
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        sizes="120px"
        className="relative h-36 w-auto object-contain"
      />
    </div>
  );
}

export function CalloutRobotIllustration() {
  const asset = TELECOM_ASSETS.calloutRobot;
  if (asset.src) {
    return <Image src={asset.src} alt={asset.alt} width={asset.width} height={asset.height} className="h-auto w-40 md:w-48" />;
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 200 180" className="h-auto w-40 md:w-48" fill="none">
      <ellipse cx="100" cy="158" rx="68" ry="14" fill="var(--neutral-200)" />
      <ellipse cx="46" cy="142" rx="18" ry="14" fill="var(--mint-400)" />
      <rect x="64" y="42" width="72" height="58" rx="24" fill="var(--brand-400)" />
      <rect x="76" y="54" width="48" height="32" rx="14" fill="var(--brand-50)" />
      <circle cx="90" cy="68" r="5" fill="var(--neutral-950)" />
      <circle cx="110" cy="68" r="5" fill="var(--neutral-950)" />
      <path d="M92 78Q100 84 108 78" stroke="var(--neutral-950)" strokeWidth="3" strokeLinecap="round" />
      <rect x="74" y="102" width="52" height="42" rx="16" fill="var(--brand-500)" />
      <circle cx="100" cy="122" r="16" fill="var(--accent-400)" />
      <line x1="100" y1="42" x2="100" y2="24" stroke="var(--brand-500)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="20" r="6" fill="var(--brand-400)" />
    </svg>
  );
}

export function FamilyRobotIllustration() {
  const asset = TELECOM_ASSETS.familyRobot;
  return (
    <div dir="ltr" className="relative mx-auto flex w-full max-w-[500px] flex-col items-center pt-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 bottom-3 top-10 rounded-[50%] bg-[var(--purple-50)]/80"
      />
      <PinkWifiWaves className="pointer-events-none relative -mb-4 ms-8 h-12 w-24 md:h-14 md:w-28" />
      <Image
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        sizes="(min-width: 1024px) 500px, 92vw"
        className="relative h-auto w-full object-contain"
      />
    </div>
  );
}

export function WavingRobotIllustration() {
  const asset = TELECOM_ASSETS.wavingRobot;
  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      sizes="(min-width: 768px) 220px, 180px"
      className="telecom-robot-float mx-auto h-auto w-48 md:w-56"
    />
  );
}
