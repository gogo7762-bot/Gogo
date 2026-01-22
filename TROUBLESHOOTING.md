# دليل حل المشكلات - مولد الأغاني اليمنية

## المشكلة: لا يمكن الوصول إلى الموقع على http://localhost:3000

### الحلول السريعة:

#### الطريقة 1: التحقق من تشغيل الخادم
```bash
# التحقق مما إذا كان المنفذ 3000 قيد الاستخدام
lsof -i :3000

# إذا لم يظهر شيء، قم ببدء الخادم يدويًا:
cd /home/engine/project
npm start

# أو استخدم سكريبت البدء:
./run.sh
```

#### الطريقة 2: إعادة تشغيل الخادم
```bash
# إيقاف أي عمليات قديمة
pkill -f "node.*src/app.js"

# البدء من جديد
npm start
```

#### الطريقة 3: استخدام عنوان IP مباشر
إذا لم يعمل localhost، جرب:
```
http://127.0.0.1:3000
```

### الحلول المتقدمة:

#### التحقق من تثبيت البرامج
```bash
# التحقق من Node.js
node --version

# التحقق من npm
npm --version

# التحقق من FFmpeg
ffmpeg -version
```

#### تثبيت البرامج المفقودة
```bash
# تثبيت FFmpeg
sudo apt-get update
sudo apt-get install -y ffmpeg

# إعادة تثبيت تبعيات Node.js
cd /home/engine/project
rm -rf node_modules
npm install
```

#### بدء الخادم في وضع التصحيح
```bash
# بدء مع تسجيل مفصل
cd /home/engine/project
DEBUG=* npm start

# أو بدء مباشرة مع Node.js
node src/app.js
```

### فحص حالة الخادم:

```bash
# التحقق إذا كان الخادم يعمل
curl http://localhost:3000

# أو استخدام wget
wget -qO- http://localhost:3000

# إذا رجع JSON، الخادم يعمل!
```

### استخدام واجهة الاختبار:

```bash
# تشغيل اختبار API
cd /home/engine/project/examples
./test-api.sh
```

### بديل: تشغيل الخادم على منفذ مختلف

```bash
# أوقف الخادم الحالي
pkill -f "node.*src/app.js"

# ضع متغير البيئة PORT
export PORT=8080
npm start

# ثم جرب: http://localhost:8080
```

## التحقق من الأخطاء الشائعة:

### لا يمكن تشغيل FFmpeg (Error: Cannot find ffmpeg)
```bash
# الحل
sudo apt-get update
sudo apt-get install -y ffmpeg
```

### خطأ في تثبيت الحزم (npm ERR!)
```bash
# الحل
rm -rf node_modules package-lock.json
npm install
```

### خطأ في المنفذ (EADDRINUSE)
```bash
# الحل
# إما تغيير المنفذ أو إيقاف العملية
pkill -f "node.*src/app.js"
```

## سكريبت فحص شامل:

```bash
echo "🔍 فحص مولد الأغاني اليمنية..."

# 1. التحقق من Node.js
if command -v node &> /dev/null; then
    echo "✅ Node.js موجود: $(node --version)"
else
    echo "❌ Node.js غير موجود"
fi

# 2. التحقق من FFmpeg
if command -v ffmpeg &> /dev/null; then
    echo "✅ FFmpeg موجود: $(ffmpeg -version | head -1)"
else
    echo "❌ FFmpeg غير موجود"
fi

# 3. التحقق من تبعيات Node.js
if [ -d "node_modules" ]; then
    echo "✅ تبعيات Node.js مثبتة"
else
    echo "❌ تبعيات Node.js مفقودة"
fi

# 4. التحقق من حالة الخادم
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ الخادم يعمل على المنفذ 3000"
else
    echo "❌ الخادم لا يعمل على المنفذ 3000"
fi

# 5. اقتراح الحل
if ! curl -s http://localhost:3000 > /dev/null; then
    echo ""
    echo "💡 حاول هذا:"
    echo "  cd /home/engine/project"
    echo "  npm start"
fi
```

## ملاحظات مهمة:

1. **localhost مقابل 127.0.0.1**: أحياناً لا يعمل localhost، جرب 127.0.0.1
2. **منفذ مغلق**: تأكد أن لا برامج أخرى تستخدم المنفذ 3000
3. **جدار الحماية**: تأكد أن جدار الحماية لا يحجب المنفذ
4. **Docker**: إذا كنت في Docker، استخدم `-p 3000:3000`

## إذا لم تنجح أي طريقة:

أعد البدء من جديد:
```bash
cd /home/engine/project
pkill -f "node"  # إيقاف جميع عمليات Node.js
rm -rf node_modules
npm install
npm start
```

وانتظر حتى ترى:
```
Yemeni AI Song Generator running on port 3000
```

ثم جرب فتح: http://localhost:3000