# CLAUDE.md — MYCA Kids

موقع «اتصالاتي للأطفال»: واجهة فقط، عربية RTL، منشورة على https://kids.my-communication.com.

## اقرأ أولاً
1. `rules.md`: طريقة العمل، من ينفذ ماذا، وGit. إلزامي دائماً.
2. `frontend-nextjs.md`: عند أي تعديل على الواجهة أو المسارات أو الملفات.
3. `testing.md`: عند أي تعديل على الكود.
4. `AGENTS.md`: تنبيه Next.js. اقرأ الدليل المعني في `node_modules/next/dist/docs/` قبل كتابة كود Next.

عند التعارض: طلب المستخدم الحالي ← `rules.md` ← باقي الملفات.

## البنية
- **الواجهة:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Radix · TanStack Query. لا يوجد Vue.
- **الباك:** Laravel API في مشروع `myca-lms` المنفصل. لا يوجد باك ولا قاعدة بيانات هنا.
- **المحتوى التسويقي:** Sanity. الدورات والطلبات والشهادات من Laravel فقط.
- **النشر:** push إلى `main` ينشر على الإنتاج مباشرة.

| المسار | المحتوى |
|---|---|
| `src/app/kids` | صفحات الكيدز |
| `src/components/kids`، `src/lib/kids` | مكونات ومنطق الكيدز |
| `src/components/ui` | مكونات التصميم المشتركة |
| `src/lib/api` | الوصول إلى الـ API والجلسات والـ BFF |
| `src/lib/main-site.ts` | روابط الموقع الرئيسي وتحويلاتها |
| `src/proxy.ts`، `next.config.ts` | CSP، الجلسة، الهيدرز، التحويلات |
| `public/labs` | مختبرات HTML ثابتة، روابطها محفوظة في قاعدة البيانات |

## حقائق لا تُخمَّن
- المتصفح يخاطب `/api/bff/*` و`/api/session/*` فقط، ولا يخاطب Laravel مباشرة.
- الـ tokens في httpOnly cookies، ولا تصل إلى كود المتصفح.
- روابط الكيدز تُبنى بـ `kidsPath()` وأخواتها في `src/lib/kids/routing.ts`.
- `NEXT_PUBLIC_*` تدخل وقت البناء: تغييرها يحتاج build جديداً، وكل ما فيها مكشوف للعموم.
- بعض الروابط مخزنة في قاعدة البيانات أو Sanity وليست في الكود. غيابها عن البحث لا يعني أنها غير مستخدمة.
- الدخول غير مشترك مع الموقع الرئيسي.
