import { Badge } from '@/components/ui';
import type { OrderStatus } from '@/lib/api';
import { orderStatusDisplay } from '@/lib/api/order-status';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, variant } = orderStatusDisplay(status);
  return <Badge variant={variant}>{label}</Badge>;
}
