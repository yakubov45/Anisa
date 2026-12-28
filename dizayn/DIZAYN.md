# Dizayn yo'riqnomasi

Bu papka platformaning tasdiqlangan dizayni. Ekranni o'zingdan to'qima, shu yerdan ko'chir.

| Papka | Nima uchun |
| --- | --- |
| `ekranlar/` | Ekran qanday ko'rinishi kerak. Natijani shu rasmlar bilan solishtir. |
| `html/` | Shu ekranlarning aniq o'lchamlari: rang, radius, masofa, shrift hajmi. `MashqOyini.html`, `BalonOyini.html`, `JosusHarf.html` va `TizimHarakat.html` brauzerda ishlaydi. |
| `rasmlar/` | Qahramon, orollar va buyumlar. Boshqa rasm ishlatilmaydi. |
| `tokens.css` | Rang, burchak, egri chiziq va vaqtlar. Loyihada faqat shu o'zgaruvchilar ishlatiladi. |

Farq chiqsa, tartib shunday: `ekranlar/`, keyin `html/`, keyin bu matn.

## 1. Taqiqlar

- Qahramon, orol, tanga, yulduz, munchoq, olma va boshqa buyumlarni SVG, CSS yoki emoji bilan chizma. Faqat `rasmlar/` dagi fayl.
- Kerakli rasm papkada bo'lmasa, o'rniga o'xshashini chizma. Joyini `#E3ECFA` rangli bo'sh karta qilib qoldir va nomini `kerak-rasmlar.md` ga yoz.
- Yangi rang, shrift, soya, gradient qo'shma.
- Xato uchun qizil rang va X belgisi ishlatma. Xato joyi tilla rangda ko'rsatiladi.
- `transition: all`, `ease-in`, `scale(0)` ishlatma. Animatsiyada faqat `transform` va `opacity` o'zgarsin.
- Taymer, reklama, tashqi havola qo'yma.

