'use client';

import { FlagImage } from 'react-international-phone';

export function CurrencyFlag({ iso2, code }: { iso2: string | null; code: string }) {
  if (!iso2) {
    return (
      <span
        dir="ltr"
        className="inline-flex h-4 w-6 shrink-0 items-center justify-center rounded-sm bg-muted text-[9px] font-bold text-muted-foreground"
      >
        {code}
      </span>
    );
  }
  return (
    <FlagImage
      iso2={iso2}
      style={{ width: 24, height: 16 }}
      className="shrink-0 rounded-sm object-cover"
    />
  );
}
