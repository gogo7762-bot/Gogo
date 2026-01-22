# مولد الأغاني اليمنية بالذكاء الاصطناعي 🎵

تطبيق Node.js متطور لمولد الأغاني بالذكاء الاصطناعي خصيصاً للموسيقى اليمنية، يدمج توليد الكلمات مع الإيقاعات الموسيقية.

## ✨ الميزات

- 📝 **تحليل كلمات بالذكاء الاصطناعي** - يعالج النص العربي وينظمه هيكليًا
- 🎼 **أنماط إيقاع يمنية** - إيقاعات تقليدية وحديثة وشعبية
- 🎧 **معالجة صوتية متقدمة** - دمج المسارات وضبط الإيقاع باستخدام FFmpeg
- 🌐 **واجهة برمجة تطبيقات REST** - واجهة برمجة تطبيقات HTTP قابلة للتوسيع
- 🎯 **مولد ذكي مع رجوع** - يعمل بدون مفتاح OpenAI (مع دعم اختياري لـ OpenAI)
- 📱 **واجهة أمامية تفاعلية** - تجربة مستخدم كاملة

## 🚀 البدء السريع

### المتطلبات المسبقة

- Node.js 16+ 
- npm أو yarn
- FFmpeg (للبنية الصوتية)

### التثبيت

1. **استنسخ المستودع:**
```bash
git clone <repository-url>
cd yemeni-song-generator
```

2. **ثبت التبعيات:**
```bash
npm install
```

3. **اضبط FFmpeg (اختياري، عادةً مثبت بالفعل في Linux):**
```bash
# Ubuntu/Debian
sudo apt-get install ffmpeg

# macOS
brew install ffmpeg

# Windows - نزل من https://ffmpeg.org/download.html
```

4. **اضبط متغيرات البيئة (اختياري):**
```bash
cp .env.example .env
# أضف مفتاح API الخاص بك لـ OpenAI كي تحصل على توليد بالذكاء الاصطناعي
```

5. **ابدأ التطبيق:**
```bash
npm start
# أو باستخدام nodemon للتطوير:
npm run dev
```

6. **افتح المتصفح:**
```
http://localhost:3000
```

## 📚 استخدام واجهة برمجة التطبيقات

### توليد أغنية

```bash
POST /api/generate-song
Content-Type: application/json

{
  "lyrics": "يا قلبي يا صابر على جفا حبيبك",
  "style": "traditional",
  "tempo": "medium",
  "mood": "neutral"
}
```

**المعاملات:**
- `lyrics` (نص) - كلمات الأغنية (مطلوب)
- `style` (نص) - traditional، modern، folk (افتراضي: traditional)
- `tempo` (نص) - slow، medium، fast (افتراضي: medium)
- `mood` (نص) - neutral، happy، sad، energetic (افتراضي: neutral)

**المثال الاستجابة:**
```json
{
  "success": true,
  "song": {
    "id": "12345678-1234-1234-1234-123456789abc",
    "timestamp": "2024-01-01T12:00:00.000Z",
    "originalLyrics": "...",
    "style": "traditional",
    "tempo": "medium",
    "mood": "neutral",
    "processedLyrics": {
      "verse": "...",
      "chorus": "..."
    },
    "musicalStructure": {
      "sections": ["verse", "chorus", "verse"],
      "tempo": 110,
      "duration": "3:30",
      "timeSignature": "4/4",
      "key": "C major"
    },
    "rhythmPattern": {
      "pattern": "O--O--O--O--",
      "bpm": 110,
      "description": "Moderate tempo, common in traditional Yemeni songs"
    },
    "metadata": {
      "generatedWith": "openai",
      "sections": 3
    }
  }
}
```

### الحصول على قائمة الأغاني

```bash
GET /api/songs
```

### الحصول على أغينة محددة

```bash
GET /api/songs/{id}
```

### دمج مسارات صوتية

```bash
POST /api/combine-audio
Content-Type: application/json

{
  "vocalPath": "/uploads/vocals.mp3",
  "instrumentalPath": "/uploads/music.mp3",
  "songId": "optional-id"
}
```

## 🎨 مسارات الأنماط

### الأسلوب التقليدي
- أقسام: مقدمة، بيت، لازمة، جسر، الخاتمة
- إيقاع: 80-100 نبضة في الدقيقة
- الأدوات: طبول تقليدية، إيقاعات يدوية

