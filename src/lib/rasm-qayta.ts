/** Internet uzilib, rasm kelmay qolsa, bola sanaydigan olmalar ko‘rinmay qoladi. Shuning uchun rasm o‘zi qayta so‘raladi. */
const KUTISH = [600, 2000, 5000, 12000];

type RasmEl = HTMLImageElement | SVGImageElement;
const manzil = (e: RasmEl) => (e instanceof SVGImageElement ? e.getAttribute("href") : e.getAttribute("src")) ?? "";

export function rasmlarniKuzat(): () => void {
  const urinish = new WeakMap<RasmEl, { asl: string; n: number }>();
  function qayta(e: RasmEl) {
    const hozir = manzil(e);
    const asl = hozir.replace(/[?&]qayta=\d+$/, "");
    if (!asl.startsWith("/")) return;
    const eski = urinish.get(e);
    const n = eski?.asl === asl ? eski.n : 0;
    if (n >= KUTISH.length) return;
    urinish.set(e, { asl, n: n + 1 });
    setTimeout(() => {
      // Shu orada boshqa rasm qo‘yilgan bo‘lsa, tegilmaydi
      if (e.isConnected && manzil(e) === hozir) e.setAttribute(e instanceof SVGImageElement ? "href" : "src", `${asl}?qayta=${n + 1}`);
    }, KUTISH[n]);
  }
  const xato = (ev: Event) => {
    if (ev.target instanceof HTMLImageElement || ev.target instanceof SVGImageElement) qayta(ev.target);
  };
  // Sayt jonlanguncha kelmay qolganlari
  for (const e of document.images) if (e.complete && !e.naturalWidth && manzil(e)) qayta(e);
  window.addEventListener("error", xato, true);
  return () => window.removeEventListener("error", xato, true);
}
