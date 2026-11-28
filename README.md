# أذكار المسلم — Azkar app (Expo / React Native + Web)

تطبيق أذكار بتصميم إسلامي هادي (زيتوني / بيج / ذهبي فاتح + وضع ليلي)، فيه:

- **الرئيسية**: تحية حسب الوقت، التاريخ الميلادي والهجري، كارت «مقترح الآن» (صباح/مساء/نوم…)، كروت كبيرة للأقسام، السبحة، ودعاء قرآني يومي.
- **الأذكار**: عدّاد لكل ذكر (ضغطة = عدّة + اهتزاز خفيف)، شريط تقدّم لكل ذكر وللقسم كله، زرار إخفاء/إظهار العداد، بحث في النصوص.
- **تفاصيل الذكر (شاشة الحديث)**: المصدر والتخريج + حكم الألباني والحويني جنب بعض، وتنبيه «اختلاف في التصحيح» لما الأحكام تختلف، وبحث مباشر في «الدرر السنية».
- **المصحف**: خط مجمع الملك فهد (KFGQPC HAFS Uthmanic Script v18) مقسّم على صفحات مصحف المدينة، تكبير/تصغير، والضغط على أي آية يشغّلها بصوت الشيخ المنشاوي (المعلّم أو المرتّل) مع متابعة الآية المقروءة وتحميل السورة للاستماع دون إنترنت.
- **الإعدادات**: الثيم، أحجام الخطوط، العداد والاهتزاز، تذكير الصباح والمساء، اختيار التلاوة وتخطّي ترديد الأطفال، إدارة التحميلات، والمصادر والتراخيص.

## التشغيل

```bash
npm install
npx expo start          # Expo Go / development build (Android, iOS)
npx expo start --web    # web
```

البيانات المولَّدة (`src/data/generated`) موجودة جاهزة. لو حبيت تعيد توليدها من المصادر:

```bash
npm run fetch-sources   # downloads the raw datasets + the font (checksums verified)
npm run build-data      # regenerates src/data/generated/*
```

قبل ما تعتبر أي تعديل خلص:

```bash
npx tsc --noEmit
npx expo lint
```

للنشر: `npx expo export --platform web` (موقع ثابت في `dist/`) أو `npx eas-cli@latest build` لتطبيقات المتجر.

## تثبيته على موبايلك (ملف APK)

**أسهل طريقة:** من صفحة **Releases** في الريبو نزّل أحدث `azkar-app.apk` من الموبايل وثبّته. GitHub Actions بيبني APK جديد لوحده مع كل push على `main` (الملف `.github/workflows/build-apk.yml`).

**أو ابنيه بنفسك على EAS:** الـ APK بيتبني على سيرفرات Expo (EAS Build، فيه خطة مجانية)، لأن البناء محتاج Android SDK. محتاج لابتوب عليه Node.js:

```bash
npm install
npx eas-cli@latest login     # free account on expo.dev
npm run build:apk            # = eas build -p android --profile preview  (outputs an .apk)
```

أول مرة هيسألك يعمل مشروع على EAS: اختار Yes. لما البناء يخلص هيطبعلك لينك + QR code: افتحه من الموبايل، نزّل الـ APK، وثبّته (أندرويد هيطلب إذن «التثبيت من مصادر غير معروفة»).

## هيكل المشروع

```
src/
  app/                      # Expo Router — كل ملف = شاشة
    _layout.tsx             # الخطوط + الثيم + مشغّل الصوت + RTL + الإشعارات
    (tabs)/_layout.tsx      # التبويبات الأربعة + المشغّل المصغّر فوقها
    (tabs)/index.tsx        # الرئيسية
    (tabs)/azkar.tsx        # قائمة الأقسام + البحث
    (tabs)/mushaf.tsx       # فهرس السور
    (tabs)/settings.tsx     # الإعدادات
    category/[id].tsx       # أذكار قسم (العدادات)
    zikr/[id].tsx           # تفاصيل الذكر + الأحكام (شاشة الحديث)
    surah/[n].tsx           # قارئ المصحف + التلاوة + التحميل
    tasbeeh.tsx             # السبحة الإلكترونية
  components/               # ZikrCard, QuranText, QuranBlock, GradesPanel, AudioBar, ...
  lib/
    audio/editions.ts       # روابط تلاوات المنشاوي (SSSAAA.mp3)
    audio/player.ts         # store المشغّل (queue/repeat/next/prev)
    audio/AudioProvider.tsx # expo-audio + شاشة القفل + توقيتات الشيخ/الأطفال
    audio/offline.ts        # التحميل على الموبايل (expo-file-system)
    audio/offline.web.ts    # نفس الـ API على الويب (Cache Storage)
    audio/timings.ts        # توقيتات المصحف المعلّم بالملي ثانية
    quran.ts                # تحميل السور lazy + البسملة + المقتطفات
    dorar.ts                # API الدرر السنية (fetch + JSONP على الويب)
    grades.ts               # تصنيف الأحكام واكتشاف الاختلاف
    notifications(.web).ts  # تذكير الصباح والمساء
  store/                    # Zustand + AsyncStorage (الإعدادات، التقدّم، التحميلات، السبحة)
  theme/                    # الألوان، الخطوط، RTL
  data/
    azkar.json              # الأذكار (نص مشكول + العدد + الفضل + مفتاح الحديث)
    hadith-grades.json      # الأحكام الموثّقة من الدرر السنية/حصن المسلم
    generated/              # مولَّد بـ scripts/build-data.mjs — لا تعدّله يدويًا
scripts/
  fetch-sources.mjs         # تنزيل المصادر الخام
  build-data.mjs            # تحويلها لملفات صغيرة للتطبيق
assets/fonts/
  UthmanicHafs_V18.ttf      # خط المصحف (نسخة مطابقة للأصل — الترخيص يمنع التعديل)
  LICENSE-KFGQPC.txt        # نص ترخيص الخط
```

