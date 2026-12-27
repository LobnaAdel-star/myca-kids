'use client';

import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils/cn';

const WEEKDAYS = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
const MONTH_LABEL = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
const FULL_LABEL = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { dateStyle: 'long' });

function toIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function fromIso(value: string | null | undefined): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startColumn(date: Date): number {
  return (date.getDay() + 1) % 7;
}

export interface CalendarProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  className?: string;
}

export function Calendar({ value, onChange, className }: CalendarProps) {
  const selected = fromIso(value);
  const [month, setMonth] = React.useState(() => {
    const base = selected ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const today = toIso(new Date());
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const blanks = startColumn(month);
  const shift = (step: number) =>
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + step, 1));

  const navButton =
    'inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className={cn('w-72 max-w-full select-none p-3', className)}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" onClick={() => shift(-1)} aria-label="الشهر السابق" className={navButton}>
          <ChevronRight className="size-4" aria-hidden />
        </button>
        <span className="text-sm font-semibold text-foreground">{MONTH_LABEL.format(month)}</span>
        <button type="button" onClick={() => shift(1)} aria-label="الشهر التالي" className={navButton}>
          <ChevronLeft className="size-4" aria-hidden />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1 text-[11px] font-semibold text-muted-foreground">
            {day}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
          const iso = toIso(date);
          const isSelected = iso === value;
          return (
            <button
              key={iso}
              type="button"
              aria-label={FULL_LABEL.format(date)}
              aria-pressed={isSelected}
              onClick={() => onChange(isSelected ? null : iso)}
              className={cn(
                'inline-flex size-9 items-center justify-center rounded-md text-sm tabular-nums transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'bg-primary font-bold text-primary-foreground'
                  : 'text-foreground hover:bg-surface-2',
                !isSelected && iso === today && 'border border-primary font-semibold text-primary',
              )}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-md py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface-2"
        >
          <X className="size-4" aria-hidden />
          مسح التاريخ
        </button>
      )}
    </div>
  );
}

export interface DatePickerProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder: string;
  ariaLabel: string;
  triggerClassName?: string;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder,
  ariaLabel,
  triggerClassName,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const selected = fromIso(value);

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={cn(
          'inline-flex h-9 w-auto items-center gap-2 whitespace-nowrap rounded-full border border-input bg-background px-4 text-sm font-semibold text-brand-300 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          triggerClassName,
        )}
      >
        <CalendarDays className="size-4" aria-hidden />
        {placeholder}
        {selected && <span className="text-foreground">: {FULL_LABEL.format(selected)}</span>}
      </button>

      {open && (
        <div
          className="absolute top-full z-50 mt-2 overflow-hidden rounded-lg border border-border bg-card shadow-lg"
          style={{ insetInlineStart: 0 }}
        >
          <Calendar
            value={value}
            onChange={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
