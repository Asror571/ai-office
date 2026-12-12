# 🏢 AI Office

Barcha AI agentlaringni bir joyda boshqarish uchun shaxsiy ofis.
CEO (sen) → Claude CTO (reja) → Codex, Claude Review, Copilot, Gemini, Marketing, DevOps.

## Imkoniyatlar
- Tashkiliy tuzilma: har bir agent kartasi, ulangan/demo holati, faol vazifalar soni
- CTO'ga vazifa ber → Claude uni qadamlarga bo'lib, mos agentlarga taqsimlaydi
- Agentni tanlab, unga to'g'ridan-to'g'ri vazifa berish
- Kanban: Navbatda → Jarayonda → Ko'rib chiqish → Bajarildi
- Natijani Claude Review'ga yuborish, nusxa olish
- Copilot: GitHub'da issue yaratadi; DevOps: Vercel deploylarini ko'rsatadi
- Parol bilan himoya (OFFICE_PASSWORD)
- API kaliti yo'q agentlar demo rejimda ishlaydi

## Sayt
Vercel: https://vercel.com/asror571s-projects/ai-office

## Ishga tushirish
```bash
npm install
cp .env.example .env.local   # kalitlarni to'ldiring
npm run dev                  # http://localhost:3000
```

## Vercel'ga deploy
1. Kodni GitHub repoga joylang.
2. vercel.com → Add New Project → repo'ni tanlang (Next.js avtomatik aniqlanadi).
3. Settings → Environment Variables: `.env.example` dagi kalitlarni qo'shing. **OFFICE_PASSWORD ni albatta qo'ying.**
4. Deploy.

## Hozircha cheklovlar (v0.1)
- Vazifalar brauzerda (localStorage) saqlanadi — boshqa qurilmada ko'rinmaydi.
- Copilot'ning ochiq chat API'si yo'q, shuning uchun u GitHub API orqali issue yaratadi.
- Model nomlari (OPENAI_MODEL, GEMINI_MODEL) taxminiy — o'zingizdagi modelga moslang.
