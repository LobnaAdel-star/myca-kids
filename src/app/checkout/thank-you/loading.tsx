import { Container } from '@/components/layout';
import { Skeleton } from '@/components/ui';

export default function ThankYouLoading() {
  return (
    <Container className="flex flex-1 items-center justify-center py-10">
      <div className="flex w-full max-w-lg flex-col items-center gap-6 rounded-2xl border border-border bg-card px-6 py-12 sm:px-10">
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-80 max-w-full" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </Container>
  );
}
