export type TabbyLocale = 'ar' | 'en';

export type TabbyRejectionCode =
  | 'tabby_not_available'
  | 'tabby_amount_too_high'
  | 'tabby_amount_too_low'
  | 'tabby_unavailable';

export type TabbyReturnOutcome = 'cancelled' | 'failed';

interface TabbyCopy {
  methodLabel: string;
  checking: string;
  phone: {
    label: string;
    hint: string;
    tabbyHints: Record<'SAR' | 'AED', string>;
    needed: string;
    invalid: string;
  };
  rejections: Record<TabbyRejectionCode, string>;
  returns: Record<TabbyReturnOutcome, { title: string; body: string }>;
}

export const TABBY_COPY: Record<TabbyLocale, TabbyCopy> = {
  ar: {
    methodLabel: 'ادفع لاحقًا مع تابي',
    checking: 'جارٍ التحقق من إتاحة تابي…',
    phone: {
      label: 'رقم الجوال',
      hint: 'أدخل رقم جوالك الحقيقي مع رمز الدولة؛ سنحفظه في ملفك الشخصي.',
      tabbyHints: {
        SAR: 'للدفع عبر تابي استخدم رقم جوال سعوديًا (+966).',
        AED: 'للدفع عبر تابي استخدم رقم جوال إماراتيًا (+971).',
      },
      needed: 'أدخل رقم جوالك أعلاه لاستخدام تابي.',
      invalid: 'أدخل رقم جوال صحيحًا مع رمز الدولة.',
    },
    rejections: {
      tabby_not_available: 'نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى.',
      tabby_amount_too_high:
        'قيمة الطلب تفوق الحد الأقصى المسموح به حاليًا مع تابي. يُرجى تخفيض قيمة السلة أو استخدام وسيلة دفع أخرى.',
      tabby_amount_too_low:
        'قيمة الطلب أقل من الحد الأدنى المطلوب لاستخدام خدمة تابي. يُرجى زيادة قيمة الطلب أو استخدام وسيلة دفع أخرى.',
      tabby_unavailable: 'تابي غير متاحة لهذه العملة أو لرقم الهاتف هذا. الرجاء استخدام طريقة دفع أخرى.',
    },
    returns: {
      cancelled: {
        title: 'تم إلغاء الدفع',
        body: 'لقد ألغيت الدفعة. فضلاً حاول مجددًا أو اختر طريقة دفع أخرى.',
      },
      failed: {
        title: 'لم يكتمل الدفع',
        body: 'نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى.',
      },
    },
  },
  en: {
    methodLabel: 'Pay later with Tabby',
    checking: 'Checking whether Tabby is available…',
    phone: {
      label: 'Mobile number',
      hint: 'Enter your real mobile number with the country code. We save it to your profile.',
      tabbyHints: {
        SAR: 'To pay with Tabby, use a Saudi mobile number (+966).',
        AED: 'To pay with Tabby, use a UAE mobile number (+971).',
      },
      needed: 'Enter your mobile number above to use Tabby.',
      invalid: 'Enter a valid mobile number with the country code.',
    },
    rejections: {
      tabby_not_available:
        'Sorry, Tabby is unable to approve this purchase. Please use an alternative payment method for your order.',
      tabby_amount_too_high:
        'This purchase is above your current spending limit with Tabby, try a smaller cart or use another payment method',
      tabby_amount_too_low:
        'The purchase amount is below the minimum amount required to use Tabby, try adding more items or use another payment method',
      tabby_unavailable:
        'Tabby is not available for this currency or phone number. Please use another payment method.',
    },
    returns: {
      cancelled: {
        title: 'Payment cancelled',
        body: 'You aborted the payment. Please retry or choose another payment method.',
      },
      failed: {
        title: 'Payment not completed',
        body: 'Sorry, Tabby is unable to approve this purchase. Please use an alternative payment method for your order.',
      },
    },
  },
};

export function isTabbyRejectionCode(code: string | null | undefined): code is TabbyRejectionCode {
  return typeof code === 'string' && Object.hasOwn(TABBY_COPY.en.rejections, code);
}

export function tabbyRejectionMessage(code: string | null | undefined, locale: TabbyLocale): string | null {
  return isTabbyRejectionCode(code) ? TABBY_COPY[locale].rejections[code] : null;
}
