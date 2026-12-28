# Qoplonvoy: matematika, ingliz va rus tili

6–14 yoshli bolalar uchun o‘yinli sayt. Natija, tanga va xaridlar brauzerda saqlanadi, sun’iy intellekt ishlatilmaydi. Server bazasi faqat reytingga kerak, u ulanmasa ham saytning qolgan qismi to‘liq ishlaydi.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:3000, ishlab chiqish uchun
npm run build && npm start   # tayyor sayt
```

## Foydali buyruqlar

| Buyruq | Nima qiladi |
| --- | --- |
| `npm test` | Misollar, xatolar, so‘zlar va darslar testi |
| `npm run test:e2e` | Brauzerdagi testlar (avval `npm run build`; kompyuterda Chrome kerak) |
| `npm run sozlar` | So‘zlarni tekshiradi, sonini chiqaradi, shubhali tarjimalarni `content/review.csv` ga yozadi |
| `npm run audio` | O‘zbekcha ovoz yozish uchun ro‘yxat: `audio/jumlalar.csv` |

## So‘z qo‘shish

`src/content/en` yoki `src/content/ru` dagi istalgan mavzu faylini oching va darsning `words` ro‘yxatiga qator qo‘shing:

```json
{"w": "river", "ipa": "ˈrɪvə", "pos": "n", "uz": "daryo", "ex": "We swim in the *river*.", "exUz": "Biz daryoda suzamiz.", "pic": "🏞️"}
```

- `ex` ichida so‘zning o‘zi *yulduzcha* orasida turadi va o‘zgarmagan shaklda bo‘ladi.
- Ixtiyoriy: `syn` (yozganda ham qabul qilinadigan sinonim), `near` (bir savolda birga chiqmaydigan yaqin so‘zlar), `act` (fe’l uchun harakat), `hook` (kulgili bog‘lanish), `check` (tarjima shubhali bo‘lsa, sababi).
- Ruschada urg‘u belgisi (`молоко́`), otda `g` (`m`, `f`, `n`, `pl`), fe’lda `pair` shart.
- Yangi mavzu: shu papkaga navbatdagi bo‘sh ikki xonali raqam bilan fayl qo‘ying (masalan, `79-nomi.json`; raqam takrorlanmasin). `order` ga mavzu turishi kerak bo‘lgan joyni yozing, ikki mavzu orasiga kasr son ham bo‘ladi (`19.01`).
- Eski mavzu, dars va so‘zlarning nomi va tartibini o‘zgartirmang, `src/lang/eski.ts` ga tegmang: bolalarning yutug‘i shularga bog‘langan.

`pic` ga oddiy emoji yozasiz, 3D rasmini `npm run gen` (dev va build oldidan o‘zi ishlaydi) `public/rasm/belgi` ga qo‘yadi.

Keyin `npm run sozlar` ni ishga tushiring: takror, bo‘sh maydon, urg‘u va lotin harfi xatolarini ko‘rsatadi. Mashqlarni kod o‘zi yasaydi.

## Matematika mavzusi qo‘shish

`src/topics/` ga yangi `.ts` fayl qo‘ying (`add10.ts` namuna). Boshqa kodga tegilmaydi. Hozir 1–5-sinf uchun 22 ta mavzu bor, har birida mini-dars, “Birga yechamiz” va 10 ta daraja.

## Reyting

“Kim qayerga yetdi” ro‘yxati (`/reyting`). Unda faqat o‘zi “Qo‘shilaman” degan bola ko‘rinadi: taxallusi, rasmi, sinfi, yulduzlari va uchala fanda yetgan joyi. Familiya so‘ralmaydi, xatolar yuborilmaydi, istagan payt chiqib ketsa bo‘ladi.

- **Hozir to‘xtatilgan.** Qaytarish uchun Vercel’da `NEXT_PUBLIC_REYTING=1` o‘zgaruvchisini qo‘shib, saytni qayta chiqaring. Kompyuterda ham shu o‘zgaruvchi kerak.
- Baza ulanmaguncha reyting o‘chiq: menyuda ko‘rinmaydi, sahifasi ham ochilmaydi. Yoqish uchun Vercel’da Upstash Redis bazasini shu loyihaga ulab, saytni qayta chiqaring (`KV_REST_API_URL` va `KV_REST_API_TOKEN` o‘zi qo‘shiladi).
- Kompyuterda sinash: `NEXT_PUBLIC_REYTING=1 REYTING_XOTIRA=1 npx next dev -p 3207`. Yozuvlar xotirada turadi, to‘xtatilsa o‘chadi.
- Qo‘pol taxallusni o‘chirish: Upstash konsolida `HGETALL reyting` bilan qatorning raqamini topib, `HDEL reyting <raqam>` yozing. So‘zni butunlay taqiqlash: `src/lib/reyting-sozlar.ts`.

## O‘zbekcha ovoz qo‘shish

`npm run audio` bergan ro‘yxatdagi matnni yozib, ko‘rsatilgan nom bilan `public/audio/` ga soling (masalan, `son-7.mp3`) va saytni qayta quring. Jumlaning hamma bo‘lagi tayyor bo‘lgandagina ovoz tugmasi ishlaydi. Inglizcha va ruscha so‘zlarni brauzerning o‘z ovozi o‘qiydi (`src/lang/voice.ts`).

## Dizayn

Tasdiqlangan dizayn `dizayn/` papkasida, qoidalari `dizayn/DIZAYN.md` da. Hamma ekran unga o‘tgan.

- Rang, burchak va vaqtlar faqat `dizayn/tokens.css` da o‘zgaradi, sayt uni to‘g‘ridan-to‘g‘ri o‘qiydi.
- Umumiy qismlar (tugma, munchoqlar, ikki uy, javob katagi, varaq): `src/components/qismlar.tsx`, ko‘rinishi `src/app/qismlar.css`.
- Xarita va orol ko‘rinishi: `src/app/xarita.css`. Orollarning rasmi va xaritadagi joyi: `src/lib/orollar.ts`.
- 1–5-sinfdan birortasiga birinchi mavzu fayli qo‘yilsa, uning oroli xaritada o‘zi ochiladi, ungacha “Tez orada” deb turadi.
- Yangi sahifa `<Ekran>` ichiga olinadi (`src/components/Ekran.tsx`), shunda ekranlar bir xil almashadi.
- Rasmlar `public/rasmlar` da. Yetishmaganlari `kerak-rasmlar.md` da yozilgan.
- `e2e/holatlar.spec.ts` mashqning hamma holatini 5 ta, `e2e/xarita.spec.ts` xarita va orolni 11 ta ekran o‘lchamida tekshiradi.
- `e2e/surish.spec.ts` olmani surib yechiladigan misolni tekshiradi: tepadagi uylarda, savolda va patnisda olmalar soni doim mos bo‘ladi (6 quti = 60 olma, 60 − 20).

## Tuzilishi

- `src/topics` – matematika mavzulari
- `src/content` – ingliz va rus so‘zlari, grammatik qoidalar
- `src/engine` – misol, xato ustida ishlash, tanga va yulduz
- `src/lang` – til darslari, o‘yin tanlash, takrorlash kunlari
- `src/lib/storage.ts` – saqlash (bazaga o‘tilsa, faqat shu fayl o‘zgaradi)
- `src/shop` – do‘kon buyumlari
- `src/components/Xarita.tsx` – bosh sahifa: matematika, ingliz va rus tili orollari
- `src/components/Orol.tsx` – darslar yo‘li, uchala fan uchun bitta qolip (tillarniki `lang/LangPages.tsx` da)
- `src/components/Mashq.tsx` – mashq ekrani
- `src/components/lang/Oyin.tsx` – til o‘yinlarining umumiy qolipi, o‘yinlar shu papkada; `e2e/oyinlar.spec.ts` har birini kichik telefonda tekshiradi
- `src/components/LessonPlayer.tsx` – mini-dars ekrani
- `src/components/Yakun.tsx` – daraja va til darsi yakuni
- `src/components/Shop.tsx` – do‘kon va xarid varag‘i
- `src/components/OtaOnalar.tsx` – ota-onalar sahifasi, hisobi `src/lib/ota.ts` da. Ko‘p uchragan xato, haftalik daqiqalar va kunlik vaqt shu yerda. “Uyda 2 daqiqa” maslahati har mavzu faylidagi `uyda` qatorida
- `e2e/sahifalar.spec.ts` shu uch sahifani 8 ta ekran o‘lchamida tekshiradi
- `src/lib/reyting*.ts`, `src/app/api/reyting` – reyting
- `public/rasm` – tayyor 3D rasmlar (manbasi `MANBA.md` da)