Istisno: matematik shakllar (son o'qi, kasr doirasi, katakli yuza) SVG da chiziladi. Ular tekis rangli, soyasiz va shu palitrada bo'lsin.

## 2. Uslub

Uslub nomi: loy o'yinchoq. Rasmlar bo'yalgan sopol hushtakka o'xshaydi, interfeys esa tinch va tekis. Rasm bilan interfeys bir-biri bilan talashmasin: bitta ekranda bitta katta rasm.

Shrift: `M PLUS Rounded 1c` (Google Fonts, 500, 700, 800, 900). Lotin va kirill harflari bor.

| Matn | Hajm | Qalinlik |
| --- | --- | --- |
| Misol | 46px (kompyuterda 52px) | 900 |
| Ekran sarlavhasi | 28–32px | 900 |
| Savol, tugma | 20–21px | 800 |
| Izoh | 17–18px | 700 |
| Eng kichik matn | 14px | 700 |

Fanlar foni: matematika `--fon-osmon`, ingliz tili `--fon-pushti`, rus tili `--fon-yalpiz`, xarita `--dengiz`, daraja yakuni `--lojuvard`.

## 3. Qismlar

**Tugma.** Balandligi 60px, burchagi 22px, ostida 5px qalin "lab" (`box-shadow: 0 5px 0`), xiralashgan soya yo'q. Ekranda bitta asosiy tugma. Tilla: davom etish. Lojuvard: harakat. Yaproq: to'g'ri javobdan keyin. Bosilganda `scale(0.97)`.

**Kichik tugma.** 44–52px, faqat ikonka, `aria-label` bilan. Ikonkalar chiziqli SVG, qalinligi 2.6.

**Munchoqlar.** Yuqoridagi yo'lak: 10 ta misol, 10 ta munchoq (30px). `munchoq-bosh` hali yechilmagan, `munchoq-kok` birinchi urinishda, `munchoq-tilla` xatosini tuzatgan. Hozirgisi atrofida 3px bo'sh joy va 3px lojuvard halqa.

**Ikki uy.** "O'nliklar uyi" (lojuvard tom) va "Birliklar uyi" (anor tom). O'nlik `onlik-quti`, birlik `olma`. Olmalar 5 talik qatorda, qutilar 2 talik qatorda. Har qator oldida soni yozilgan.

**Javob katagi.** 54×70px, chegarasi 3px, burchagi 18px. To'rt holati bor: yozish navbati, yozilgan, xato shu yerda, to'g'ri. Namuna: `html/TizimTugmalar.html`.

**Klaviatura.** Ekrandagi 3×4 tugma, balandligi 60px. Telefon klaviaturasi ochilmaydi. Kompyuterda oddiy klaviatura ham ishlaydi.

**Varaq.** Xato va maqtov oynasi pastdan chiqadi, klaviaturani yopadi, burchagi 34px. Tenglama va uylar ko'rinib turadi, joyidan siljimaydi.

**Daraja tugmasi.** Tugagan: lojuvard va yulduzlar. Hozirgi: tilla va "Hozir" yozuvi. Yopiq: och fon va qulf.

**Orol.** Rasm ostida ikkita ellips ko'pik (`#73D3DC`, `#A5E8EC`), pastida lavha. Hozirgi orol kattaroq, lavhasi lojuvard, yonida Qoplonvoy turadi. Rasmga doim `width`, `height` yoki `aspect-ratio` ber: yuklanganda hech narsa sakramasin.

## 4. Ekranlar

| Manzil | Namuna | Eslatma |
| --- | --- | --- |
| `/` | Main, XaritaTelefon | Kompyuterda bitta dengiz, telefonda pastga suriladigan yo'l |
| `/orol/[sinf]` | Orol | Hozirgi mavzu ochiq, qolganlari qator |
| `/dars/[mavzu]` | MiniDars | Bir ekranda bitta fikr |
| `/mashq/[mavzu]/[daraja]` | MashqOyini, MashqKompyuter, Holat1–Holat5 | Eng muhim ekran |
| `/yakun` | DarajaYakuni | Tanga hisobi qatorma-qator |
| `/dokon` | Dokon, Xarid | Sotib olishdan oldin kichik misol |
| `/ingliz/balon` | BalonOyini | Boshqa til o'yinlari ham shu qolipda |
| `/rus/harflar` | JosusHarf | Kirill matnga `lang="ru"` |
| `/ota-onalar` | OtaOnalar | Tinch, animatsiyasiz |

Boshqa mavzu va o'yinlar shu qolipda quriladi: yuqorida munchoqlar, o'rtada ko'rgazma, pastda savol va javob. O'yin almashsa ham, bu uch joy o'zgarmaydi.

## 5. Xato oqimi

`html/MashqOyini.html` ni ochib, 75 deb yozib ko'r. Holatlar:

1. `savol`: 47 + 38. To'g'ri javob bo'lsa, 8-qadamga.
2. `xato`: javob tipik xatoga mos (75). Xato raqam tilla, to'g'ri raqam yashil. Varaq chiqadi.
3. `birlik`: javob hech bir tipik xatoga mos emas. Avval birliklar so'raladi (7 + 8), keyin 2-qadamga.
4. `kochyapti`: bola tugmani bosadi, quti o'nliklar uyiga ko'chadi.
5. `qadam`: bola faqat xato qilgan qadamini bajaradi (4 + 3 + 1).
6. `qayta`: shu misol boshidan, yordamsiz.
7. `egizak`: boshqa sonli, shu turdagi misol.
8. `togri`: munchoq to'ladi, tanga qo'shiladi, "Keyingi misol" ochiladi.

"Keyingi misol" tugmasi faqat 8-qadamda ko'rinadi. Sahifa yangilansa, bola o'sha holatga qaytadi.

## 6. Harakat

| Nima | Vaqti | Egri chiziq | Nima o'zgaradi |
| --- | --- | --- | --- |
| Tugma bosilishi | 160ms | `--ease-chiqish` | `scale(0.97)` |
| Klaviaturada raqam yozish | 0 | yo'q | animatsiya yo'q |
| Varaq ochilishi | 400ms | `--ease-varaq` | `translateY(125%)` dan 0 ga |
| Varaq yopilishi | 250ms | `--ease-varaq` | 0 dan `translateY(125%)` ga |
| Quti ko'chishi | 700ms | `--ease-kochish` | `translate`, `scale` |
| Munchoq to'lishi | 220ms | `--ease-chiqish` | `scale(0.9)` dan 1 ga, `opacity` |
| Balon yorilishi | 180ms | `--ease-chiqish` | `scale(1.12)`, `opacity: 0` |
| Yulduzlar, daraja yakuni | 500ms, 80ms oralab | prujina, bounce 0.25 | `scale(0.9)` dan 1 ga |
| Ekran almashishi | 240ms, chiqishi 180ms | `--ease-chiqish` | `opacity`, `translateX(16px)` |
| Sichqoncha ustiga kelganda | 200ms | `ease` | `translateY(-4px)`, faqat `(hover: hover)` da |

Ko'p takrorlanadigan harakat animatsiyasiz. Bayram faqat daraja yakunida. `prefers-reduced-motion` yoqilgan bo'lsa, siljish va kattalashish o'chadi, faqat `opacity` qoladi. Tez-tez bosiladigan joyda `@keyframes` emas, `transition` ishlat: yarim yo'lda to'xtatib bo'ladi.

## 7. Ekran o'lchamlari

- Telefon 360–430px: bitta ustun, namunadagidek.
- Planshet 768px dan: shu ustun markazda, eni 560px gacha.
- Kompyuter 1024px dan: chapda ko'rgazma, o'ngda savol va klaviatura (`MashqKompyuter`).
- 360px da tenglama sig'masa, shrift 40px gacha kichrayadi. Hech narsa yonga surilmaydi.

## 8. Har ekrandan keyin tekshir

- [ ] Skrinshot `ekranlar/` dagi rasm bilan yonma-yon qo'yilganda bir xil.
- [ ] Hech bir rasm kodda chizilmagan, hammasi `rasmlar/` dan.
- [ ] `tokens.css` dan tashqari rang yo'q.
- [ ] Holat almashganda tenglama va tugmalar joyidan sakramaydi.
- [ ] 360px, 768px va 1280px da hech narsa kesilmaydi.
- [ ] Matn kontrasti kamida 4.5:1, bosiladigan joylar kamida 44px.