### الأسلوب الحديث
- أقسام: معاصرة مع لازمة مسبقة
- إيقاع: 110-140 نبضة في الدقيقة
- الأدوات: إيقاعات إلكترونية مدمجة

### الأسلوب الشعبي
- أقسام: بسيطة مع حقبة موسيقية
- إيقاع: 90-120 نبضة في الدقيقة
- الأدوات: أصوات أكاديمية، إيقاعات جماعية

## 🔧 بنية المشروع

```
yemeni-song-generator/
├── src/
│   ├── app.js                    # نقطة الدخول الرئيسية للتطبيق
│   ├── services/
│   │   ├── songGenerator.js      # توليد الأغاني بالذكاء الاصطناعي
│   │   └── audioProcessor.js     # معالجة الملفات الصوتية
│   └── app.js                    # تكوين الخادم
├── public/
│   ├── index.html               # واجهة المستخدم
│   ├── style.css                # أنماط CSS
│   └── app.js                   # JavaScript الواجهة الأمامية
├── uploads/                     # ملفات صوتية مرفوعة
├── output/                      # ملفات مولدة
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## 🎯 أمثلة على كلمات يمنية

```javascript
// مثال 1: الموسيقى التقليدية
{
  "lyrics": "يا قلبي يا صابر على جفا حبيبك\nيا ساكناً في القلب والروح طريبك",
  "style": "traditional",
  "tempo": "slow",
  "mood": "sad"
}

// مثال 2: موسيقى شعبية
{
  "lyrics": "يا طير يا طاير فوق الجبال\nيا حامل خبرات ويا ناقل الأحوال",
  "style": "folk",
  "tempo": "medium",
  "mood": "happy"
}

// مثال 3: موسيقى حديثة
{
  "lyrics": "من يمننا دار السلام ملكة\nتراب من ذهب وهو أعناقه",
  "style": "modern",
  "tempo": "fast",
  "mood": "energetic"
}
```

## 🔌 التكامل مع OpenAI (اختياري)

بالإضافة إلى ملف `.env`:

```env
OPENAI_API_KEY=your_openai_api_key_here
```


بدون مفتاح OpenAI، يستخدم التطبيق الآلية الذكية بـ 50%:
- **OpenAI:** توليد كلمات أكثر تعقيدًا
- **الإعدادات:** موسيقى يمنية أصيلة مع هيكل مقترح
- **البديل:** توليد منطقي مع رجوع دقيق

## 📞 تعليمات معالجة الأخطاء

### مكتبة FFmpeg غير موجودة
```bash
# انظر قسم المتطلبات المسبقة أعلاه لتثبيت FFmpeg
Error: Cannot find ffmpeg
```

### مفتاح OpenAI مفقود
```
تحذير: No OpenAI API key found, using mock generation
الحل: أضف OPENAI_API_KEY إلى ملف .env أو تجاهل (التطبيق يعمل بدونها)
```

### ملف صوتي غير موجود
```
Error: Input file does not exist
الحل: تأكد من وجود مسار الملف وتنسيقه
```

## 🎨 ميزات القابلية للتوسيع

- **قوالب إيقاعية مخصصة** - أضف الأنماط الإيقاعية الخاصة بك
- **تكوين الأجهزة** - أدخل توليد هيكل الأغاني
- **تكامل ChatGPT** - أكثر قدرات بمفتاح API
- **تحميل ملفات صوتية** - ادمج ملفات صوتية حقيقية
- **التصدير إلى ملفات** - أنزل الأغاني بصيغة MP3

## 📄 الرخصة

MIT License - تفاصيل كاملة في ملف LICENSE

## 🤝 المساهمة

💙 نرحب بالمساهمات! الرجاء:
1. إنشاء fork
2. إنشاء feature branch
3. ارفع تغييراتك
4. ارسل pull request

---

**تم التطوير خصيصًا للموسيقى اليمنية بالذكاء الاصطناعي** 🇾🇪🎵

> "ملحن حبنا يمني... لحن حبنا يمني" - مدخل يمني

تم بناء هذا المشروع في اليمن.

### باقة البدء السريع (Quick Start Bundle) #
```bash
npm install && npm start
```

الآن متاح على http://localhost:3000
