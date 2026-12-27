export type PopupPosition = 'center' | 'bottom_right' | 'bottom_left' | 'top_bar' | 'fullscreen';
export type PopupSize = 'sm' | 'md' | 'lg';
export type PopupTrigger = 'on_load' | 'delay' | 'scroll' | 'exit_intent';
export type PopupPeriod = 'session' | 'day' | 'week' | 'ever';
export type PopupStopAction = 'dismiss' | 'submit' | 'cta';
export type PopupEventType = 'impression' | 'dismiss' | 'cta_click' | 'submit';
export type PopupDevice = 'desktop' | 'mobile';

export interface PopupDisplay {
  position: PopupPosition;
  size: PopupSize;
  overlay: boolean;
  closeOnOverlay: boolean;
  trigger: PopupTrigger;
  delaySeconds: number;
  scrollPercent: number;
}

export interface PopupFrequency {
  maxViews: number;
  period: PopupPeriod;
  minIntervalMinutes: number;
  stopAfter: PopupStopAction[];
}

export interface PublicPopup {
  id: number;
  version: number;
  title: string | null;
  contentType: 'html' | 'form';
  html: string | null;
  imageUrl: string | null;
  cta: { label: string; url: string } | null;
  form: { id: number; displayMode: 'single' | 'multi_step' } | null;
  display: PopupDisplay;
  frequency: PopupFrequency;
}

export interface PopupState {
  views: number;
  windowStart: number;
  lastShown: number;
  stopped: boolean;
}
