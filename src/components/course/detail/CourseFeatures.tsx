import { Clock, FileText, SignalHigh, Star, Users, type LucideIcon } from 'lucide-react';
import { Rating } from '@/components/ui';
import type { Course } from '@/lib/api';
import {
  ACADEMY_COURSE_DETAIL_LABELS,
  type CourseDetailLabels,
  type DurationUnit,
  fillTemplate,
} from './labels';

interface Row {
  key: string;
  label: string;
  icon: LucideIcon;
  value: React.ReactNode;
}

export interface CourseFeaturesProps {
  course: Course;
  labels?: CourseDetailLabels;
}

const DURATION_PATTERN = /^(\d+(?:\.\d+)?)\s*(minute|hour|day|week|month)s?$/i;

export function localizeDuration(
  raw: string | null | undefined,
  labels: CourseDetailLabels,
): string | null {
  const text = raw?.trim();
  if (!text) return null;
  const match = DURATION_PATTERN.exec(text);
  if (!match) return text;
  const n = Number(match[1]);
  if (n <= 0) return null;
  const forms = labels.features.durationUnits[match[2].toLowerCase() as DurationUnit];
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  const count = n.toLocaleString(labels.numberLocale);
  return `${count} ${Number.isInteger(n) && n >= 3 && n <= 10 ? forms.few : forms.many}`;
}

function durationFromMinutes(totalMinutes: number, labels: CourseDetailLabels): string | null {
  if (!totalMinutes || totalMinutes <= 0) return null;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);
  const short = labels.features.durationShort;
  if (hours > 0) {
    return minutes > 0
      ? fillTemplate(short.hoursMinutes, { hours, minutes })
      : fillTemplate(short.hours, { hours });
  }
  return fillTemplate(short.minutes, { minutes: Math.max(1, minutes) });
}

export function CourseFeatures({ course, labels = ACADEMY_COURSE_DETAIL_LABELS }: CourseFeaturesProps) {
  const copy = labels.features;
  const features = course.sidebar_features;
  const duration =
    localizeDuration(features?.duration, labels) ?? durationFromMinutes(course.durationMinutes, labels);
  const lectures = features?.lectures;

  const candidates: (Row | null)[] = [
    duration ? { key: 'duration', label: copy.duration, icon: Clock, value: duration } : null,
    typeof lectures === 'number'
      ? {
          key: 'lectures',
          label: copy.lectures,
          icon: FileText,
          value: lectures.toLocaleString(labels.numberLocale),
        }
      : null,
    { key: 'level', label: copy.level, icon: SignalHigh, value: copy.levels[course.level] },
    {
      key: 'students',
      label: copy.students,
      icon: Users,
      value: course.enrollmentCount.toLocaleString(labels.numberLocale),
    },
    {
      key: 'rating',
      label: copy.rating,
      icon: Star,
      value:
        course.rating.count > 0 ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="text-accent-600">{course.rating.average.toFixed(1)}</span>
            <Rating value={course.rating.average} size="sm" />
          </span>
        ) : (
          copy.noRatings
        ),
    },
  ];
  const rows = candidates.filter((row): row is Row => row !== null);

  return (
    <ul className="flex flex-col pt-2">
      {rows.map(({ key, label, icon: Icon, value }) => (
        <li
          key={key}
          className="flex min-w-0 items-center gap-3 border-b border-border py-2.5 text-sm last:border-b-0"
        >
          <Icon className="size-4 shrink-0 text-brand-600" aria-hidden />
          <span className="font-semibold text-primary">{label}</span>
          <span className="ms-auto min-w-0 truncate text-brand-400">{value}</span>
        </li>
      ))}
    </ul>
  );
}
