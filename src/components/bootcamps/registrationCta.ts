export type BootcampState = 'open' | 'closed' | 'full' | 'started' | 'ended' | 'unknown';

export interface RegistrationCtaInput {
  hasSchedule: boolean;
  state: BootcampState;
  effectivePriceMinor: number | null;
  registration: { status: string; orderId: string | null; pendingReason: 'awaiting_seat' | 'duplicate' | null } | null;
  openOrder: { id: string; canResumePayment: boolean; canCancel: boolean } | null;
  seatLimited: boolean;
}

export type RegistrationCta =
  | { kind: 'registered'; label: string }
  | { kind: 'pending'; note: string }
  | { kind: 'unavailable'; label: string }
  | { kind: 'free'; label: string }
  | { kind: 'resume'; label: string; orderId: string }
  | { kind: 'paid'; label: string; orderId: string | null };

const STATE_LABELS: Record<Exclude<BootcampState, 'open' | 'unknown'>, string> = {
  closed: 'التسجيل مغلق',
  full: 'مكتمل العدد',
  started: 'بدأ المعسكر',
  ended: 'انتهى المعسكر',
};

export function registrationCta(input: RegistrationCtaInput): RegistrationCta {
  const registration = input.registration;
  if (registration && ['confirmed', 'completed', 'no_show'].includes(registration.status)) {
    return { kind: 'registered', label: 'مسجّل بالفعل' };
  }
  if (registration?.status === 'pending' && registration.orderId && input.seatLimited) {
    return { kind: 'pending', note: registration.pendingReason === 'duplicate' ? 'لديك تسجيل مؤكد — سنتواصل معك بشأن الطلب المكرر.' : 'بانتظار تأكيد المقعد.' };
  }
  if (registration?.status === 'pending' && registration.orderId && !input.openOrder) {
    return { kind: 'pending', note: 'تم استلام طلبك، وجارٍ تأكيد اشتراكك.' };
  }
  if (!input.hasSchedule) return { kind: 'unavailable', label: 'سيتم الإعلان عن المواعيد لاحقًا' };
  if (input.state !== 'open') return { kind: 'unavailable', label: input.state === 'unknown' ? 'التسجيل غير متاح' : STATE_LABELS[input.state] };
  if (input.effectivePriceMinor === null) return { kind: 'unavailable', label: 'سجّل الآن' };
  if (input.effectivePriceMinor === 0) return { kind: 'free', label: 'سجّل الآن' };
  if (input.openOrder?.canResumePayment) return { kind: 'resume', label: 'أكمل الدفع', orderId: input.openOrder.id };
  return { kind: 'paid', label: 'سجّل الآن', orderId: input.openOrder?.id ?? null };
}
