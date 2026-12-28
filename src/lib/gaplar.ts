/** Mashq ekranidagi doimiy gaplar. Ovoz ro‘yxati (npm run audio) ham shu yerdan oladi. */
export const GAP = {
  qayta: "Zo‘r! Endi boshidan o‘zing yech",
  egizak: "Yana bitta shunday misol",
  oson: "Avval osonroq misol.",
  quti: "Yangi quti kelyapti!",
  qadam: "Endi shu qadamni o‘zing bajar.",
  maslahat: "Shoshilma. Avval rasmga qara.",
  dars: "Endi navbat senga. Rasmga qarab yech.",
  erta: (son: string) => `${son} — butun misolning javobi. Hozir shu qadamni hisobla.`,
  birga: (son: string) => `Birga sanadik: ${son}. Shu sonni yoz.`,
};
