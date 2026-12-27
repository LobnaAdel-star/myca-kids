import { Award, MonitorPlay } from 'lucide-react';
import { Card, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import type { Me } from '@/lib/api';

export interface ProfileCardProps {
  me: Me;
  courseCount: number;
  certificateCount: number;
  className?: string;
}

function StatChip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MonitorPlay;
  label: string;
  value: number;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center gap-2 lg:flex-col lg:gap-1.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary-50 text-primary lg:size-9">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="text-base font-bold leading-none tabular-nums text-primary lg:text-lg">{value}</span>
      <span className="sr-only text-xs font-medium text-muted-foreground sm:not-sr-only sm:inline">{label}</span>
    </div>
  );
}

export function ProfileCard({ me, courseCount, certificateCount, className }: ProfileCardProps) {
  const fullName = me.name.trim() || 'المتعلّم';

  return (
    <Card
      className={cn(
        'flex min-w-0 items-center gap-3 rounded-2xl border-0 p-3 text-start sm:p-4 lg:flex-col lg:gap-4 lg:p-6 lg:text-center',
        className,
      )}
    >
      <UserAvatar
        name={me.name}
        src={me.imageUrl}
        className="size-14 shrink-0 ring-4 ring-secondary-50 lg:size-20"
        fallbackClassName="text-base lg:text-lg"
      />

      <div className="min-w-0 flex-1 lg:w-full">
        <p className="truncate text-base font-bold text-primary lg:text-lg">{fullName}</p>
        {me.username !== null && (
          <p dir="ltr" className="truncate text-start text-xs text-muted-foreground lg:text-center lg:text-sm">
            @{me.username}
          </p>
        )}
        <p dir="ltr" className="truncate text-start text-xs text-muted-foreground lg:text-center lg:text-sm">{me.email}</p>
      </div>

      <div className="flex shrink-0 items-stretch divide-x divide-x-reverse divide-border border-s border-border ps-2 lg:w-full lg:border-s-0 lg:border-t lg:ps-0 lg:pt-4">
        <StatChip icon={MonitorPlay} label="الدورات" value={courseCount} />
        <StatChip icon={Award} label="الشهادات" value={certificateCount} />
      </div>
    </Card>
  );
}
