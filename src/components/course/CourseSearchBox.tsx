'use client';

import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Spinner } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import { clientHttp } from '@/lib/api/http';
import { suggestCourses } from '@/lib/api';
import { KIDS_CATEGORY_ID } from '@/lib/catalogue/kids-category';

type PanelState = 'closed' | 'loading' | 'failed' | 'empty' | 'list';

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 250;

export interface CourseSearchBoxProps {
  defaultValue?: string;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  onNavigate?: () => void;
}

export function CourseSearchBox({
  defaultValue = '',
  placeholder = 'ابحث عن دورة…',
  autoFocus = false,
  className,
  onNavigate,
}: CourseSearchBoxProps) {
  const router = useRouter();
  const [value, setValue] = React.useState(defaultValue);
  const [debounced, setDebounced] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();

  React.useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [value]);

  const enabled = debounced.length >= MIN_QUERY_LENGTH;
  const suggestions = useQuery({
    queryKey: ['courseSuggest', debounced],
    queryFn: () => suggestCourses(clientHttp, debounced, { excludeCategory: KIDS_CATEGORY_ID }),
    enabled,
    staleTime: 30_000,
  });

  const items = enabled ? (suggestions.data ?? []) : [];
  // One state at a time: react-query keeps the last data when a refetch fails, so separate
  // booleans overlap and stack two messages. A search that comes back empty has to say so -
  // the panel used to stay shut, which reads as "the box did nothing" rather than "no such
  // course".
  const panel: PanelState = !open || !enabled
    ? 'closed'
    : items.length > 0
      ? 'list'
      : suggestions.isFetching
        ? 'loading'
        : suggestions.isError
          ? 'failed'
          : suggestions.isSuccess
            ? 'empty'
            : 'loading';
  const showList = panel !== 'closed';

  React.useEffect(() => {
    if (!showList) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showList]);

  const go = React.useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
      onNavigate?.();
    },
    [onNavigate, router],
  );

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const active = activeIndex >= 0 ? items[activeIndex] : undefined;
    if (active) {
      go(`/courses/${encodeURIComponent(active.slug)}`);
      return;
    }
    const term = value.trim();
    go(term ? `/courses?q=${encodeURIComponent(term)}` : '/courses');
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (items.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i + 1) % items.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
    }
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <form onSubmit={submit} role="search">
        <Search
          className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => {
            setValue(e.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="ابحث عن الدورات"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 && items[activeIndex] ? `${listId}-${activeIndex}` : undefined
          }
          className="h-12 w-full rounded-full border border-input bg-background pe-11 ps-5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </form>

      {showList && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-border bg-card p-1 shadow-lg">
          {panel === 'list' ? (
            <ul id={listId} role="listbox" aria-label="اقتراحات الدورات">
              {items.map((item, index) => (
                <li key={item.id} role="none">
                  <button
                    type="button"
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => go(`/courses/${encodeURIComponent(item.slug)}`)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-start text-sm transition-colors',
                      index === activeIndex
                        ? 'bg-surface-2 text-foreground'
                        : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground',
                    )}
                  >
                    <Search className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{item.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            // Not a listbox child: only options belong in one, and a status outside it is what
            // a screen reader actually announces.
            <p
              id={listId}
              role="status"
              className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground"
            >
              {panel === 'loading' && <Spinner size="sm" label="جارٍ البحث" />}
              {panel === 'loading' && 'جارٍ البحث…'}
              {panel === 'empty' && 'لا توجد نتائج مطابقة. جرّب كلمة أخرى، أو اضغط Enter للبحث في كل الدورات.'}
              {panel === 'failed' && 'تعذّر تحميل الاقتراحات. اضغط Enter للبحث في كل الدورات.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
