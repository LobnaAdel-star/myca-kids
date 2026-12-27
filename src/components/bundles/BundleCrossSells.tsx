import { BundleCard } from './BundleCard';
import type { BundleSummary } from '@/lib/api/types';

export function BundleCrossSells({ bundles }: { bundles: BundleSummary[] | undefined }) {
  if (!bundles?.length) return null;
  return <section className="flex flex-col gap-3" aria-labelledby="bundle-cross-sells">
    <h2 id="bundle-cross-sells" className="text-lg font-bold text-foreground">وفّر مع الباقة</h2>
    <div className="grid gap-3">{bundles.map((bundle) => <BundleCard key={bundle.id} bundle={bundle} />)}</div>
  </section>;
}
