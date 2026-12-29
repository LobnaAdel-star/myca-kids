'use client';

import { Sparkles, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { WhatsappIcon } from '@/components/blog/whatsapp-icon';
import { buildTelecomWhatsAppHref } from '@/lib/kids/telecom-landing';
import { sendToRelay } from '@/lib/relay/identity';

const QUICK_QA = [
  {
    id: 'age',
    question: 'كم العمر المناسب للكورس؟',
    answer: 'الكورس مصمّم خصيصًا للأبطال من عمر 6 إلى 12 سنة، بأسلوب ممتع ومبسّط يناسب فضولهم!',
  },
  {
    id: 'learn',
    question: 'وش بيتعلم طفلي؟',
    answer: 'بيكتشف رحلة الصوت، معنى الإشارة، كيف الأجهزة تتواصل، وعالم الشبكات بتجارب تفاعلية ممتعة.',
  },
  {
    id: 'register',
    question: 'كيف أسجّل طفلي؟',
    answer: 'تقدر تعبّي نموذج التسجيل أسفل الصفحة أو تتواصل معنا مباشرة على واتساب ونأكد معك المواعيد والسعر.',
  },
] as const;

function SmartRobotAvatar({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className} fill="none">
      <line x1="24" y1="12" x2="24" y2="6" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24" cy="5" r="3" fill="var(--accent-400)" className="telecom-antenna-dot" />
      <rect x="8" y="13" width="32" height="24" rx="10" fill="#ffffff" />
      <rect x="13" y="18" width="22" height="14" rx="6" fill="var(--brand-900)" />
      <circle cx="19.5" cy="24" r="2.3" fill="var(--accent-400)" />
      <circle cx="28.5" cy="24" r="2.3" fill="var(--accent-400)" />
      <path d="M20.5 28.5Q24 31 27.5 28.5" stroke="#7ed6f4" strokeWidth="2" strokeLinecap="round" />
      <rect x="4" y="21" width="4" height="8" rx="2" fill="var(--accent-400)" />
      <rect x="40" y="21" width="4" height="8" rx="2" fill="var(--accent-400)" />
    </svg>
  );
}

export function TelecomFloatingActions() {
  const pathname = usePathname() || '/kids/landing/telecom';
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [activeQaId, setActiveQaId] = useState<string | null>(null);

  const whatsappHref = buildTelecomWhatsAppHref({ pagePath: pathname });
  const selectedQa = QUICK_QA.find((item) => item.id === activeQaId) ?? null;

  const handleToggleAssistant = () => {
    if (typeof window !== 'undefined' && window.Relay?.loaded) {
      sendToRelay('open');
      return;
    }
    setAssistantOpen((prev) => !prev);
  };

  return (
    <>
      <div className="fixed bottom-5 start-5 z-50 flex items-center gap-2.5">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="تواصل معنا عبر واتساب"
          className="group relative inline-flex size-14 items-center justify-center rounded-full bg-[var(--telecom-wa)] text-white shadow-lg transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--telecom-wa)]"
        >
          <span
            aria-hidden="true"
            className="telecom-wa-ring pointer-events-none absolute inset-0 rounded-full bg-[var(--telecom-wa)]"
          />
          <WhatsappIcon aria-hidden="true" className="relative z-10 size-7" />
          <span className="pointer-events-none absolute start-16 hidden whitespace-nowrap rounded-full bg-[var(--neutral-950)] px-3.5 py-1.5 text-xs font-bold text-white opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
            تواصل معنا واتساب
          </span>
        </a>
      </div>

      <div className="fixed bottom-5 end-5 z-50 flex flex-col items-end gap-3">
        {assistantOpen && (
          <div
            role="dialog"
            aria-label="مساعد اتصالاتي الذكي"
            className="w-[min(340px,calc(100vw-2.5rem))] overflow-hidden rounded-3xl border border-[var(--brand-200)] bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 bg-gradient-to-l from-[var(--brand-700)] to-[var(--brand-900)] px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-white/15">
                  <SmartRobotAvatar className="size-8" />
                </span>
                <div className="flex flex-col text-start">
                  <span className="text-sm font-extrabold">مساعد اتصالاتي الذكي</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-white/85">
                    <Sparkles aria-hidden="true" className="size-3 text-[var(--accent-400)]" />
                    مساعد ذكاء اصطناعي — يرد فورًا
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق المساعد"
                onClick={() => setAssistantOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-full text-white/90 hover:bg-white/15"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 bg-[var(--neutral-50)] p-4 text-start">
              <div className="rounded-2xl bg-card p-3.5 text-xs leading-relaxed text-[var(--neutral-900)] shadow-xs">
                أهلًا يا بطل! أنا مساعد اتصالاتي الذكي 🤖✨ أساعدك تتعرّف على كورس هندسة الاتصالات للأطفال (6–12 سنة) وتجاوب على أسئلتك بسرعة!
              </div>

              {selectedQa && (
                <div className="flex flex-col gap-2">
                  <div className="ms-auto rounded-2xl bg-[var(--brand-700)] px-3.5 py-2 text-xs font-bold text-white">
                    {selectedQa.question}
                  </div>
                  <div className="rounded-2xl bg-card p-3.5 text-xs leading-relaxed text-[var(--neutral-900)] shadow-xs">
                    {selectedQa.answer}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_QA.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveQaId(item.id)}
                    className="rounded-full border border-[var(--brand-200)] bg-card px-3 py-1.5 text-xs font-bold text-[var(--brand-800)] transition-colors hover:bg-[var(--brand-50)]"
                  >
                    {item.question}
                  </button>
                ))}
              </div>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="telecom-btn-yellow mt-1 min-h-[42px] w-full text-xs"
              >
                <WhatsappIcon aria-hidden="true" className="size-4" />
                تحدّث مع فريقنا على واتساب
              </a>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleToggleAssistant}
          aria-expanded={assistantOpen}
          aria-label="مساعد اتصالاتي الذكي"
          className="telecom-robot-float group relative inline-flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-500)] to-[var(--brand-800)] text-white shadow-lg transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--brand-600)]"
        >
          <span
            aria-hidden="true"
            className="telecom-bot-ring pointer-events-none absolute inset-0 rounded-full bg-[var(--brand-400)]"
          />
          {assistantOpen ? (
            <X aria-hidden="true" className="relative z-10 size-6" />
          ) : (
            <SmartRobotAvatar className="relative z-10 size-10" />
          )}
          <span className="pointer-events-none absolute end-16 hidden whitespace-nowrap rounded-full bg-[var(--neutral-950)] px-3.5 py-1.5 text-xs font-bold text-white opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
            مساعد اتصالاتي الذكي
          </span>
        </button>
      </div>
    </>
  );
}
