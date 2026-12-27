import { Rating } from '@/components/ui';
import type { ReviewSummary } from '@/lib/api';
import { cn } from '@/lib/utils/cn';

export interface ReviewSummaryPanelProps {
  summary: ReviewSummary;
  className?: string;
}

const BANDS = [
  { star: 5, label: '5 نجوم' },
  { star: 4, label: '4 نجوم' },
  { star: 3, label: '3 نجوم' },
  { star: 2, label: 'نجمتان' },
  { star: 1, label: 'نجمة واحدة' },
] as const;

function formatAverage(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function ReviewSummaryPanel({ summary, className }: ReviewSummaryPanelProps) {
  const { average, total, histogram } = summary;

  return (
    <div
      className={cn(
        'flex flex-col gap-6 rounded-2xl border border-border/70 bg-surface-2/40 p-6 sm:flex-row sm:items-center sm:gap-10',
        className,
      )}
    >
      <div className="flex shrink-0 flex-col items-center gap-2 sm:w-40">
        <span className="text-5xl font-bold leading-none text-section-title">
          {formatAverage(average)}
        </span>
        <Rating value={average} size="md" label="متوسط التقييم" />
        <span className="text-sm text-muted-foreground">
          {total === 0
            ? 'لا توجد تقييمات بعد'
            : total === 1
              ? 'تقييم واحد'
              : total === 2
                ? 'تقييمان'
                : `${total} تقييمًا`}
        </span>
      </div>

      <ul className="flex min-w-0 flex-1 flex-col gap-2">
        {BANDS.map(({ star, label }) => {
          const count = histogram[String(star)] ?? 0;
          const percent = total > 0 ? (count / total) * 100 : 0;
          return (
            <li key={star} className="flex items-center gap-3 text-start">
              <span className="w-20 shrink-0 text-sm text-muted-foreground">{label}</span>
              <span
                className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-border/60"
                role="img"
                aria-label={`${label}: ${count} من ${total}`}
              >
                <span
                  className="block h-full rounded-full bg-accent transition-[width] duration-300"
                  style={{ width: `${percent}%` }}
                />
              </span>
              <span className="w-10 shrink-0 text-end text-sm tabular-nums text-muted-foreground">
                {count}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
