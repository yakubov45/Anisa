import { expect, test } from "@playwright/test";
import { topics } from "@/lib/topics";
import { KEY, seed } from "./helpers";
import { holatlar } from "./holatlar";

/** Brauzer paneli joy olgan past telefon va yonboshlatilgan telefon: bola sanaydigan narsalar ko‘rinib tursin */
const OLCHAM = [[320, 568], [360, 560], [360, 640], [740, 360]] as const;
/** Eng past ekranda ozroq kichraysa ham bo‘ladi, lekin 5–8 px emas */
const engKichik = (boy: number) => (boy > 568 ? 12 : 10);

for (const { id } of topics)
  for (const darajalar of [[1, 2, 3], [4, 5, 6, 7], [8, 9, 10]])
  test(`${id} ${darajalar[0]}–${darajalar.at(-1)}: past ekranda ham rasmlar ko‘rinadi`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page, { grade: 3, passed: 9 });
    const xato: string[] = [];
    for (const level of darajalar) {
      await page.goto(`/mavzu/${id}/daraja/${level}`);
      await page.locator(".mashq").waitFor();
      const royxat = holatlar(id, level);
      for (const [width, height] of OLCHAM) {
        await page.setViewportSize({ width, height });
        const n = await page.evaluate(
          async ([key, royxat, eng]) => {
            const out: string[] = [];
            for (const [nom, s] of royxat) {
              const st = JSON.parse(localStorage.getItem(key)!);
              st.profiles[0].topics[s.topicId].sessions = { [s.level]: s };
              localStorage.setItem(key, JSON.stringify(st));
              window.dispatchEvent(new StorageEvent("storage", { key }));
              for (let i = 0; i < 30; i++) await null;
              const box = (e: Element) => e.getBoundingClientRect();
              const rasmlar = [...document.querySelectorAll(".korgazma img:not(.savat-rasm), .korgazma svg image, .vidjet-past img")];
              const kichik = Math.min(999, ...rasmlar.map((e) => {
                // Quti keng va past: eni 26 px bo‘lsa, ichidagi olmalar ham ajralib turadi
                const quti = (e.getAttribute("src") ?? e.getAttribute("href"))!.includes("onlik-quti");
                return quti ? box(e).width / 2 : Math.min(box(e).width, box(e).height);
              }));
              if (kichik < eng) out.push(`${nom}: rasm ${kichik.toFixed(0)}px`);
              const tepa = Math.max(...[...document.querySelectorAll(".korgazma > *, .korgazma .uy, .korgazma .savat")].map((e) => box(e).bottom));
              const savol = box(document.querySelector("[data-savol]")!);
              if (savol.top < tepa - 1 && savol.left < box(document.querySelector(".korgazma")!).right) out.push(`${nom}: rasm savolni yopdi ${Math.round(tepa - savol.top)}px`);
              const varaq = document.querySelector('.varaq[data-ochiq="true"]');
              const past = Math.max(...[...document.querySelectorAll(".tenglama span")].map((e) => box(e).bottom));
              if (varaq && box(varaq).top < past - 1) out.push(`${nom}: varaq tenglamani yopdi ${Math.round(past - box(varaq).top)}px`);
              const tugma = Math.max(...[...document.querySelectorAll(".mashq-past button")].map((e) => box(e).bottom));
              if (tugma > innerHeight + 1) out.push(`${nom}: tugma ekrandan chiqdi ${Math.round(tugma - innerHeight)}px`);
            }
            return out;
          },
          [KEY, royxat, engKichik(height)] as const,
        );
        xato.push(...n.map((x) => `${width}×${height} ${x}`));
      }
    }
    expect(xato.slice(0, 40), `${xato.length} ta`).toEqual([]);
  });
