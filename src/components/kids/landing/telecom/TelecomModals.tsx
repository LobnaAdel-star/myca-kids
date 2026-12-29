'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { buildCourseInfoMessage, buildTelecomWhatsAppHref } from '@/lib/kids/telecom-landing';

export interface CourseInfoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CourseInfoModal({ open, onOpenChange }: CourseInfoModalProps) {
  const [selectedTopics, setSelectedTopics] = useState<string[]>([...m.courseInfoModal.defaultTopics]);
  const [copied, setCopied] = useState(false);

  const previewMessage = buildCourseInfoMessage(selectedTopics);
  const whatsappHref = buildTelecomWhatsAppHref({ customMessage: previewMessage });

  const toggleTopic = (topic: string) => {
    setCopied(false);
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic],
    );
  };

  const handleCopy = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(previewMessage);
    setCopied(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        data-theme="kids"
        hideClose
        className="max-w-lg rounded-[var(--radius-3xl)] border-0 bg-card p-6 shadow-2xl sm:p-8"
      >
        <DialogHeader className="gap-1.5 text-start">
          <DialogTitle className="text-xl font-extrabold text-[var(--neutral-950)]">
            {m.courseInfoModal.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {m.courseInfoModal.subtitle}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {m.courseInfoModal.topics.map((topic) => {
            const active = selectedTopics.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                onClick={() => toggleTopic(topic)}
                aria-pressed={active}
                className={
                  active
                    ? 'min-h-[40px] rounded-full border-2 border-[var(--brand-600)] bg-[var(--brand-50)] px-4 text-sm font-bold text-[var(--brand-800)] transition-colors'
                    : 'min-h-[40px] rounded-full border border-[var(--neutral-300)] bg-card px-4 text-sm font-bold text-[var(--neutral-700)] transition-colors hover:border-[var(--brand-400)]'
                }
              >
                {topic}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold text-[var(--neutral-950)]">{m.courseInfoModal.messageLabel}</span>
          <pre className="min-h-[124px] whitespace-pre-wrap rounded-2xl bg-[var(--brand-50)] p-4 font-sans text-sm leading-relaxed text-[var(--neutral-900)]">
            {previewMessage}
          </pre>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => void handleCopy()} className="telecom-btn-yellow min-h-[46px] text-sm">
            {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
            {copied ? m.courseInfoModal.copiedCta : m.courseInfoModal.copyCta}
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="telecom-btn-sky min-h-[46px] text-sm"
          >
            {m.courseInfoModal.whatsappCta}
          </a>
        </div>

        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="mx-auto min-h-[40px] px-4 text-sm font-bold text-[var(--brand-800)] hover:underline"
        >
          {m.courseInfoModal.close}
        </button>
      </DialogContent>
    </Dialog>
  );
}

export interface LoginNoticeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExploreCourse: () => void;
}

export function LoginNoticeModal({ open, onOpenChange, onExploreCourse }: LoginNoticeModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        data-theme="kids"
        hideClose
        className="max-w-md rounded-[var(--radius-3xl)] border-0 bg-card p-6 shadow-2xl sm:p-8"
      >
        <DialogHeader className="gap-2 text-start">
          <DialogTitle className="text-xl font-extrabold text-[var(--neutral-950)]">
            {m.loginModal.title}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {m.loginModal.body}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onExploreCourse();
            }}
            className="telecom-btn-yellow min-h-[46px] flex-1 text-sm"
          >
            {m.loginModal.primaryCta}
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="min-h-[46px] px-5 text-sm font-bold text-[var(--brand-800)] hover:underline"
          >
            {m.loginModal.close}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