## خط المصحف (باختصار — الشرح الكامل في الدليل)

1. الخط `hafs.18.ttf` من مجمع الملك فهد، متسجّل في `_layout.tsx` باسم `UthmanicHafs` عن طريق `useFonts`.
2. **لازم** النص يكون من نفس الإصدار (`hafsData_v18.json`): كل آية بتنتهي بمسافة + رقم الآية بالأرقام العربية، والخط نفسه بيرسم الزخرفة حوالين الرقم. ماتضيفش `U+06DD` (هيطلع إطار فاضي زيادة).
3. `QuranText` بيرسم الآيات كلها جوه `<Text>` واحد (spans متداخلة) عشان السطور تتلفّ طبيعي، بـ `lineHeight = 2.15 × حجم الخط` و `includeFontPadding: false`.
4. التقسيم على الصفحات من حقل `page` في نفس البيانات (صفحات مصحف المدينة).

## تلاوات المنشاوي (باختصار)

- المعلّم: `https://raw.githubusercontent.com/kamalyaser31/minshawi/main/Minshawy_Teacher_128kbps/{SSSAAA}.mp3`
- المرتّل: `https://everyayah.com/data/Minshawy_Murattal_128kbps/{SSSAAA}.mp3`
- `SSSAAA` = رقم السورة 3 خانات + رقم الآية 3 خانات (البقرة 255 ← `002255`). البسملة قبل أي سورة غير الفاتحة والتوبة بتتشغّل من `001001`.
- توقيتات المصحف المعلّم (`data/timings_by_surah`) بتحدد مقاطع الشيخ والأطفال بالملي ثانية → مؤشر «الشيخ يقرأ / الأطفال يرددون» وخيار تخطّي الترديد.
- التحميل: الموبايل بيحفظ في `Paths.document/recitations/<edition>/` والويب في Cache Storage، و`resolveAudioUri` بيرجّع الملف المحلي لو موجود وإلا الرابط.

## أحكام الأحاديث — ملاحظة أمانة علمية

- كل حكم في `hadith-grades.json` منقول بنصه مع الكتاب والرقم، ومُتحقَّق منه من «الدرر السنية» (2026-11-27) أو من تخريج «حصن المسلم».
- **الشيخ الحويني**: موقع الدرر أضافه لقائمة المحدّثين (رقم 1440) لكن لحد تاريخ التحقق مفيش ولا حكم منشور له، فمحطّتش أي حكم له من عندي. خانة الحويني بتقول كده صراحة، وزرار «ابحث الآن» بيسأل الدرر مباشرة (`m[]=1440`)، فأول ما تتضاف أحكامه هتظهر.
- لما الأحكام تختلف (الألباني مقابل ابن باز أو الأرناؤوط، أو اختلاف قول الألباني نفسه بين كتبه) التطبيق بيعرضها جنب بعض مع التنبيه: «هذا اختلاف اجتهادي بين أهل العلم في الحكم على الإسناد، وليس خطأً في التطبيق».

## حدود معروفة

- **الويب**: التذكير بيشتغل بس والتطبيق مفتوح (المتصفح مالوش جدولة في الخلفية)، وSafari على iPhone بيتجاهل الاهتزاز. التحميل دون إنترنت على الويب محتاج إن السيرفر يسمح بـ CORS (GitHub raw بيسمح).
- **Android 12+**: من غير صلاحية `SCHEDULE_EXACT_ALARM` الإشعار اليومي ممكن يتأخر دقايق.
- الإشعارات المحلية شغالة في Expo Go؛ أي مكتبة native جديدة محتاجة development build.

## المصادر والتراخيص

| المصدر | الاستخدام | الترخيص |
|---|---|---|
| [nawafalqari/ayah](https://github.com/nawafalqari/ayah) (`adkar.json`, islambook.com) | نصوص الأذكار والتسابيح والأدعية القرآنية | راجع المستودع |
| حصن المسلم (سعيد بن وهف القحطاني) | تخريج الأذكار وأرقامها | — |
| [الدرر السنية](https://dorar.net) | أحكام المحدّثين + البحث المباشر | API عام |
| [thetruetruth/quran-data-kfgqpc](https://github.com/thetruetruth/quran-data-kfgqpc) | نص المصحف v18 + الخط | خط KFGQPC: استخدام/نسخ/توزيع مجاني بدون تعديل (`assets/fonts/LICENSE-KFGQPC.txt`) |
| [kamalyaser31/minshawi](https://github.com/kamalyaser31/minshawi) | المصحف المعلّم + التوقيتات | MIT |
| [EveryAyah](https://everyayah.com) | المصحف المرتّل | — |
| Cairo / Amiri | خطوط الواجهة | SIL OFL |
