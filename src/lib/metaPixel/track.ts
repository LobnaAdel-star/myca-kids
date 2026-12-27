import type { PaidOrder } from '@/lib/api';
import { metaPixelReady, sendMetaEvent } from './pixel';
import { browserClaimStore, claimMetaPurchase, metaPurchaseEvent, underTabLock } from './purchaseEvent';

export function trackMetaPageView(): void {
  sendMetaEvent('PageView');
}

export function trackMetaPurchase(order: PaidOrder): void {
  const event = metaPurchaseEvent(order);
  if (!event || !metaPixelReady()) return;

  underTabLock(event.eventID, () => {
    if (!claimMetaPurchase(event.eventID, browserClaimStore())) return;
    sendMetaEvent('Purchase', event.params, event.eventID);
  });
}
