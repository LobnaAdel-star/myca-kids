import type { OrderStatus } from './types';

export type OrderStatusVariant = 'neutral' | 'warning' | 'success' | 'danger' | 'info';

export interface OrderStatusDisplay {
  label: string;
  variant: OrderStatusVariant;
}

const ORDER_STATUS_DISPLAY: Record<OrderStatus, OrderStatusDisplay> = {
  pending: { label: 'بانتظار الدفع', variant: 'warning' },
  processing: { label: 'قيد المعالجة', variant: 'info' },
  completed: { label: 'مدفوع', variant: 'success' },
  cancelled: { label: 'ملغى', variant: 'neutral' },
  failed: { label: 'فشل الدفع', variant: 'danger' },
  draft: { label: 'مسودة', variant: 'neutral' },
  suspended: { label: 'موقوف', variant: 'warning' },
  refunded: { label: 'مُسترَد', variant: 'info' },
};

export function orderStatus(value: unknown): OrderStatus {
  return typeof value === 'string' && Object.hasOwn(ORDER_STATUS_DISPLAY, value)
    ? (value as OrderStatus)
    : 'pending';
}

export function orderStatusDisplay(status: OrderStatus): OrderStatusDisplay {
  return ORDER_STATUS_DISPLAY[status];
}
