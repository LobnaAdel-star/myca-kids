import { cn } from '@/lib/utils/cn';
import { MARKS, type PaymentMarkName } from './paymentMarks';

export function PaymentMark({
  name,
  className,
}: {
  name: PaymentMarkName;
  className?: string;
}) {
  const mark = MARKS[name];

  if (mark.tone === 'mono') {
    return (
      <span
        role="img"
        aria-label={mark.label}
        className={cn('inline-block h-4 bg-current', className)}
        style={{
          width: mark.width,
          maskImage: `url(${mark.src})`,
          WebkitMaskImage: `url(${mark.src})`,
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      />
    );
  }

  return (
    <span
      className={cn(
        'inline-flex h-7 items-center justify-center rounded-md border border-border bg-neutral-0 px-1',
        className,
      )}
      style={{ width: mark.width }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand artwork, no loader */}
      <img src={mark.src} alt={mark.label} className="h-5 w-full object-contain" />
    </span>
  );
}

export function PaymentMarkStrip({
  marks,
  className,
}: {
  marks: PaymentMarkName[];
  className?: string;
}) {
  if (marks.length === 0) return null;

  return (
    <span className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {marks.map((name) =>
        MARKS[name].tone === 'mono' ? (
          <span
            key={name}
            className="inline-flex h-7 items-center rounded-md border border-border bg-neutral-0 px-2 text-brand-700"
          >
            <PaymentMark name={name} />
          </span>
        ) : (
          <PaymentMark key={name} name={name} />
        ),
      )}
    </span>
  );
}
