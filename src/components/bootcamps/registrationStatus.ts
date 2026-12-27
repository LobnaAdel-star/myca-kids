const STATUS_LABELS: Record<string, string> = {
  pending: 'بانتظار التأكيد',
  confirmed: 'مؤكد',
  completed: 'مكتمل',
  no_show: 'لم يحضر',
  cancelled: 'ملغى',
  transferred: 'منقول',
};

const PHASE_LABELS: Record<string, string> = {
  upcoming: 'قادم',
  active: 'جارٍ الآن',
  completed: 'منتهٍ',
  cancelled: 'ملغى',
};

const UNKNOWN = 'غير محدد';

export function registrationStatusLabel(status: string, pendingReason: string | null): string {
  if (pendingReason === 'duplicate') return 'لديك تسجيل مؤكد — سنتواصل معك بشأن الطلب المكرر';
  if (pendingReason === 'awaiting_seat') return 'بانتظار تأكيد المقعد';
  return STATUS_LABELS[status] ?? UNKNOWN;
}

export function registrationPhaseLabel(phase: string): string {
  return PHASE_LABELS[phase] ?? UNKNOWN;
}
