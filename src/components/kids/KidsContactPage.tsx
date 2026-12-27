import { kidsMessages } from '@/lib/kids/messages';
import { KidsContactForm } from './KidsContactForm';

export function KidsContactPage() {
  const m = kidsMessages;
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <div className="mx-auto flex w-full max-w-[1264px] flex-col items-start gap-6 px-4 py-8 md:px-6 md:py-12 lg:px-8">
        <div className="flex flex-col gap-6">
          <p className="text-sm font-bold text-primary">{m.contact.eyebrow}</p>
          <h1 className="text-[length:var(--font-size-h1)] leading-tight font-extrabold text-foreground">
            {m.contactPage.title}
          </h1>
          <p className="text-lg text-muted-foreground">
            اسألونا عن الدورة المناسبة لطفلكم، أو عن المواعيد والتسجيل.
          </p>
        </div>
        <KidsContactForm />
      </div>
    </div>
  );
}
