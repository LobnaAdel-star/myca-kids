export default function TelecomLandingLoading() {
  return (
    <div data-landing-page className="flex min-h-screen flex-1 flex-col bg-[var(--neutral-50)]">
      <div className="h-[88px] w-full bg-[var(--brand-700)]" />
      <div className="kids-frame kids-frame--wide grid gap-8 py-12 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="h-5 w-40 animate-pulse rounded-full bg-[var(--brand-100)]" />
          <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-[var(--brand-100)]" />
          <div className="h-20 w-full animate-pulse rounded-2xl bg-[var(--brand-100)]" />
          <div className="flex gap-3 pt-2">
            <div className="h-12 w-40 animate-pulse rounded-full bg-[var(--accent-200)]" />
            <div className="h-12 w-48 animate-pulse rounded-full bg-[var(--brand-200)]" />
          </div>
        </div>
        <div className="aspect-[540/430] w-full animate-pulse rounded-[var(--radius-3xl)] bg-[var(--brand-100)]" />
      </div>
    </div>
  );
}
