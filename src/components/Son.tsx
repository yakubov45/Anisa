import { Fragment, type ReactNode } from "react";

/** Katta son o‘qishga oson bo‘lsin: 12450 -> 12 450 */
export const guruhla = (raqamlar: string) => (raqamlar.length < 5 ? raqamlar : raqamlar.replace(/\B(?=(\d{3})+$)/g, "\u00A0"));

/** Ustma-ust yozilgan kasr. Ekran o‘qigich va nusxa olish uchun orasida ko‘rinmas "/" bor */
const Kasr = ({ surat, maxraj }: { surat: string; maxraj: string }) => (
  <span className="kasr">
    <span>{surat}</span>
    <i>/</i>
    <span>{maxraj}</span>
  </span>
);

/** Bitta son: 7, −3, 0,5, 12450, 3/4, 2 1/3. Bola yozayotgani ham: "3/" da maxraj joyi bo‘sh turadi */
export function Son({ of }: { of: string }) {
  if (of === "qoldiq") return <small>{of}</small>;
  if (/^\d*q\d*$/.test(of))
    return (
      <span>
        {of.split("q")[0]} <small>qoldiq</small> {of.split("q")[1]}
      </span>
    );
  if (!of.includes("/")) return guruhla(of);
  const [bosh, maxraj] = of.split("/");
  const joy = bosh.lastIndexOf(" ");
  const butun = joy < 0 ? (bosh.startsWith("−") ? "−" : "") : bosh.slice(0, joy);
  return (
    <span className="aralash">
      {butun}
      {joy > 0 && <i> </i>}
      <Kasr surat={joy < 0 ? bosh.replace("−", "") : bosh.slice(joy + 1)} maxraj={maxraj} />
    </span>
  );
}

/** Kasr yonidagi nuqta va "ni", "ta" bilan birga: qator oxirida ajralib qolmasin */
const SON = /(\(?(?:\d+ )?\d+\/\d+[^\s]*(?:\u00A0[\p{L}‘’]+[.,:;!?]*)?|\d{5,})/u;
/** "8 + 6", "5 ta", "60 km", "24 ni" va "x nechta" ikki qatorga bo‘linmasin: orasidagi bo‘shliq uzilmaydi */
const yaxlit = (s: string) => s.replace(/(\d) (?=(?:ta(?:dan|si|sini|ga|ni|ning)?|km|m|sm|kg|soat|minut|litr|marta|ga|ni|ning|dan|da|soni|xonali|daraja)(?![\p{L}‘’]))/gu, "$1\u00A0").replace(/(^| )([abx]) (?=\p{L})/gu, "$1$2\u00A0").replace(/([\dx?□)%°]) ([+−·:=<>]) (?=[\d−x?□(])/g, "$1\u00A0$2\u00A0").replace(/([\dx?□)%°]) ([+−·:=<>]) (?=[\d−x?□(])/g, "$1\u00A0$2\u00A0");

const Birikma = ({ of }: { of: string }) => {
  const m = of.match(/^(\(?)((?:\d+ )?\d+\/\d+)(.*)$/);
  if (!m) return <Son of={of} />;
  return (
    <span className="whitespace-nowrap">
      {m[1]}
      <Son of={m[2]} />
      {m[3]}
    </span>
  );
};

/** Gap ichidagi kasr va katta sonlar */
export function Matn({ of: matn }: { of: string }): ReactNode {
  const of = yaxlit(matn);
  if (!SON.test(of)) return of;
  return of.split(SON).map((x, i) => <Fragment key={i}>{i % 2 ? <Birikma of={x} /> : x}</Fragment>);
}

/** Yozuv taxminan nechta raqam enida: kasrda ustma-ust turgani uchun eng uzuni */
export function eni(s: string): number {
  if (s === "qoldiq") return 3.3;
  if (!s.includes("/")) return [...guruhla(s)].reduce((n, c) => n + (c === "\u00A0" ? 0.35 : c === "%" ? 1.5 : /[·:,.()| ]/.test(c) ? 0.5 : 1), 0);
  const [bosh, maxraj] = s.split("/");
  const joy = bosh.lastIndexOf(" ");
  return (joy < 0 ? 0 : joy + 0.2) + Math.max(bosh.length - joy - 1, maxraj.length, 1.2) * 0.72;
}
