# 41-maktab Murojaat Boti

Ushbu bot Telegram orqali 41-maktabga murojaatlarni qabul qiladi:

- `/start` bosilganda bot vazifasi haqida matn chiqadi.
- Foydalanuvchi bo'lim tanlaydi (Murojaat, Shikoyat, Taklif, Dars sifati, va boshqalar).
- Bot murojaat matnini so'raydi.
- Murojaat adminga yuboriladi.
- Admin `Javob berish` tugmasini bosib, shu joyning o'zida javob yozadi.
- Javob foydalanuvchiga bot orqali qaytib boradi.

## O'rnatish

```bash
npm install
```

## Sozlash

`.env` faylini to'ldiring:

```env
BOT_TOKEN=...
ADMIN_USERNAMES=Sanjarbe01,liderlar41
ADMIN_ID=
SCHOOL_NAME=41-maktab
```

Izoh:

- `ADMIN_USERNAMES` — admin username lar ro'yxati (vergul bilan, `@` belgisiz).
- `ADMIN_ID` ixtiyoriy. Bo'sh qoldirsangiz, admin (`@Sanjarbe01`) botga `/start` yozganida ID avtomatik olinadi.

## Ishga tushirish

```bash
npm start
```

## Muhim

- Agar `ADMIN_ID` yoki `ADMIN_IDS` kiritilmagan bo'lsa, admin kamida bir marta `/start` yuborib ID'ni saqlashi kerak.
- Agar username noto'g'ri yozilgan bo'lsa, admin aniqlanmaydi.

## Render Free Hosting (oyna yopiq bo'lsa ham ishlaydi)

1. Loyihani GitHub'ga joylang.
2. [Render Dashboard](https://dashboard.render.com/) ga kiring.
3. **New +** -> **Blueprint** tanlang va shu repo'ni ulang.
4. Render `render.yaml` ni o'qib service yaratadi.
5. Environment qiymatlarini kiriting:
   - `BOT_TOKEN` = bot token
   - `WEBHOOK_URL` = Render bergan domen, masalan `https://maktab-41-murojaat-bot.onrender.com`
6. Deploy tugagach, bot webhook rejimida ishlaydi.

Eslatma:
- Free hostingda ba'zan cold start bo'lishi mumkin.
- Adminlarga xabar yuborish uchun `ADMIN_ID` yoki `ADMIN_IDS` ni kiritish tavsiya etiladi (vergul bilan).
