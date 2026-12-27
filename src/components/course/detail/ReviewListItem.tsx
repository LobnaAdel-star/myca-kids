import { Avatar, AvatarFallback, AvatarImage, Badge, Rating } from '@/components/ui';
import type { Review } from '@/lib/api';
import { cn } from '@/lib/utils/cn';
import { dominantDirection } from '@/lib/utils/rich-html';
import { formatDate } from './utils';

export interface ReviewListItemProps {
  review: Review;
  isMine?: boolean;
  actions?: React.ReactNode;
  pending?: boolean;
  className?: string;
}

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '؟';
}

export function ReviewListItem({
  review,
  isMine,
  actions,
  pending,
  className,
}: ReviewListItemProps) {
  const name = review.author?.name ?? 'مستخدم';
  const date = formatDate(review.createdAt);
  const bodyDir = review.body ? dominantDirection(review.body) : 'rtl';

  return (
    <li
      className={cn(
        'flex gap-4 border-b border-border/60 py-5 last:border-b-0',
        pending && 'opacity-60',
        className,
      )}
    >
      <Avatar className="size-11 shrink-0">
        {review.author?.imageUrl && (
          <AvatarImage src={review.author.imageUrl} alt="" />
        )}
        <AvatarFallback className="text-sm font-bold">{initial(name)}</AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-1 flex-col gap-2 text-start">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-bold text-section-title">{name}</span>
          {isMine && (
            <Badge variant="secondary" className="shrink-0">
              تقييمك
            </Badge>
          )}
          {review.status === 'pending' && (
            <Badge variant="outline" className="shrink-0">
              بانتظار المراجعة
            </Badge>
          )}
          {date && (
            <time dateTime={review.createdAt} className="text-sm text-muted-foreground">
              {date}
            </time>
          )}
        </div>

        <Rating value={review.rating} size="sm" label={`تقييم ${name}`} />

        {review.title && (
          <h4 className="font-semibold text-foreground" dir={dominantDirection(review.title)}>
            {review.title}
          </h4>
        )}

        {review.body && (
          <p
            dir={bodyDir}
            className={cn(
              'whitespace-pre-line break-words text-base leading-7 text-muted-foreground',
              'text-start',
            )}
          >
            {review.body}
          </p>
        )}

        {actions && <div className="flex items-center gap-2 pt-1">{actions}</div>}
      </div>
    </li>
  );
}
