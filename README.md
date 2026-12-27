# MYCA Kids

موقع «اتصالاتي للأطفال» كمشروع واجهة مستقل. الـ backend هو نفسه: Laravel API داخل `myca-lms/api`.

Next.js 16 · React 19 · Tailwind 4 · عربي RTL.

## التشغيل المحلي

1. شغّل الـ API على `http://127.0.0.1:8011`.
2. انسخ `.env.example` إلى `.env.local` واملأ `NEXT_PUBLIC_KIDS_CATEGORY_ID`. إذا بقي فارغاً ترجع كل صفحات الكيدز 404.
3. `npm ci` ثم `npm run dev`، والموقع على `http://localhost:3002`.

بيانات تجريبية لقاعدة SQLite محلية فقط، من داخل مجلد `api`:

```
C:\php84\php.exe ..\..\myca-kids\local\seed-kids-demo.php
```

## الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | تشغيل للتطوير |
| `npm run build` ثم `npm start` | نسخة الإنتاج |
| `npm test` | الاختبارات |
| `npm run typecheck` / `npm run lint` | فحص الأنواع والكود |
| `npm run check:source` | يقارن الملفات المنقولة مع `myca-lms/frontend` |

## تغيير الدومين

القيم `NEXT_PUBLIC_*` تدخل وقت البناء، لذلك يلزم build جديد بعد تغييرها:

- `NEXT_PUBLIC_SITE_URL`: دومين الكيدز الجديد.
- `NEXT_PUBLIC_MAIN_SITE_URL`: الموقع الرئيسي، وله تذهب `/privacy` و`/terms` و`/profile/*`.
- `NEXT_PUBLIC_API_URL`: رابط الـ API العام.

تفاصيل النقل وما يلزم من الـ backend: `migration/REPORT.md`.
