import Image from 'next/image';
import { PinkWifiWaves, type TelecomAssetConfig } from './TelecomIllustrations';

export const TELECOM_HOME_ASSETS = {
  robot: { src: '/landingtelcom/home/hero-robot.webp', width: 500, height: 423, alt: '' },
  island: { src: '/landingtelcom/home/hero-island.webp', width: 712, height: 306, alt: '' },
  cloud: { src: '/landingtelcom/home/hero-cloud.webp', width: 190, height: 105, alt: '' },
  cloudSmall: { src: '/landingtelcom/home/hero-cloud-small.webp', width: 160, height: 88, alt: '' },
  discoverSoundPhone: { src: '/landingtelcom/discover/discover-sound-phone.webp', width: 144, height: 163, alt: '' },
  discoverLaptop: { src: '/landingtelcom/discover/discover-laptop.webp', width: 162, height: 114, alt: '' },
  discoverMiniPhone: { src: '/landingtelcom/discover/discover-phone.webp', width: 99, height: 98, alt: '' },
  discoverStar: { src: '/landingtelcom/discover/discover-star.webp', width: 64, height: 62, alt: '' },
  demoPhoneBlue: { src: '/landingtelcom/demo/demo-phone-blue.webp', width: 234, height: 175, alt: '' },
  demoTower: { src: '/landingtelcom/demo/demo-tower.webp', width: 217, height: 222, alt: '' },
  demoEnvelope: { src: '/landingtelcom/demo/demo-envelope.webp', width: 101, height: 77, alt: '' },
  stepQuestion: { src: '/landingtelcom/steps/step-question.webp', width: 122, height: 98, alt: '' },
  stepIdea: { src: '/landingtelcom/steps/step-idea.webp', width: 78, height: 107, alt: '' },
} satisfies Record<string, TelecomAssetConfig>;

