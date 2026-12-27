'use client';

import { useId } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';
import { useCurrency } from './context';
import { CurrencyFlag } from './CurrencyFlag';
import { currencyDisplay } from './names';

export function CurrencySwitcher({
  className,
  id = 'display-currency',
  label = 'عملة العرض',
  hideLabel = false,
  name,
}: {
  className?: string;
  id?: string;
  label?: string;
  hideLabel?: boolean;
  name?: string;
}) {
  const currency = useCurrency();
  const labelId = `${useId()}-currency-label`;

  if (currency.options.length < 2) return null;

  const active = currency.options.find((option) => option.code.toUpperCase() === currency.code);
  const activeDisplay = currencyDisplay(currency.code, active?.name ?? '');

  return (
    <div className={cn('flex flex-col gap-1.5 text-start', className)}>
      <span
        id={labelId}
        className={cn('text-sm font-medium text-foreground', hideLabel && 'sr-only')}
      >
        {label}
      </span>
      <Select value={currency.code} onValueChange={currency.setCurrency} name={name}>
        <SelectTrigger id={id} aria-labelledby={labelId}>
          <SelectValue>
            <span className="flex items-center gap-2">
              <CurrencyFlag iso2={activeDisplay.iso2} code={currency.code} />
              {activeDisplay.name}
              <span dir="ltr" className="text-muted-foreground">
                ({currency.code})
              </span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {currency.options.map((option) => {
            const code = option.code.toUpperCase();
            const display = currencyDisplay(code, option.name);
            return (
              <SelectItem key={option.code} value={code}>
                <span className="flex items-center gap-2">
                  <CurrencyFlag iso2={display.iso2} code={code} />
                  {display.name}
                  <span dir="ltr" className="text-muted-foreground">
                    ({code})
                  </span>
                </span>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}

