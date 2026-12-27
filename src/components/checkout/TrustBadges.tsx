import { cn } from '@/lib/utils/cn';

const GUARANTEES: readonly { src: string; label: string }[] = [
  { src: '/figma/checkout/trust-secure.png', label: 'دفع آمن 100%' },
  { src: '/figma/checkout/trust-certificate.svg', label: 'تحتوي على شهادة معتمدة' },
  { src: '/figma/checkout/trust-lifetime.png', label: 'مدة وصول مدى الحياة' },
];

export function TrustBadges({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <ul className="flex items-start justify-center gap-3">
        {GUARANTEES.map((g) => (
          <li
            key={g.label}
            className="flex flex-1 flex-col items-center gap-2 px-1 text-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small static brand asset */}
            <img src={g.src} alt="" aria-hidden className="size-9 object-contain" />
            <span className="text-xs font-semibold leading-tight text-brand-700">
              {g.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
