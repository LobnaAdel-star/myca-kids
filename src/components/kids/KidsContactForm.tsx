import Link from 'next/link';
import { Form, FORM_IDS } from '@/components/forms';

export function KidsContactForm() {
  return (
    <div
      className="flex w-full max-w-[640px] flex-col gap-6 rounded-3xl bg-background p-4 sm:p-6
        [&_form_.grid]:grid-cols-1 [&_form_.grid>*]:col-span-1
        [&_form_[type=submit]]:w-auto [&_form_[type=submit]]:min-w-56
        [&_form_[type=submit]]:rounded-[var(--radius-lg)] [&_form_[type=submit]]:bg-accent
        [&_form_[type=submit]]:font-bold [&_form_[type=submit]]:text-accent-foreground
        [&_form_[type=submit]:hover]:bg-accent-hover [&_form_[type=submit]:active]:bg-[var(--accent-700)]
        [&_form_input.rounded-md]:h-[54px] [&_form_input.rounded-md]:rounded-[var(--radius-md)]
        [&_form_div.rounded-md.border-input]:h-[54px] [&_form_div.rounded-md.border-input]:rounded-[var(--radius-md)]
        [&_form_textarea]:min-h-28 [&_form_textarea]:rounded-[var(--radius-md)]
        [&_form_input:focus-visible]:ring-2 [&_form_input:focus-visible]:ring-ring
        [&_form_textarea:focus-visible]:ring-2 [&_form_textarea:focus-visible]:ring-ring"
    >
      <Form formId={FORM_IDS.contact} />
      <Link href="/privacy" className="self-start text-sm text-muted-foreground underline-offset-4 hover:underline">
        سياسة الخصوصية
      </Link>
    </div>
  );
}
