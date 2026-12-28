# التحقق من ملف على GitHub قبل الحكم عليه

**القاعدة: ملف على `main` مايتحكمش عليه من `raw.githubusercontent.com` ولا من نسخة اتقرأت قبل كده. التحقق من الـcontents API، ومعاه إثبات إن الـsha هو الـsha اللي تقصده.**

## ليه

`raw.githubusercontent.com` بيرجّع نسخة مخزّنة (CDN)، وبتفضل قديمة دقايق وأحيانًا أكتر بعد أي دفع. النهاردة (٢٨ ديسمبر ٢٠٢٦) اتبلّغنا إن `automation-clock.yml` على `main` بقى YAML باطل و«الحذف واقف»، والملف على `main` كان سليم — واللي اتقرأ كان كاش. الحكم على كاش بيودّي لنفس النتيجة اللي بنحاول نمنعها: إصلاح حاجة مش مكسورة، أو تصحيح بلاغ غلط للناس.

## إزاي

```bash
T=$(cat ~/.vault/github-token-.../password)   # التوكن بتاع الريبو
curl -s -H "Authorization: Bearer $T" \
  "https://api.github.com/repos/iamahmedgamal/Rafeeq/contents/.github/workflows/automation-clock.yml?ref=main" \
  -o /tmp/file.json
jq -r '.sha' /tmp/file.json                   # الـsha اللي الملف بيه دلوقتي
jq -r '.content' /tmp/file.json | base64 -d > /tmp/file.yml
```

بعدين اتأكد إن اللي في إيدك هو اللي الريبو شايفه فعلًا:

```bash
git fetch -q origin main
git show origin/main:.github/workflows/automation-clock.yml > /tmp/file.git.yml
cmp -s /tmp/file.yml /tmp/file.git.yml && echo "identical"
```

## وملف الوركفلو مش بيتحكم عليه بالعين

السطور اللي بتعدّي في YAML مش معناها إن السكريبت اللي جواه بيشتغل. الاتنين بيتفحصوا:

```bash
python3 -c "import yaml;yaml.safe_load(open('/tmp/file.yml'));print('yaml ok')"
# وكل بلوك node جوه run: بيتفك ويتفحص
```

وأي بلوك `node -e` أو `node --input-type=module -e` بيتشال ويتشغّل عليه `node --check` — عشان backtick مهرّب أو قوس ناقص بيدّي YAML سليم وسكريبت ميت.

## بعد الدفع

الدفع مش دليل إن الوركفلو شغال. شغّله `workflow_dispatch` واقرا الـrun: الخطوات اللي عدّت، والخطوة اللي وقعت، والكود اللي رجع. ولو الـrun ما اتعملش أصلًا (مافيش صف في `actions/runs`)، فده ملف مش موجود على الفرع الافتراضي أو الوركفلو متعطّل — مش فشل تشغيل.
