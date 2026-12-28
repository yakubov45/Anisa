/** Reytingdagi taxallusda bo‘lmaydigan so‘zlar. Faqat serverda ishlatiladi, bolalarning brauzeriga yuklanmaydi. */

const LOTIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "s", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ў: "o", қ: "k", ғ: "g", ҳ: "h", і: "i", x: "h", q: "k",
};
/** Kirill ham, lotin ham bir xil ko‘rinishga keladi; belgilar tushib qoladi */
const lotincha = (s: string) =>
  [...s.normalize("NFC").toLowerCase()]
    .map((c) => LOTIN[c] ?? c)
    .join("")
    .normalize("NFD")
    .replace(/[^a-z]/g, "")
    .replace(/ck/g, "k");

/**
 * Yozilishi: x o‘rnida h, q o‘rnida k, o‘ o‘rnida o, ketma-ket bir xil harf bitta.
 * Ismning ichida uchraydigan qisqa so‘zlar (Samandar, Sikandar, Kotiba) ^ va $ bilan chegaralangan.
 * Yangi so‘z qo‘shilsa, u ro‘yxatdagi eski taxalluslarni ham yashiradi.
 */
const YOMON = [
  // o‘zbekcha
  /jalab|k[ou]t[ao]k|siktir|fohish|foish|iflos|itvach|ahmok|tentak|galvars|padarlanat|esh(sh)?ak|chochka|tongiz/,
  /^kot(i|im|in|ing|ingni|ga|lar|vach.*)?$|^sik$|^sik(ay|am|ish|il|ib|ing|di|sin|ma)|^am(ing)?$|^harom|^jini$|^(on|en)ang|^onayni/,
  // ruscha
  /(^|[^cs])hu[iy]|p[ie][sz]d|bl[iy]a[dt]|^blya|mud(ak|il)|pid[aoe]?r|g[ao]ndon|shly?uh|shalav|z[ao]l[uo]p|d[ao]lb[ao]y?[oe]b|ublyud|govn|gavn/,
  /^(za|na|v|u|do|po|ot)?(e|ye|yo)b(al|an|at|ash|lan|uch|nu)|^suk[ai]$|^such[ka]|^manda$|^mandavo|^(zh|j)op[aue]$|^chmo|^loh$|^debil|^daun$|^durak|^kretin|^idiot|^mraz|^svoloch|^padla$|^tvar$|^gey$/,
  // inglizcha
  /fuk|nigger|nigga|fag+ot|whore|asshole|porn|penis|vagina|[hg]itler/,
  /^shit|^bitch|^pussy|^sehy?$|^seks|^slut|^anal$|^dildo$|^kunt$/,
];

export function yomonSoz(nom: string): boolean {
  const s = lotincha(nom);
  const bittadan = s.replace(/(.)\1+/g, "$1");
  return YOMON.some((re) => re.test(s) || re.test(bittadan));
}
