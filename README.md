# 🚀 Matematik Sarguzasht (1–5-sinflar)

1-sinfdan 5-sinfgacha bo‘lgan maktab o‘quvchilari uchun mo‘ljallangan interaktiv va tezkor matematik o‘yin. Loyiha hech qanday server yoki qo‘shimcha kutubxona talab qilmaydi — **GitHub Pages** orqali bir zumda ishga tushadi.

## ✨ Imkoniyatlari
- **6 000 ta saralangan va tekshirilgan masala:** Har bir sinf (1–5-sinflar) uchun 1 200 tadan takrorlanmas misol va matnli masalalar.
- **Yuqori tezlik (Lazy Loading):** Barcha 6 000 ta masala birdaniga yuklanmaydi. O‘quvchi qaysi sinfni tanlasa, faqat o‘sha sinfning ~135 KB hajmli bazasi yuklanadi.
- **Moslashuvchan sozlamalar:** Qiyinlik darajasi (*Aralash, Oson, O‘rta, Qiyin*), savollar soni (*10, 20, 30*) va o‘yin rejimi (*Vaqtli* yoki *Erkin*).
- **O‘quvchi rivojini saqlash:** Yechilgan masalalar va to‘plangan yulduzchalar brauzer xotirasida (`localStorage`) saqlanadi, savollar qayta-qayta takrorlanmaydi.
- **Yechim tushuntirishi:** Har bir javobdan so‘ng qisqa izoh ko‘rsatiladi, o‘yin oxirida esa xato qilingan misollar tahlili chiqadi.

## 📁 Papka tuzilmasi
```text
matematik-sarguzasht/
├── index.html          # Asosiy sahifa
├── style.css           # Bolalarbop moslashuvchan dizayn
├── app.js              # O‘yin mexanikasi va klaviatura boshqaruvi
├── README.md           # Yo‘riqnoma
└── data/
    ├── grade-1.js      # 1-sinf bazasi (1 200 ta noyob topshiriq)
    ├── grade-2.js      # 2-sinf bazasi (1 200 ta noyob topshiriq)
    ├── grade-3.js      # 3-sinf bazasi (1 200 ta noyob topshiriq)
    ├── grade-4.js      # 4-sinf bazasi (1 200 ta noyob topshiriq)
    └── grade-5.js      # 5-sinf bazasi (1 200 ta noyob topshiriq)
```

## 🌐 GitHub Pages’ga joylash

1. GitHub’da yangi repository yarating (masalan: `matematik-sarguzasht`).
2. Arxiv ichidagi barcha fayl va `data` papkasini repository’ning asosiy (root) qismiga yuklang (`Add file -> Upload files` yoki `git push`).
3. Repository’da **Settings → Pages** bo‘limiga kiring.
4. **Source** ostidan `Deploy from a branch`, **Branch** sifatida `main` va `/ (root)` ni tanlab **Save** tugmasini bosing.
5. 1–2 daqiqadan so‘ng saytingiz quyidagi manzilda ochiladi:
   `https://FOYDALANUVCHI-NOMI.github.io/matematik-sarguzasht/`