function PhoneSparkRays({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 52 30" className={className} fill="none">
      <path
        d="M3.08945 11.327L12.6999 26.4291M27.802 3.08948L30.5478 20.9374M48.3957 5.83531L42.904 20.9374"
        stroke="var(--accent-500)"
        strokeWidth="6.17813"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HomeHeroIllustration() {
  const { robot, island, cloud, cloudSmall, demoEnvelope } = TELECOM_HOME_ASSETS;

  return (
    <div dir="ltr" className="relative mx-auto aspect-[640/380] w-full max-w-[620px] select-none">
      <Image
        src={cloudSmall.src}
        alt={cloudSmall.alt}
        width={cloudSmall.width}
        height={cloudSmall.height}
        sizes="(min-width: 1024px) 96px, 16vw"
        className="telecom-cloud-drift pointer-events-none absolute left-[3%] top-[27%] h-auto w-[15%] opacity-95"
      />
      <Image
        src={cloudSmall.src}
        alt={cloudSmall.alt}
        width={cloudSmall.width}
        height={cloudSmall.height}
        sizes="(min-width: 1024px) 84px, 14vw"
        className="telecom-cloud-drift-slow pointer-events-none absolute left-[39%] top-[16%] h-auto w-[13%] opacity-95"
      />
      <Image
        src={cloud.src}
        alt={cloud.alt}
        width={cloud.width}
        height={cloud.height}
        sizes="(min-width: 1024px) 128px, 20vw"
        className="telecom-cloud-drift pointer-events-none absolute left-[68%] top-[5%] h-auto w-[20%] opacity-95"
      />

      <PinkWifiWaves className="pointer-events-none absolute left-[18%] top-[4%] h-auto w-[25%]" />
      <PinkWifiWaves className="pointer-events-none absolute left-[57%] top-[22%] h-auto w-[14%]" />

      <svg
        aria-hidden="true"
        viewBox="0 0 640 380"
        className="pointer-events-none absolute inset-0 size-full"
        fill="none"
      >
        <path d="M312 184Q358 148 400 156" stroke="var(--accent-600)" strokeWidth="4" strokeDasharray="5 7" strokeLinecap="round" />
        <path d="M430 156Q472 152 508 184" stroke="var(--accent-600)" strokeWidth="4" strokeDasharray="5 7" strokeLinecap="round" />
        <path d="M294 176L288 158M308 172L310 156M552 180L562 166M562 192L576 184" stroke="var(--accent-500)" strokeWidth="4.5" strokeLinecap="round" />
      </svg>

      <Image
        src={demoEnvelope.src}
        alt={demoEnvelope.alt}
        width={demoEnvelope.width}
        height={demoEnvelope.height}
        sizes="40px"
        className="pointer-events-none absolute left-[72%] top-[39%] h-auto w-[6.5%] -rotate-6"
      />

      <Image
        src={island.src}
        alt={island.alt}
        width={island.width}
        height={island.height}
        priority
        sizes="(min-width: 1024px) 410px, 64vw"
        className="pointer-events-none absolute bottom-[9%] left-[33%] h-auto w-[65%]"
      />

      <Image
        src={robot.src}
        alt={robot.alt}
        width={robot.width}
        height={robot.height}
        priority
        sizes="(min-width: 1024px) 295px, 46vw"
        className="telecom-robot-float pointer-events-none absolute bottom-[2%] left-[1%] h-auto w-[47%]"
      />
    </div>
  );
}

export function DiscoverStarDecor({ className }: { className?: string }) {
  const star = TELECOM_HOME_ASSETS.discoverStar;
  return (
    <Image
      src={star.src}
      alt={star.alt}
      width={star.width}
      height={star.height}
      sizes="44px"
      className={className}
    />
  );
}

export function DiscoverIllustration({ id }: { id: 'sound' | 'signal' | 'devices' | 'networks' }) {
  const { discoverSoundPhone, discoverLaptop, discoverMiniPhone } = TELECOM_HOME_ASSETS;

  if (id === 'sound') {
    return (
      <div dir="ltr" className="relative flex h-28 w-44 items-center justify-center">
        <svg aria-hidden="true" viewBox="0 0 176 112" className="pointer-events-none absolute inset-0 size-full" fill="none">
          <path d="M18 40C8 52 8 68 18 80" stroke="var(--accent-500)" strokeWidth="5" strokeLinecap="round" />
          <path d="M30 47C23 56 23 66 30 75" stroke="var(--accent-500)" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M158 40C168 52 168 68 158 80" stroke="var(--accent-500)" strokeWidth="5" strokeLinecap="round" />
          <path d="M146 47C153 56 153 66 146 75" stroke="var(--accent-500)" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
        <Image
          src={discoverSoundPhone.src}
          alt={discoverSoundPhone.alt}
          width={discoverSoundPhone.width}
          height={discoverSoundPhone.height}
          sizes="84px"
          className="relative h-24 w-auto object-contain"
        />
      </div>
    );
  }
  if (id === 'signal') {
    return (
      <svg aria-hidden="true" viewBox="0 0 160 112" className="h-28 w-40" fill="none">
        {[
          [16, 51, 10],
          [32, 41, 30],
          [48, 32, 48],
          [64, 22, 68],
          [80, 14, 84],
          [96, 22, 68],
          [112, 32, 48],
          [128, 41, 30],
          [144, 51, 10],
        ].map(([x, y, h]) => (
          <rect key={x} x={x} y={y} width="9" height={h} rx="4.5" fill="var(--telecom-wifi-main)" />
        ))}
      </svg>
    );
  }
  if (id === 'devices') {
    return (
      <div dir="ltr" className="relative flex h-28 w-44 items-end justify-center gap-1 pb-1">
        <PinkWifiWaves className="pointer-events-none absolute right-5 top-0 h-8 w-14" />
        <Image
          src={discoverLaptop.src}
          alt={discoverLaptop.alt}
          width={discoverLaptop.width}
          height={discoverLaptop.height}
          sizes="104px"
          className="h-20 w-auto object-contain"
        />
        <Image
          src={discoverMiniPhone.src}
          alt={discoverMiniPhone.alt}
          width={discoverMiniPhone.width}
          height={discoverMiniPhone.height}
          sizes="64px"
          className="h-16 w-auto object-contain"
        />
      </div>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 160 112" className="h-28 w-40" fill="none">
      <line x1="80" y1="56" x2="38" y2="28" stroke="var(--brand-400)" strokeWidth="5.5" />
      <line x1="80" y1="56" x2="122" y2="28" stroke="var(--brand-400)" strokeWidth="5.5" />
      <line x1="80" y1="56" x2="34" y2="82" stroke="var(--brand-400)" strokeWidth="5.5" />
      <line x1="80" y1="56" x2="124" y2="82" stroke="var(--brand-400)" strokeWidth="5.5" />
      <line x1="80" y1="56" x2="80" y2="16" stroke="var(--brand-400)" strokeWidth="5.5" />
      <circle cx="38" cy="28" r="10.5" fill="var(--brand-400)" />
      <circle cx="122" cy="28" r="10.5" fill="var(--brand-400)" />
      <circle cx="34" cy="82" r="10.5" fill="var(--brand-400)" />
      <circle cx="124" cy="82" r="10.5" fill="var(--brand-400)" />
      <circle cx="80" cy="16" r="10.5" fill="var(--brand-400)" />
      <circle cx="80" cy="56" r="19" fill="var(--accent-500)" />
    </svg>
  );
}

export function MiniDemoIllustration({ active }: { active: boolean }) {
  const { cloud, cloudSmall, discoverSoundPhone, demoTower, demoPhoneBlue, demoEnvelope } = TELECOM_HOME_ASSETS;

  return (
    <div dir="ltr" className="relative mx-auto aspect-[540/250] w-full max-w-[540px] select-none">
      <Image
        src={cloud.src}
        alt={cloud.alt}
        width={cloud.width}
        height={cloud.height}
        sizes="110px"
        className="telecom-cloud-drift pointer-events-none absolute left-[12%] top-[7%] h-auto w-[19%] opacity-95"
      />
      <Image
        src={cloudSmall.src}
        alt={cloudSmall.alt}
        width={cloudSmall.width}
        height={cloudSmall.height}
        sizes="96px"
        className="telecom-cloud-drift-slow pointer-events-none absolute right-[13%] top-[9%] h-auto w-[17%] opacity-95"
      />

      <PinkWifiWaves className="pointer-events-none absolute left-[47.5%] top-[8%] h-auto w-[17%]" />

      <PhoneSparkRays className="pointer-events-none absolute left-[2%] top-[36%] h-auto w-[9%]" />
      <PhoneSparkRays className="pointer-events-none absolute right-[2%] top-[38%] h-auto w-[9%] -scale-x-100" />

      <svg
        aria-hidden="true"
        viewBox="0 0 540 250"
        className="pointer-events-none absolute inset-0 size-full"
        fill="none"
      >
        <ellipse cx="78" cy="212" rx="64" ry="18" fill="var(--mint-400)" />
      </svg>

      <Image
        src={discoverSoundPhone.src}
        alt={discoverSoundPhone.alt}
        width={discoverSoundPhone.width}
        height={discoverSoundPhone.height}
        sizes="100px"
        className="pointer-events-none absolute bottom-[12%] left-[5%] h-auto w-[18%] -scale-x-100 rotate-6"
      />

      <Image
        src={demoTower.src}
        alt={demoTower.alt}
        width={demoTower.width}
        height={demoTower.height}
        sizes="165px"
        className="pointer-events-none absolute bottom-[6%] left-[39%] h-auto w-[30%]"
      />

      <Image
        src={demoPhoneBlue.src}
        alt={demoPhoneBlue.alt}
        width={demoPhoneBlue.width}
        height={demoPhoneBlue.height}
        sizes="160px"
        className="pointer-events-none absolute bottom-[6%] right-[1%] h-auto w-[28%]"
      />

      <svg
        aria-hidden="true"
        viewBox="0 0 540 250"
        className="pointer-events-none absolute inset-0 z-10 size-full"
        fill="none"
      >
        <path
          d="M114 162Q156 140 194 148M218 148Q238 152 252 158"
          stroke={active ? 'var(--accent-600)' : 'var(--brand-500)'}
          strokeWidth={active ? 5 : 4}
          strokeDasharray="6 7"
          strokeLinecap="round"
        />
        <path
          d="M246 150L258 159L244 163Z"
          fill={active ? 'var(--accent-600)' : 'var(--brand-500)'}
        />
        <path
          d="M324 168Q356 178 386 181"
          stroke={active ? 'var(--accent-600)' : 'var(--brand-500)'}
          strokeWidth={active ? 5 : 4}
          strokeDasharray="6 7"
          strokeLinecap="round"
        />
        <path
          d="M380 173L394 182L379 189Z"
          fill={active ? 'var(--accent-600)' : 'var(--brand-500)'}
        />
      </svg>

      <Image
        src={demoEnvelope.src}
        alt={demoEnvelope.alt}
        width={demoEnvelope.width}
        height={demoEnvelope.height}
        sizes="72px"
        className="telecom-star-float pointer-events-none absolute left-[28%] top-[43%] z-20 h-auto w-[12%]"
      />
    </div>
  );
}

export function CourseStepIcon({ id }: { id: 'question' | 'signals' | 'networks' | 'explain' }) {
  const { demoTower, stepQuestion, stepIdea } = TELECOM_HOME_ASSETS;

  if (id === 'question') {
    return (
      <div className="flex h-24 w-28 items-center justify-center">
        <Image
          src={stepQuestion.src}
          alt={stepQuestion.alt}
          width={stepQuestion.width}
          height={stepQuestion.height}
          sizes="104px"
          className="h-20 w-auto object-contain"
        />
      </div>
    );
  }
  if (id === 'signals') {
    return (
      <div className="flex h-24 w-28 items-center justify-center">
        <PinkWifiWaves className="h-14 w-20" />
      </div>
    );
  }
  if (id === 'networks') {
    return (
      <div dir="ltr" className="flex h-24 w-28 flex-col items-center justify-end">
        <PinkWifiWaves className="mb-0.5 h-7 w-12 translate-x-1" />
        <Image
          src={demoTower.src}
          alt={demoTower.alt}
          width={demoTower.width}
          height={demoTower.height}
          sizes="80px"
          className="h-18 w-auto object-contain"
        />
      </div>
    );
  }
  return (
    <div className="relative flex h-24 w-28 items-center justify-center">
      <svg aria-hidden="true" viewBox="0 0 112 96" className="pointer-events-none absolute inset-0 size-full" fill="none">
        <path
          d="M56 6V15M24 22L31 28M88 22L81 28M16 48H25M87 48H96"
          stroke="var(--accent-500)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </svg>
      <Image
        src={stepIdea.src}
        alt={stepIdea.alt}
        width={stepIdea.width}
        height={stepIdea.height}
        sizes="64px"
        className="relative h-20 w-auto object-contain"
      />
    </div>
  );
}
