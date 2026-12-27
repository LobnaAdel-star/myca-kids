import type { QuoteItem } from '@/lib/api';

export function statusShort(line: QuoteItem | undefined): string | null {
  const name = line?.type === 'bundle' ? 'الباقة' : 'الدورة';
  switch (line?.status) {
    case 'already_owned':
      return line?.type === 'bundle' ? 'تملك محتوى الباقة' : 'مسجّل بالفعل';
    case 'unavailable':
      return `${name} غير متاحة`;
    case 'free':
      return 'مجانية';
    case 'included_with_course':
      return 'مشمول مجانًا';
    case 'in_bundle':
      return 'ضمن باقة';
    case 'overlaps':
      return 'يتداخل مع باقة';
    default:
      return null;
  }
}

export function statusNote(line: QuoteItem | undefined): string | null {
  switch (line?.status) {
    case 'already_owned':
      return line?.type === 'bundle' ? 'تملك محتوى هذه الباقة بالفعل' : 'أنت مسجّل بالفعل في هذه الدورة';
    case 'unavailable':
      return 'لم تعد هذه الدورة متاحة';
    case 'free':
      return 'هذه الدورة مجانية — سجّل فيها مباشرة من صفحتها';
    case 'included_with_course':
      return 'مشمول مجانًا مع الدورة';
    case 'in_bundle':
      return 'هذا المحتوى مشمول بالفعل في باقة ضمن سلّتك';
    case 'overlaps':
      return 'تتداخل هذه الباقة مع باقة أخرى في سلّتك';
    default:
      return null;
  }
}

export function isPurchasable(line: QuoteItem | undefined): line is QuoteItem {
  return line?.status === 'purchasable';
}
