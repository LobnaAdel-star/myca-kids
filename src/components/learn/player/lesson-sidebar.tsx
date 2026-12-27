'use client';

import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileQuestion,
  Layers,
  Lock,
  PlayCircle,
  Sparkles,
  Video,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { Progress } from '@/components/ui';
import type { ID, PlayerItem, PlayerSection } from '@/lib/api';
import { cn } from '@/lib/utils/cn';
import { usePlayerContext } from './context';
import { flattenItems, formatDuration, itemHref } from './utils';

export function LessonSidebar() {
  const { sections, enrollment, completed, currentItemId, courseSlug, courseTitle, labels } =
    usePlayerContext();

  const totalItems = useMemo(() => flattenItems(sections).length, [sections]);

  const openSections = useMemo(() => {
    const active = sections.find((section) =>
      section.items.some((item) => item.id === currentItemId),
    );
    const target = active ?? sections[0];
    return target ? [target.id] : [];
  }, [sections, currentItemId]);

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="shrink-0 border-b border-border p-4">
        <h2 className="line-clamp-2 text-center text-base font-bold text-brand-700">
          {courseTitle}
        </h2>

        <div className="mt-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{labels.outline.courseCompletion}</span>
            <span className="font-bold text-brand-600">{enrollment.progressPercent}%</span>
          </div>
          <Progress value={enrollment.progressPercent} aria-label={labels.outline.progressAria} />
        </div>

        <dl className="mt-4 flex items-center justify-between gap-2 text-xs">
          <Stat
            icon={Clock}
            label={labels.outline.duration}
            value={formatDuration(enrollment.course.durationMinutes, labels.units) || '—'}
          />
          <Stat icon={Video} label={labels.outline.lessons} value={String(totalItems)} />
          <Stat icon={Layers} label={labels.outline.sections} value={String(sections.length)} />
        </dl>
      </div>

      <nav aria-label={labels.outline.outlineAria} className="min-h-0 flex-1 overflow-y-auto p-2">
        <AccordionPrimitive.Root type="multiple" defaultValue={openSections}>
          {sections.map((section) => (
            <SectionItem
              key={section.id}
              section={section}
              courseSlug={courseSlug}
              activeItemId={currentItemId}
              completed={completed}
            />
          ))}
        </AccordionPrimitive.Root>
      </nav>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">
      <dt className="flex items-center gap-1 text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="font-semibold text-brand-700">{value}</dd>
    </div>
  );
}

function SectionItem({
  section,
  courseSlug,
  activeItemId,
  completed,
}: {
  section: PlayerSection;
  courseSlug: string;
  activeItemId: ID | null;
  completed: ReadonlySet<ID>;
}) {
  const { labels } = usePlayerContext();
  const count = section.items.length;

  return (
    <AccordionPrimitive.Item value={section.id} className="border-b border-border last:border-b-0">
      <AccordionPrimitive.Header className="flex">
        <AccordionPrimitive.Trigger className="group flex flex-1 items-center gap-3 rounded-md px-2 py-3 text-start transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="line-clamp-1 text-sm font-bold text-brand-600">{section.title}</span>
            <span className="mt-0.5 text-xs text-muted-foreground">
              {count} {count === 1 ? labels.outline.itemSingular : labels.outline.itemPlural}
            </span>
          </span>
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>

      <AccordionPrimitive.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
        <ul className="flex flex-col gap-1 px-1 pb-2">
          {section.items.map((item) => (
            <SidebarItemRow
              key={item.id}
              item={item}
              courseSlug={courseSlug}
              active={item.id === activeItemId}
              completed={completed.has(item.id) || item.progress?.status === 'completed'}
            />
          ))}
          {section.items.length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              {labels.outline.emptySection}
            </li>
          )}
        </ul>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}

interface SidebarItemRowProps {
  item: PlayerItem;
  courseSlug: string;
  active: boolean;
  completed: boolean;
}

function SidebarItemRow({ item, courseSlug, active, completed }: SidebarItemRowProps) {
  const { paths, labels } = usePlayerContext();
  const locked = !item.available;
  const dripLocked = locked && (item.dripOffsetDays != null || item.dripAfterItemId != null);

  return (
    <li>
      <Link
        href={itemHref(courseSlug, item.id, paths.basePath)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
          active
            ? 'bg-secondary/10 font-semibold text-brand-700'
            : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground',
        )}
      >
        <span className="shrink-0" aria-hidden>
          <StatusIcon
            active={active}
            completed={completed}
            locked={locked}
            dripLocked={dripLocked}
            isQuiz={item.type === 'quiz'}
          />
        </span>
        <span className="line-clamp-2 min-w-0 flex-1">{item.title}</span>
        {item.type !== 'lesson' && (
          <span className="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.625rem] font-semibold text-brand-600">
            {item.type === 'quiz' ? labels.outline.quizBadge : labels.outline.assignmentBadge}
          </span>
        )}
        {item.isPreview && (
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-secondary">
            <Sparkles className="size-3" aria-hidden />
          </span>
        )}
      </Link>
    </li>
  );
}

function StatusIcon({
  active,
  completed,
  locked,
  dripLocked,
  isQuiz,
}: {
  active: boolean;
  completed: boolean;
  locked: boolean;
  dripLocked: boolean;
  isQuiz: boolean;
}) {
  if (completed) return <CheckCircle2 className="size-4 text-secondary" />;
  if (locked) {
    return dripLocked ? (
      <CalendarClock className="size-4 text-muted-foreground" />
    ) : (
      <Lock className="size-4 text-muted-foreground" />
    );
  }
  if (isQuiz) {
    return (
      <FileQuestion className={cn('size-4', active ? 'text-brand-500' : 'text-muted-foreground')} />
    );
  }
  return (
    <PlayCircle className={cn('size-4', active ? 'text-brand-500' : 'text-muted-foreground')} />
  );
}
