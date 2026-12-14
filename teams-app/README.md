# BoardPlus — تطبيق Microsoft Teams

ملفات حزمة التطبيق (لا تُنشر على الموقع). الصفحات اللي تيمز بيفتحها موجودة في `public/teams/`.

- `manifest.json` (مخطط 1.24) و`ar.json` (الترجمة العربية) و`color.png` (192×192) و`outline.png` (32×32 أبيض شفاف).
- لعمل الحزمة: اضغط الملفات الأربعة في zip من غير مجلد:
  `cd teams-app && zip ../boardplus-teams.zip manifest.json ar.json color.png outline.png`
- مع أي تعديل في `manifest.json` زوّد `version` (مثلا 1.0.1)، وما تغيّرش `id`.

## الصفحات
- `/teams/app`: التبويب واللوحة الجانبية في الاجتماع (اكتب كود الحصة ← «اعرض السبورة للجميع»).
- `/teams/stage?code=XXXXXX`: الشاشة الرئيسية للاجتماع. اللي عرض السبورة يدخل كمعلم، والباقي يدخلوا كطلاب.
- `/teams/config`: صفحة إضافة التبويب.
- `/teams/auth`: نافذة دخول جوجل الخاصة بتيمز (النتيجة ترجع للسبورة).
